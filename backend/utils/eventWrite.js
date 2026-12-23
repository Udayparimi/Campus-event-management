// Serialize capacity changes and bookings for each event in a single API process.
// Await the operation itself, even if the HTTP client disconnects early.
const pending = new Map();

export const eventWrite = handler => async (req, res) => {
  const id = (req.params.eventId || req.params.id).toLowerCase();
  const previous = pending.get(id) || Promise.resolve();
  const current = previous.catch(() => {}).then(() => handler(req, res));
  pending.set(id, current);
  try {
    return await current;
  } finally {
    if (pending.get(id) === current) pending.delete(id);
  }
};
