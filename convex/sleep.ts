import {
  httpAction,
  internalMutation,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

const SLEEP_SOURCE = "apple_health_shortcut";
const SHORTCUT_PAYLOAD_SOURCE = "apple_health_shortcut_v1";
const SLEEP_STALE_AFTER_MS = 36 * 60 * 60 * 1000;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHORTCUT_TIMESTAMP_RE =
  /^([A-Za-z.]+)\s+(\d{1,2}),\s*(\d{4})\s+at\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i;
const SHORTCUT_MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

type SleepAggregate = {
  date: string;
  totalSleepMinutes: number;
  sleepStartAt: string;
  sleepEndAt: string;
  sampleCount: number;
};

type NormalizedShortcutSample = {
  wakeDate: string;
  startAt: string;
  endAt: string;
  category: string;
};

type NormalizedShortcutPayload = {
  source: string;
  sentAt: string;
  windowDays: number;
  samples: NormalizedShortcutSample[];
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
    },
  });
}

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDateKey(dateKey: string): boolean {
  if (!DATE_KEY_RE.test(dateKey)) {
    return false;
  }

  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function formatDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function padDatePart(value: number): string {
  return value.toString().padStart(2, "0");
}

function addDays(dateKey: string, days: number): string {
  const next = parseDateKey(dateKey);
  next.setUTCDate(next.getUTCDate() + days);
  return formatDateKey(next);
}

function isAsleepCategory(category: string): boolean {
  return category.trim().toLowerCase().startsWith("asleep");
}

function parseJsonString(value: string): unknown | null {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parseJsonLines(value: string): unknown[] | null {
  const lines = value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [];
  }

  const parsed: unknown[] = [];
  for (const line of lines) {
    const item = parseJsonString(line);
    if (item === null) {
      return null;
    }
    parsed.push(item);
  }
  return parsed;
}

function parseStructuredValue(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return value;
  }

  return parseJsonString(trimmed) ?? parseJsonLines(trimmed) ?? value;
}

type ParsedTimestamp = {
  normalized: string;
  dateKey: string;
};

function parseShortcutTimestamp(value: string): ParsedTimestamp | null {
  const normalizedInput = value
    .replace(/[\u00A0\u202F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const match = normalizedInput.match(SHORTCUT_TIMESTAMP_RE);

  if (!match) {
    return null;
  }

  const [
    ,
    rawMonth,
    rawDay,
    rawYear,
    rawHour,
    rawMinute,
    rawSecond,
    rawPeriod,
  ] = match;
  const monthKey = rawMonth.toLowerCase().replace(/\.$/, "");
  const month = SHORTCUT_MONTHS[monthKey];

  if (month === undefined) {
    return null;
  }

  const day = Number(rawDay);
  const year = Number(rawYear);
  const hour12 = Number(rawHour);
  const minute = Number(rawMinute);
  const second = rawSecond ? Number(rawSecond) : 0;

  if (
    !Number.isInteger(day) ||
    !Number.isInteger(year) ||
    !Number.isInteger(hour12) ||
    !Number.isInteger(minute) ||
    !Number.isInteger(second) ||
    day < 1 ||
    hour12 < 1 ||
    hour12 > 12 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const hour24 =
    rawPeriod.toUpperCase() === "AM"
      ? hour12 % 12
      : hour12 % 12 === 0
        ? 12
        : (hour12 % 12) + 12;
  const candidate = new Date(year, month, day, hour24, minute, second);

  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  const dateKey = `${year}-${padDatePart(month + 1)}-${padDatePart(day)}`;

  return {
    normalized: `${dateKey}T${padDatePart(hour24)}:${padDatePart(minute)}:${padDatePart(
      second,
    )}`,
    dateKey,
  };
}

// Preserve local wall-clock values from Shortcuts when no timezone is present.
function parseSupportedTimestamp(value: unknown): ParsedTimestamp | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const shortcutTimestamp = parseShortcutTimestamp(trimmed);
  if (shortcutTimestamp) {
    return shortcutTimestamp;
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isNaN(parsedMs)) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    return {
      normalized: trimmed,
      dateKey: trimmed.slice(0, 10),
    };
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {
      normalized: `${trimmed}T00:00:00`,
      dateKey: trimmed,
    };
  }

  const parsedDate = new Date(parsedMs);
  return {
    normalized: parsedDate.toISOString(),
    dateKey: formatDateKey(parsedDate),
  };
}

function normalizePayloadSource(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  if (
    normalized === SHORTCUT_PAYLOAD_SOURCE ||
    normalized === "apple_health_shortcuts_v1" ||
    normalized === "apple_health_shortcuts"
  ) {
    return SHORTCUT_PAYLOAD_SOURCE;
  }

  return null;
}

function normalizeSentAt(value: unknown): string | null {
  return parseSupportedTimestamp(value)?.normalized ?? null;
}

function normalizeTimestamp(value: unknown): string | null {
  return parseSupportedTimestamp(value)?.normalized ?? null;
}

function normalizeWakeDate(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (isValidDateKey(trimmed)) {
    return trimmed;
  }

  const parsedTimestamp = parseSupportedTimestamp(trimmed);
  if (parsedTimestamp && isValidDateKey(parsedTimestamp.dateKey)) {
    return parsedTimestamp.dateKey;
  }

  return null;
}

function normalizeWindowDays(value: unknown): number | null {
  const normalized =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.trim())
        : Number.NaN;

  if (!Number.isInteger(normalized) || normalized < 1 || normalized > 3650) {
    return null;
  }

  return normalized;
}

