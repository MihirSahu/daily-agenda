import fs from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DB_PATH, "users.json");
const CHECKLIST_FILE = path.join(DB_PATH, "checklist.json");

export interface User {
  username: string;
  password: string;
  createdAt: string;
}

export interface ChecklistEntry {
  dayType: string;
  checked: Record<string, boolean>;
  updatedAt?: string;
}

function ensureDir(): void {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(DB_PATH, { recursive: true });
  }
}

function readJSON<T>(filepath: string, fallback: T): T {
  ensureDir();
  if (!fs.existsSync(filepath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filepath, "utf-8"));
  } catch {
    return fallback;
  }
}

function writeJSON(filepath: string, data: unknown): void {
  ensureDir();
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
}

// --- Users ---
export function getUser(username: string): User | null {
  const users = readJSON<Record<string, User>>(USERS_FILE, {});
  return users[username] || null;
}

export function createUser(username: string, hashedPassword: string): User {
  const users = readJSON<Record<string, User>>(USERS_FILE, {});
  users[username] = { username, password: hashedPassword, createdAt: new Date().toISOString() };
  writeJSON(USERS_FILE, users);
  return users[username];
}

// --- Checklist ---
export function getChecklistForDate(username: string, date: string): ChecklistEntry | null {
  const data = readJSON<Record<string, Record<string, ChecklistEntry>>>(CHECKLIST_FILE, {});
  return data?.[username]?.[date] || null;
}

export function saveChecklistForDate(username: string, date: string, checklist: ChecklistEntry): ChecklistEntry {
  const data = readJSON<Record<string, Record<string, ChecklistEntry>>>(CHECKLIST_FILE, {});
  if (!data[username]) data[username] = {};
  data[username][date] = { ...checklist, updatedAt: new Date().toISOString() };
  writeJSON(CHECKLIST_FILE, data);
  return data[username][date];
}

export function getHistory(username: string, days: number = 30): Record<string, ChecklistEntry> {
  const data = readJSON<Record<string, Record<string, ChecklistEntry>>>(CHECKLIST_FILE, {});
  const userData = data?.[username] || {};
  const entries = Object.entries(userData)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, days);
  return Object.fromEntries(entries);
}
