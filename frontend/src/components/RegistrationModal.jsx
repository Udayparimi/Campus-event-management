import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

const emptyDetails = { phone: "", studentId: "", notes: "" };

const validateDetails = (values) => {
  const errors = {};
  if (!values.phone.trim()) errors.phone = "Phone number is required";
  else if (!/^[0-9+\-\s()]{7,20}$/.test(values.phone.trim())) errors.phone = "Enter a valid phone number";

  if (!values.studentId.trim()) errors.studentId = "Student / roll number is required";

  if (values.notes.length > 300) errors.notes = "Keep notes under 300 characters";

  return errors;
};

const RegistrationModal = ({ event, onClose, onSubmit, submitting }) => {
  const { user } = useAuth();
  const [details, setDetails] = useState(emptyDetails);
  const [detailErrors, setDetailErrors] = useState({});
  const [detailTouched, setDetailTouched] = useState({});

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handleDetailChange = (e) => {
    const { name, value } = e.target;
    setDetails((prev) => ({ ...prev, [name]: value }));
  };

  const handleDetailBlur = (e) => {
    setDetailTouched((prev) => ({ ...prev, [e.target.name]: true }));
    setDetailErrors(validateDetails(details));
  };

  const handleDetailsSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateDetails(details);
    setDetailErrors(validationErrors);
    setDetailTouched({ phone: true, studentId: true, notes: true });
    if (Object.keys(validationErrors).length > 0) return;

    onSubmit(details);
  };

  const detailFieldClass = (name) =>
    `input-field ${detailTouched[name] && detailErrors[name] ? "border-red-400 focus:ring-red-400" : ""}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-gray-900/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg glass-panel rounded-2xl p-6 sm:p-8 space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-500">
              Register for
            </p>
            <h2 className="text-xl font-bold text-gray-900">{event.eventName}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none -mt-1"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <div className="rounded-lg bg-primary-50/70 border border-primary-100 px-3 py-2 text-xs text-primary-700 grid grid-cols-2 gap-1">
          <span>📅 {new Date(event.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
          <span>📍 {event.venue}</span>
          <span>🎟️ {event.availableSeats} seats left</span>
          <span>Free admission</span>
        </div>

          <form onSubmit={handleDetailsSubmit} className="space-y-4">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input
                type="tel"
                id="phone" name="phone"
                value={details.phone}
                onChange={handleDetailChange}
                onBlur={handleDetailBlur}
                placeholder="e.g. 98765 43210"
                className={detailFieldClass("phone")}
              />
              {detailTouched.phone && detailErrors.phone && (
                <p className="text-xs text-red-500 mt-1">{detailErrors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="studentId" className="block text-sm font-medium text-gray-700 mb-1">Student / Roll Number</label>
              <input
                type="text"
                id="studentId" name="studentId"
                value={details.studentId}
                onChange={handleDetailChange}
                onBlur={handleDetailBlur}
                placeholder="e.g. 21CS045"
                className={detailFieldClass("studentId")}
              />
              {detailTouched.studentId && detailErrors.studentId && (
                <p className="text-xs text-red-500 mt-1">{detailErrors.studentId}</p>
              )}
            </div>

            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                Notes <span className="text-gray-400 font-normal">(dietary needs, accessibility, etc. — optional)</span>
              </label>
              <textarea
                id="notes" name="notes"
                rows="3"
                value={details.notes}
                onChange={handleDetailChange}
                onBlur={handleDetailBlur}
                placeholder="Anything the organizers should know"
                className={detailFieldClass("notes")}
              />
              {detailTouched.notes && detailErrors.notes && (
                <p className="text-xs text-red-500 mt-1">{detailErrors.notes}</p>
              )}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border-2 border-gray-200 text-gray-600 font-medium py-2.5 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-gradient flex-1 rounded-lg py-2.5">
                {submitting ? "Confirming…" : "Confirm registration"}
              </button>
            </div>
          </form>

        <p className="text-[11px] text-gray-400 text-center">Registering as {user?.name}</p>
      </div>
    </div>
  );
};

export default RegistrationModal;