function normalizeCategory(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const compact = trimmed.replace(/[\s_-]/g, "").toLowerCase();

  if (compact === "core" || compact === "asleepcore") {
    return "asleepCore";
  }
  if (compact === "rem" || compact === "asleeprem") {
    return "asleepREM";
  }
  if (compact === "deep" || compact === "asleepdeep") {
    return "asleepDeep";
  }
  if (compact === "awake") {
    return "awake";
  }
  if (compact === "inbed") {
    return "inBed";
  }
  if (compact === "sleep" || compact === "asleep") {
    return "asleep";
  }
  if (trimmed.toLowerCase().startsWith("asleep")) {
    return trimmed;
  }

  return trimmed;
}

function deriveWakeDate(
  rawWakeDate: unknown,
  rawEndAt: unknown,
  rawStartAt: unknown,
): string | null {
  const normalizedWakeDate = normalizeWakeDate(rawWakeDate);
  if (normalizedWakeDate) {
    return normalizedWakeDate;
  }

  const candidates = [rawEndAt, rawStartAt];
  for (const candidate of candidates) {
    const parsedTimestamp = parseSupportedTimestamp(candidate);
    if (parsedTimestamp && isValidDateKey(parsedTimestamp.dateKey)) {
      return parsedTimestamp.dateKey;
    }
  }

  return null;
}

function normalizeShortcutSample(
  rawSample: unknown,
  index: number,
): NormalizedShortcutSample | { error: string } {
  if (!isPlainObject(rawSample)) {
    return { error: `Sample ${index + 1} must be an object` };
  }

  const rawStartAt = rawSample.startAt ?? rawSample.start;
  const rawEndAt = rawSample.endAt ?? rawSample.end;
  const startAt = normalizeTimestamp(rawStartAt);
  const endAt = normalizeTimestamp(rawEndAt);
  const wakeDate = deriveWakeDate(rawSample.wakeDate, rawEndAt, rawStartAt);
  const category = normalizeCategory(rawSample.category ?? rawSample.value);

  if (!startAt || !endAt) {
    return { error: `Sample ${index + 1} has invalid timestamps` };
  }

  if (!wakeDate) {
    return { error: `Sample ${index + 1} has an invalid wakeDate` };
  }

  if (!category) {
    return { error: `Sample ${index + 1} has an invalid category` };
  }

  return {
    wakeDate,
    startAt,
    endAt,
    category,
  };
}

