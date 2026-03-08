import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getChecklistForDate, saveChecklistForDate } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  if (!date) return NextResponse.json({ error: "Date required" }, { status: 400 });

  const checklist = getChecklistForDate(session.username, date);
  return NextResponse.json({ date, checklist });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { date, dayType, checked } = await request.json();
  if (!date || !dayType) return NextResponse.json({ error: "Date and dayType required" }, { status: 400 });

  const saved = saveChecklistForDate(session.username, date, { dayType, checked: checked || {} });
  return NextResponse.json({ ok: true, checklist: saved });
}
