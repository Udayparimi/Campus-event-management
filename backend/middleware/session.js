import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";
import { promisify } from "node:util";
import generateToken from "../utils/generateToken.js";
import User from "../models/User.js";

export const inProduction = () => process.env.NODE_ENV === "production";
const cookieName = "__Host-campus";
const duration = 8 * 60 * 60 * 1000;

export function requireConfiguration() {
  const { SITE_ORIGIN, OPERATOR_KEY, SESSION_SECRET } = process.env;
  if (!SITE_ORIGIN?.startsWith("https://") || new URL(SITE_ORIGIN).origin !== SITE_ORIGIN ||
      !/^[A-Za-z0-9_-]{32,}$/.test(OPERATOR_KEY || "") ||
      !/^[A-Za-z0-9_-]{32,}$/.test(SESSION_SECRET || "") ||
      (process.env.ADMIN_INVITE_CODE && !/^[A-Za-z0-9_-]{32,}$/.test(process.env.ADMIN_INVITE_CODE)) ||
      OPERATOR_KEY === SESSION_SECRET || [OPERATOR_KEY, SESSION_SECRET].includes(process.env.ADMIN_INVITE_CODE)) {
    throw new Error("Configure the HTTPS site origin and independent production secrets.");
  }
}

export function attachSessions(app) {
  const { OPERATOR_KEY, SITE_ORIGIN, SESSION_SECRET } = process.env;
  app.set("trust proxy", "loopback");
  app.use((req, res, next) => {
    const origin = req.get("origin");
    if (!req.secure || req.get("x-operator-key") !== OPERATOR_KEY ||
        (origin && origin !== SITE_ORIGIN) ||
        (!["GET", "HEAD"].includes(req.method) && origin !== SITE_ORIGIN)) {
      return res.status(403).json({ message: "Use the secure campus site." });
    }
    next();
  });
  app.use(session({
    name: cookieName,
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      client: mongoose.connection.getClient(),
      dbName: mongoose.connection.name,
      collectionName: "browser_sessions",
      ttl: duration / 1000,
    }),
    cookie: { path: "/", httpOnly: true, secure: true, sameSite: "lax", maxAge: duration },
  }));
}

export async function startSession(req, user) {
  if (!inProduction()) return { token: generateToken(user._id, user.role) };
  await promisify(req.session.regenerate.bind(req.session))();
  req.session.userId = String(user._id);
  req.session.expiresAt = Date.now() + duration;
  await promisify(req.session.save.bind(req.session))();
  return {};
}

export async function currentUser(req) {
  if (!req.session?.userId || !(req.session.expiresAt > Date.now())) return null;
  // Always read the current role. Never trust a role sent by a browser.
  return User.findById(req.session.userId).select("name email role department");
}

export async function endSession(req, res) {
  if (req.session) await promisify(req.session.destroy.bind(req.session))();
  res.clearCookie(cookieName, { path: "/", httpOnly: true, secure: true, sameSite: "lax" });
  res.status(204).end();
}
