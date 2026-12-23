import { eventWrite } from "../utils/eventWrite.js";
import Registration, { SEAT_OCCUPYING_STATUSES } from "../models/Registration.js";
import Event from "../models/Event.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import generateTicketCode from "../utils/generateTicketCode.js";

const createUniqueTicketCode = async () => {
  // Extremely low collision odds (48 random bits), but loop just in case.
  let code = generateTicketCode();
  // eslint-disable-next-line no-await-in-loop
  while (await Registration.exists({ ticketCode: code })) {
    code = generateTicketCode();
  }
  return code;
};

export const registerForEvent = asyncHandler(eventWrite(async (req, res) => {
  const { eventId } = req.params;
  const { phone, studentId, notes } = req.body;

  const event = await Event.findById(eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }

  if (event.status === "Cancelled" || event.status === "Completed") {
    return res.status(400).json({ success: false, message: `Cannot register, event is ${event.status.toLowerCase()}` });
  }

  const existing = await Registration.findOne({ event: eventId, user: req.user._id });
  if (existing && SEAT_OCCUPYING_STATUSES.includes(existing.status)) {
    return res.status(409).json({ success: false, message: "You are already registered for this event" });
  }

  const registeredCount = await Registration.countDocuments({
    event: eventId,
    status: { $in: SEAT_OCCUPYING_STATUSES },
  });
  if (registeredCount >= event.maxParticipants) {
    return res.status(400).json({ success: false, message: "No seats available for this event" });
  }

  if (event.isPaid) {
    return res.status(409).json({ success: false, message: "Paid registration is unavailable." });
  }
  const paymentFields = {
    paymentStatus: "Not Required",
    amountPaid: 0,
    paymentId: "",
    paymentMethod: "",
  };

  let registration;
  if (existing) {
    existing.status = "Registered";
    existing.phone = phone;
    existing.studentId = studentId;
    existing.notes = notes || "";
    existing.checkedInAt = null;
    Object.assign(existing, paymentFields);
    existing.ticketCode = await createUniqueTicketCode();
    registration = await existing.save();
  } else {
    registration = await Registration.create({
      event: eventId,
      user: req.user._id,
      phone,
      studentId,
      notes: notes || "",
      ticketCode: await createUniqueTicketCode(),
      ...paymentFields,
    });
  }

  res.status(201).json({ success: true, message: "Registered successfully", registration });
}));

export const cancelRegistration = asyncHandler(eventWrite(async (req, res) => {
  const { eventId } = req.params;

  const registration = await Registration.findOneAndUpdate(
    { event: eventId, user: req.user._id, status: "Registered" },
    { status: "Cancelled" },
    { new: true }
  );
  if (!registration) {
    return res.status(404).json({ success: false, message: "Active registration not found" });
  }

  res.status(200).json({ success: true, message: "Registration cancelled", registration });
}));

export const getMyRegistrations = asyncHandler(async (req, res) => {
  const registrations = await Registration.find({ user: req.user._id })
    .populate("event")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: registrations.length, registrations });
});

export const getEventRegistrations = asyncHandler(async (req, res) => {
  const { eventId } = req.params;

  const registrations = await Registration.find({ event: eventId })
    .populate("user", "name email department")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: registrations.length, registrations });
});

export const markAttendance = asyncHandler(async (req, res) => {
  const { eventId, registrationId } = req.params;
  return checkIn({ _id: registrationId, event: eventId }, res, false);
});

// Admin-facing: look up a student's digital pass by its ticket code (e.g.
// after scanning the QR code at the venue entrance) without changing
// anything yet, so staff can confirm identity first.
export const verifyTicket = asyncHandler(async (req, res) => {
  const { ticketCode } = req.params;

  const registration = await Registration.findOne({ ticketCode })
    .populate("event")
    .populate("user", "name email department");

  if (!registration) {
    return res.status(404).json({ success: false, message: "No pass found for this ticket code" });
  }

  res.status(200).json({ success: true, registration });
});

// Admin-facing: check a student in at the door using their ticket code.
export const checkInByTicket = asyncHandler(async (req, res) => {
  return checkIn({ ticketCode: req.params.ticketCode }, res, true);
});

async function checkIn(filter, res, includeDetails) {
  const query = Registration.findOneAndUpdate(
    { ...filter, status: "Registered" },
    { status: "Attended", checkedInAt: new Date() },
    { new: true }
  );
  if (includeDetails) query.populate("event").populate("user", "name email department");
  const registration = await query;
  if (registration) return res.json({ success: true, message: "Checked in successfully", registration });

  const previous = await Registration.findOne(filter).select("status");
  if (!previous) return res.status(404).json({ success: false, message: "Registration not found" });
  if (previous.status === "Cancelled") {
    return res.status(400).json({ success: false, message: "This registration was cancelled" });
  }
  return res.status(409).json({ success: false, message: "This pass has already been checked in" });
}
