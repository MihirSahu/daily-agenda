import fs from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DB_PATH, "users.json");
const CHECKLIST_FILE = path.join(DB_PATH, "checklist.json");

function ensureDir() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(DB_PATH, { recursive: true });
  }
}

function readJSON(filepath, fallback = {}) {
  ensureDir();
  if (!fs.existsSync(filepath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filepath, "utf-8"));
  } catch {
    return fallback;
  }
}

function writeJSON(filepath, data) {
  ensureDir();
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
}

// --- Users ---
export function getUser(username) {
  const users = readJSON(USERS_FILE, {});
  return users[username] || null;
}

export function createUser(username, hashedPassword) {
  const users = readJSON(USERS_FILE, {});
  users[username] = { username, password: hashedPassword, createdAt: new Date().toISOString() };
  writeJSON(USERS_FILE, users);
  return users[username];
}

// --- Checklist ---
// Structure: { "username": { "2026-03-07": { "gym": { "0": true, "3": true }, dayType: "gym" } } }
export function getChecklistForDate(username, date) {
  const data = readJSON(CHECKLIST_FILE, {});
  return data?.[username]?.[date] || null;
}

export function saveChecklistForDate(username, date, checklist) {
  const data = readJSON(CHECKLIST_FILE, {});
  if (!data[username]) data[username] = {};
  data[username][date] = { ...checklist, updatedAt: new Date().toISOString() };
  writeJSON(CHECKLIST_FILE, data);
  return data[username][date];
}

export function getHistory(username, days = 30) {
  const data = readJSON(CHECKLIST_FILE, {});
  const userData = data?.[username] || {};
  const entries = Object.entries(userData)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, days);
  return Object.fromEntries(entries);
}