function normalizeShortcutPayload(
  rawPayload: unknown,
): NormalizedShortcutPayload | { error: string } {
  const parsedEnvelope = parseStructuredValue(rawPayload);
  if (!isPlainObject(parsedEnvelope)) {
    return { error: "Request body must be a JSON object" };
  }
  let envelope: Record<string, unknown> = parsedEnvelope;

  const nestedPayload = parseStructuredValue(envelope.samples);
  if (
    isPlainObject(nestedPayload) &&
    ("samples" in nestedPayload ||
      "source" in nestedPayload ||
      "sentAt" in nestedPayload)
  ) {
    envelope = {
      ...envelope,
      ...nestedPayload,
    };
  }

  const source = normalizePayloadSource(envelope.source);
  if (!source) {
    return { error: "Unsupported source" };
  }

  const sentAt = normalizeSentAt(envelope.sentAt);
  if (!sentAt) {
    return { error: "sentAt must be a valid timestamp" };
  }

  const windowDays = normalizeWindowDays(envelope.windowDays);
  if (windowDays === null) {
    return { error: "windowDays must be an integer between 1 and 3650" };
  }

  const rawSamples = parseStructuredValue(envelope.samples);
  let samplesSource: unknown = rawSamples;
  if (isPlainObject(rawSamples) && "samples" in rawSamples) {
    samplesSource = parseStructuredValue(rawSamples.samples);
  }

  if (!Array.isArray(samplesSource)) {
    return {
      error: "samples must be an array or a stringified array of objects",
    };
  }

  const samples: NormalizedShortcutSample[] = [];
  for (const [index, rawSample] of samplesSource.entries()) {
    const normalizedSample = normalizeShortcutSample(rawSample, index);
    if ("error" in normalizedSample) {
      return normalizedSample;
    }
    samples.push(normalizedSample);
  }

  return {
    source,
    sentAt,
    windowDays,
    samples,
  };
}

function parseBearerToken(authHeader: string | null): {
  tokenId: string;
  tokenSecret: string;
} | null {
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const rawToken = authHeader.slice("Bearer ".length).trim();
  const separatorIndex = rawToken.indexOf(".");
  if (separatorIndex <= 0 || separatorIndex === rawToken.length - 1) {
    return null;
  }

  return {
    tokenId: rawToken.slice(0, separatorIndex),
    tokenSecret: rawToken.slice(separatorIndex + 1),
  };
}

function randomHex(bytes: number): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
}

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest), (part) =>
    part.toString(16).padStart(2, "0"),
  ).join("");
}

