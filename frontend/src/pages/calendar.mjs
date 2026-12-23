const stamp = date => new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escapeText = value => String(value ?? "")
  .replace(/\\/g, "\\\\").replace(/\r\n|\n|\r/g, "\\n").replace(/[,;]/g, "\\$&");

// Calendar readers unfold lines starting with a space. Count bytes, not characters.
function fold(line) {
  const encoder = new TextEncoder();
  let out = "", length = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (length + size > 75) {
      out += "\r\n ";
      length = 1;
    }
    out += char;
    length += size;
  }
  return out;
}

export function calendarEntry(event, now = new Date()) {
  if (!event.eventDate || !Number.isFinite(Date.parse(event.eventDate)) ||
      ["Cancelled", "Completed"].includes(event.status)) return null;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Campus Events//Schedule//EN",
    "BEGIN:VEVENT", "UID:" + escapeText(event._id) + "@campus-events.local",
    "DTSTAMP:" + stamp(now), "DTSTART:" + stamp(event.eventDate),
    "SUMMARY:" + escapeText(event.eventName), "LOCATION:" + escapeText(event.venue),
    "DESCRIPTION:" + escapeText(event.description),
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

export function downloadCalendar(event) {
  const entry = calendarEntry(event);
  if (!entry) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([entry], { type: "text/calendar;charset=utf-8" }));
  link.download = "campus-event.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
