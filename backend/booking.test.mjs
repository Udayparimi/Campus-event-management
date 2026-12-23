import test from "node:test";
import assert from "node:assert/strict";
import { eventWrite } from "./utils/eventWrite.js";
import { validateRegistrationInput } from "./middleware/validate.js";

test("two concurrent requests cannot claim the same last seat", async () => {
  let remaining = 1;
  const book = eventWrite(async () => {
    const available = remaining > 0;
    await new Promise(resolve => setImmediate(resolve));
    if (available) remaining--;
    return available;
  });
  const results = await Promise.all(["ab", "AB"].map(eventId => book({ params: { eventId } })));
  assert.deepEqual(results, [true, false]);
  assert.equal(remaining, 0);
});

test("a failed booking releases the event for the next operation", async () => {
  const request = { params: { id: "one" } };
  const write = eventWrite(async () => { throw new Error("Cancelled"); });
  await assert.rejects(write(request), /Cancelled/);
  assert.equal(await eventWrite(async () => "ok")(request), "ok");
});

test("registration accepts only attendee fields and rejects payment payloads", () => {
  const details = { phone: "0000000000", studentId: "SAMPLE", notes: "" };
  function validate(body) {
    let status;
    const response = { status(code) { status = code; return this; }, json() {} };
    validateRegistrationInput({ body }, response, () => { status = 200; });
    return status;
  }
  assert.equal(validate(details), 200);
  assert.equal(validate({ ...details, payment: {} }), 400);
  assert.equal(validate({ ...details, notes: [] }), 400);
});