async function buildSyncTokenRecord(userId: string) {
  const tokenId = randomHex(8);
  const tokenSecret = randomHex(24);
  const token = `${tokenId}.${tokenSecret}`;
  const tokenHash = await sha256Hex(token);

  return {
    token,
    record: {
      userId,
      source: SLEEP_SOURCE,
      tokenId,
      tokenHash,
      tokenPreview: `${tokenId}.${tokenSecret.slice(0, 4)}...${tokenSecret.slice(-4)}`,
      isActive: true,
      lastError: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };
}

async function deactivateActiveSleepSources(ctx: MutationCtx, userId: string) {
  const existingSources = await ctx.db
    .query("sleepSyncSources")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .collect();

  const now = new Date().toISOString();
  for (const source of existingSources) {
    if (!source.isActive) {
      continue;
    }

    await ctx.db.patch(source._id, {
      isActive: false,
      updatedAt: now,
    });
  }
}

function buildWindowDates(sentAt: string, windowDays: number): string[] | null {
  if (!sentAt.includes("T")) {
    return null;
  }

  const endDateKey = sentAt.slice(0, 10);
  if (
    !DATE_KEY_RE.test(endDateKey) ||
    Number.isNaN(new Date(sentAt).getTime())
  ) {
    return null;
  }

  const dates: string[] = [];
  for (let offset = windowDays - 1; offset >= 0; offset -= 1) {
    dates.push(addDays(endDateKey, -offset));
  }
  return dates;
}

function validateShortcutPayload(
  payload: NormalizedShortcutPayload,
): { windowDates: string[] } | { error: string } {
  if (payload.source !== SHORTCUT_PAYLOAD_SOURCE) {
    return { error: "Unsupported source" };
  }

  const windowDates = buildWindowDates(payload.sentAt, payload.windowDays);
  if (!windowDates) {
    return {
      error: "sentAt must resolve to a timestamp with a YYYY-MM-DD date prefix",
    };
  }

  for (const sample of payload.samples) {
    if (!isValidDateKey(sample.wakeDate)) {
      return { error: `Invalid wakeDate: ${sample.wakeDate}` };
    }

    const startAtMs = new Date(sample.startAt).getTime();
    const endAtMs = new Date(sample.endAt).getTime();

    if (Number.isNaN(startAtMs) || Number.isNaN(endAtMs)) {
      return { error: `Invalid timestamps for wakeDate ${sample.wakeDate}` };
    }

    if (endAtMs <= startAtMs) {
      return {
        error: `endAt must be after startAt for wakeDate ${sample.wakeDate}`,
      };
    }
  }

  return { windowDates };
}

function aggregateSleepSamples(
  samples: Array<{
    wakeDate: string;
    startAt: string;
    endAt: string;
    category: string;
  }>,
): Map<string, SleepAggregate> {
  const aggregates = new Map<string, SleepAggregate>();

  for (const sample of samples) {
    if (!isAsleepCategory(sample.category)) {
      continue;
    }

    const startAtMs = new Date(sample.startAt).getTime();
    const endAtMs = new Date(sample.endAt).getTime();
    const durationMs = endAtMs - startAtMs;
    const existing = aggregates.get(sample.wakeDate);

    if (!existing) {
      aggregates.set(sample.wakeDate, {
        date: sample.wakeDate,
        totalSleepMinutes: Math.max(1, Math.round(durationMs / 60000)),
        sleepStartAt: sample.startAt,
        sleepEndAt: sample.endAt,
        sampleCount: 1,
      });
      continue;
    }

    existing.totalSleepMinutes += Math.max(1, Math.round(durationMs / 60000));
    existing.sleepStartAt =
      new Date(sample.startAt).getTime() <
      new Date(existing.sleepStartAt).getTime()
        ? sample.startAt
        : existing.sleepStartAt;
    existing.sleepEndAt =
      new Date(sample.endAt).getTime() > new Date(existing.sleepEndAt).getTime()
        ? sample.endAt
        : existing.sleepEndAt;
    existing.sampleCount += 1;
  }

  return aggregates;
}

async function upsertSleepNight(
  ctx: MutationCtx,
  userId: string,
  aggregate: SleepAggregate,
  ingestedAt: string,
) {
  const existing = await ctx.db
    .query("sleepNights")
    .withIndex("by_user_date", (q) =>
      q.eq("userId", userId).eq("date", aggregate.date),
    )
    .first();

  if (existing) {
    await ctx.db.patch(existing._id, {
      totalSleepMinutes: aggregate.totalSleepMinutes,
      sleepStartAt: aggregate.sleepStartAt,
      sleepEndAt: aggregate.sleepEndAt,
      sampleCount: aggregate.sampleCount,
      source: SLEEP_SOURCE,
      lastIngestedAt: ingestedAt,
      updatedAt: ingestedAt,
    });
    return;
  }

  await ctx.db.insert("sleepNights", {
    userId,
    date: aggregate.date,
    totalSleepMinutes: aggregate.totalSleepMinutes,
    sleepStartAt: aggregate.sleepStartAt,
    sleepEndAt: aggregate.sleepEndAt,
    sampleCount: aggregate.sampleCount,
    source: SLEEP_SOURCE,
    lastIngestedAt: ingestedAt,
    createdAt: ingestedAt,
    updatedAt: ingestedAt,
  });
}

async function deleteSleepNightIfPresent(
  ctx: MutationCtx,
  userId: string,
  date: string,
) {
  const existing = await ctx.db
    .query("sleepNights")
    .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", date))
    .first();

  if (existing) {
    await ctx.db.delete(existing._id);
  }
}

export const getPageData = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const [sources, nights] = await Promise.all([
      ctx.db
        .query("sleepSyncSources")
        .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
        .collect(),
      ctx.db
        .query("sleepNights")
        .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
        .collect(),
    ]);

    const activeSource =
      [...sources]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .find((source) => source.isActive) ?? null;

    const sortedNights = [...nights].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    const earliestNightDate =
      sortedNights.length > 0 ? sortedNights[0].date : null;
    const latestNightDate =
      sortedNights.length > 0
        ? sortedNights[sortedNights.length - 1].date
        : null;

    return {
      hasActiveSource: !!activeSource,
      syncStatus: activeSource
        ? {
            tokenPreview: activeSource.tokenPreview,
            lastAttemptAt: activeSource.lastAttemptAt ?? null,
            lastSuccessAt: activeSource.lastSuccessAt ?? null,
            lastError: activeSource.lastError || null,
            lastWindowDays: activeSource.lastWindowDays ?? null,
            latestNightDate,
            isStale: activeSource.lastSuccessAt
              ? Date.now() - new Date(activeSource.lastSuccessAt).getTime() >
                SLEEP_STALE_AFTER_MS
              : false,
          }
        : null,
      nights: sortedNights.map((night) => ({
        date: night.date,
        totalSleepMinutes: night.totalSleepMinutes,
        sleepStartAt: night.sleepStartAt,
        sleepEndAt: night.sleepEndAt,
        sampleCount: night.sampleCount,
        source: night.source,
        lastIngestedAt: night.lastIngestedAt,
        updatedAt: night.updatedAt,
      })),
      earliestNightDate,
      latestNightDate,
    };
  },
});

