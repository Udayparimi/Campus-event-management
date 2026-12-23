import assert from "node:assert/strict";
import test from "node:test";
import { calendarEntry } from "./frontend/src/pages/calendar.mjs";

const event = { _id: "demo", eventName: "Art, design; code", venue: "Hall\nA",
  eventDate: "2026-08-10T15:30:00+05:30", description: "🎨".repeat(50) };

test("exports local time in UTC, escapes text and folds Unicode safely", () => {
  const entry = calendarEntry(event);
  assert.ok(entry.includes("DTSTART:20260810T100000Z"));
  assert.ok(entry.includes("SUMMARY:Art\\, design\\; code"));
  assert.ok(entry.includes("LOCATION:Hall\\nA"));
  assert.ok(entry.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  assert.ok(entry.replaceAll("\r\n ", "").includes(event.description));
});

test("closed or invalid events cannot be downloaded", () => {
  for (const status of ["Completed", "Cancelled"]) {
    assert.equal(calendarEntry({ ...event, status }), null);
  }
  assert.equal(calendarEntry({ ...event, eventDate: "unknown" }), null);
});
