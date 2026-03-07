import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

const SESSION_COOKIE = "schedule_session";

export async function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

export function createSession(username) {
  // Simple base64 encoded session token
  const token = Buffer.from(JSON.stringify({ username, ts: Date.now() })).toString("base64");
  return token;
}

export function parseSession(token) {
  try {
    return JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
  } catch {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return parseSession(token);
}
