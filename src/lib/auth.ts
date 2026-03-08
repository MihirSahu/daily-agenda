import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

const SESSION_COOKIE = "schedule_session";

export interface Session {
  username: string;
  ts: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hashSync(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compareSync(password, hash);
}

export function createSession(username: string): string {
  const token = Buffer.from(JSON.stringify({ username, ts: Date.now() })).toString("base64");
  return token;
}

export function parseSession(token: string): Session | null {
  try {
    return JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return parseSession(token);
}
