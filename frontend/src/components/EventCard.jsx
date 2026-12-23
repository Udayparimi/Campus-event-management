import { Link } from "react-router-dom";
import CountdownTimer from "./CountdownTimer.jsx";

const EventCard = ({ event, user, onRegister, onDelete, isRegistered, registering }) => {
  const date = new Date(event.eventDate);
  const isAdmin = user?.role === "admin";
  const isFull = event.availableSeats <= 0;
  const isClosed = event.status === "Completed" || event.status === "Cancelled";
  const booked = Math.max(0, event.maxParticipants - event.availableSeats);
  const seatPct = event.maxParticipants > 0 ? Math.min(100, Math.round(100 * booked / event.maxParticipants)) : 0;
  const tone = event.eventType === "Workshop" ? "leaf" : event.eventType === "Seminar" ? "ink" : "clay";
  return (
    <article className={"programme " + tone}>
      <header>
        <time dateTime={event.eventDate}>
          <strong>{date.toLocaleDateString("en-IN", { day: "2-digit" })}</strong>
          {date.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
        </time>
        <div className="programme-art" aria-hidden="true"><i/><i/><i/><i/></div>
        <span>{event.eventType}</span>
      </header>
      <div className="programme-body">
        <div className="programme-meta">
          <b>{event.status}</b>
          <span>{event.isPaid ? "₹" + event.price : "Free"}</span>
        </div>
        <h3>{event.eventName}</h3>
        <p>{date.toLocaleString("en-IN", { weekday:"long", hour:"numeric", minute:"2-digit", timeZoneName:"short" })}</p>
        <p>{event.venue}</p>
        <p className="host">Hosted by {event.resourcePerson}</p>
        <div className="programme-capacity">
          <span>{isClosed ? "Registration closed" : isFull ? "Full" : event.availableSeats + " seats left"}</span>
          <span>{booked} / {event.maxParticipants} booked</span>
        </div>
        <progress aria-label="Seats booked" value={seatPct} max="100" />
        <div className="programme-timer"><CountdownTimer targetDate={event.eventDate} status={event.status} compact /></div>
      </div>
      <div className="programme-actions flex flex-wrap gap-2">
        <Link
          to={`/events/${event._id}`}
          className="btn-outline px-3 py-1.5 text-sm rounded-lg"
        >
          View Details
        </Link>

        {!isAdmin && (
          <button
            disabled={event.isPaid || isFull || isClosed || isRegistered || registering}
            onClick={() => onRegister(event)}
            className="btn-gradient px-3 py-1.5 text-sm rounded-lg"
          >
            {isRegistered
              ? "✓ Registered"
              : registering
              ? "Registering..."
              : isClosed
              ? "Closed"
              : isFull
              ? "Full"
              : event.isPaid
              ? "Paid registration unavailable"
              : "Register"}
          </button>
        )}

        {isAdmin && (
          <>
            <Link
              to={`/edit-event/${event._id}`}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Edit
            </Link>
            <button
              onClick={() => onDelete(event._id)}
              className="px-3 py-1.5 text-sm rounded-lg border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
};

export default EventCard;