export const generateSyncToken = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const existingActiveSource = await ctx.db
      .query("sleepSyncSources")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();

    if (existingActiveSource.some((source) => source.isActive)) {
      throw new Error("A sleep sync token already exists. Rotate it instead.");
    }

    const { token, record } = await buildSyncTokenRecord(identity.subject);
    await ctx.db.insert("sleepSyncSources", record);

    return {
      token,
      tokenPreview: record.tokenPreview,
    };
  },
});

export const rotateSyncToken = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    await deactivateActiveSleepSources(ctx, identity.subject);
    const { token, record } = await buildSyncTokenRecord(identity.subject);
    await ctx.db.insert("sleepSyncSources", record);

    return {
      token,
      tokenPreview: record.tokenPreview,
    };
  },
});

export const ingestFromShortcut = internalMutation({
  args: {
    tokenId: v.string(),
    tokenSecret: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const source = await ctx.db
      .query("sleepSyncSources")
      .withIndex("by_tokenId", (q) => q.eq("tokenId", args.tokenId))
      .first();

    if (!source) {
      return { ok: false, status: 401, error: "Unknown token" };
    }

    const attemptedAt = new Date().toISOString();
    await ctx.db.patch(source._id, {
      lastAttemptAt: attemptedAt,
      updatedAt: attemptedAt,
    });

    if (!source.isActive) {
      await ctx.db.patch(source._id, {
        lastError: "Inactive token",
        updatedAt: attemptedAt,
      });
      return { ok: false, status: 401, error: "Inactive token" };
    }

    const tokenHash = await sha256Hex(`${args.tokenId}.${args.tokenSecret}`);
    if (tokenHash !== source.tokenHash) {
      await ctx.db.patch(source._id, {
        lastError: "Invalid token secret",
        updatedAt: attemptedAt,
      });
      return { ok: false, status: 401, error: "Invalid token" };
    }

    const normalizedPayload = normalizeShortcutPayload(args.payload);
    if ("error" in normalizedPayload) {
      await ctx.db.patch(source._id, {
        lastError: normalizedPayload.error,
        updatedAt: attemptedAt,
      });
      return { ok: false, status: 400, error: normalizedPayload.error };
    }

    const validation = validateShortcutPayload(normalizedPayload);
    if ("error" in validation) {
      await ctx.db.patch(source._id, {
        lastError: validation.error,
        lastWindowDays: normalizedPayload.windowDays,
        updatedAt: attemptedAt,
      });
      return { ok: false, status: 400, error: validation.error };
    }

    const aggregates = aggregateSleepSamples(normalizedPayload.samples);
    const updatedDates = new Set<string>();

    for (const date of validation.windowDates) {
      const aggregate = aggregates.get(date);
      if (aggregate) {
        await upsertSleepNight(ctx, source.userId, aggregate, attemptedAt);
      } else {
        await deleteSleepNightIfPresent(ctx, source.userId, date);
      }
      updatedDates.add(date);
    }

    for (const [date, aggregate] of aggregates.entries()) {
      if (updatedDates.has(date)) {
        continue;
      }

      await upsertSleepNight(ctx, source.userId, aggregate, attemptedAt);
      updatedDates.add(date);
    }

    await ctx.db.patch(source._id, {
      lastSuccessAt: attemptedAt,
      lastError: "",
      lastWindowDays: normalizedPayload.windowDays,
      updatedAt: attemptedAt,
    });

    return {
      ok: true,
      status: 200,
      updatedDates: [...updatedDates].sort(),
    };
  },
});

export const ingestAppleHealth = httpAction(async (ctx, request) => {
  const parsedToken = parseBearerToken(request.headers.get("Authorization"));
  if (!parsedToken) {
    return jsonResponse(
      { ok: false, error: "Missing or malformed bearer token" },
      401,
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse(
      { ok: false, error: "Request body must be valid JSON" },
      400,
    );
  }

  const result = await ctx.runMutation(internal.sleep.ingestFromShortcut, {
    tokenId: parsedToken.tokenId,
    tokenSecret: parsedToken.tokenSecret,
    payload,
  });

  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error }, result.status);
  }

  return jsonResponse(
    {
      ok: true,
      updatedDates: result.updatedDates,
    },
    200,
  );
});
