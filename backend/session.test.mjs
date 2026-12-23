import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { requireConfiguration, currentUser, startSession, endSession } from "./middleware/session.js";

const secret = () => randomBytes(32).toString("base64url");
test("HTTPS, independent secrets and an optional strong organizer invite", () => {
  Object.assign(process.env, { SITE_ORIGIN: "https://campus.example.invalid",
    OPERATOR_KEY: secret(), SESSION_SECRET: secret() });
  delete process.env.ADMIN_INVITE_CODE;
  requireConfiguration();
  for (const [key, value] of [["SITE_ORIGIN", "http://localhost"], ["SITE_ORIGIN", "https://campus.example.invalid/"],
    ["OPERATOR_KEY", ""], ["SESSION_SECRET", process.env.OPERATOR_KEY],
    ["ADMIN_INVITE_CODE", "demo"], ["ADMIN_INVITE_CODE", process.env.SESSION_SECRET]]) {
    const old = process.env[key];
    process.env[key] = value;
    assert.throws(requireConfiguration);
    if (old === undefined) delete process.env[key];
    else process.env[key] = old;
  }
  process.env.ADMIN_INVITE_CODE = secret();
  requireConfiguration();
});

test("production rotates the session, expires without a lookup and destroys it at logout", async () => {
  process.env.NODE_ENV = "production";
  const order = [];
  const req = { session: { regenerate(done) {
    order.push("rotate");
    req.session = {
      save(callback) { order.push("save"); callback(); },
      destroy(callback) { order.push("destroy"); callback(); },
    };
    done();
  } } };
  assert.deepEqual(await startSession(req, { _id: "sample", role: "admin" }), {});
  assert.equal(req.session.userId, "sample");
  assert.equal(req.session.role, undefined);
  assert.ok(req.session.expiresAt > Date.now());
  req.session.expiresAt = Date.now() - 1;
  assert.equal(await currentUser(req), null);
  assert.equal(await currentUser({}), null);
  await endSession(req, {
    clearCookie(name, options) {
      assert.equal(name, "__Host-campus");
      assert.ok(options.secure && options.httpOnly && options.path === "/");
      order.push("clear");
    },
    status(code) { assert.equal(code, 204); return { end() {} }; },
  });
  assert.deepEqual(order, ["rotate", "save", "destroy", "clear"]);
});
