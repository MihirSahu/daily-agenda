import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getUser, createUser } from "@/lib/db";
import { hashPassword, verifyPassword, createSession } from "@/lib/auth";

const INVITE_CODE = "your-invite-code";

export async function POST(request: NextRequest) {
  const { action, username, password, inviteCode } = await request.json();

  if (action === "logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete("schedule_session");
    return res;
  }

  if (!username || !password) {
    return NextResponse.json({ error: "Username and password required" }, { status: 400 });
  }

  if (action === "register") {
    if (inviteCode !== INVITE_CODE) {
      return NextResponse.json({ error: "Invalid invite code" }, { status: 403 });
    }
    const existing = getUser(username);
    if (existing) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }
    const hashed = await hashPassword(password);
    createUser(username, hashed);
    const token = createSession(username);
    const res = NextResponse.json({ ok: true, username });
    res.cookies.set("schedule_session", token, {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "lax",
    });
    return res;
  }

  if (action === "login") {
    const user = getUser(username);
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }
    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }
    const token = createSession(username);
    const res = NextResponse.json({ ok: true, username });
    res.cookies.set("schedule_session", token, {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "lax",
    });
    return res;
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

export async function GET() {
  const { getSession } = await import("@/lib/auth");
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, username: session.username });
}
