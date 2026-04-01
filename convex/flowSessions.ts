import { query, mutation, type MutationCtx } from "./_generated/server";
import { v } from "convex/values";

const flowActivityCompositionValidator = v.union(
  v.literal("single"),
  v.literal("together"),
  v.literal("sequential")
);

const flowActivityComponentValidator = v.object({
  label: v.string(),
  category: v.string(),
  icon: v.string(),
});

const DEFAULT_DEACTIVATED_ACTIVITY = {
  name: "Unlabeled activity",
  category: "routine",
} as const;

function getLegacyDayEndMs(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  return Date.UTC(year, month - 1, day + 1, 0, 0, 0, 0);
}

function getDayEndMs(session: { date: string; dayEndsAt?: string }): number {
  return session.dayEndsAt
    ? new Date(session.dayEndsAt).getTime()
    : getLegacyDayEndMs(session.date);
}

async function cleanupStaleSessions(
  ctx: MutationCtx,
  userId: string
) {
  const allEntries = await ctx.db
    .query("flowSessions")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .collect();

  const staleSessions = allEntries.filter(
    (session) => session.isActive && getDayEndMs(session) <= Date.now()
  );

  for (const session of staleSessions) {
    const updatedAt = new Date().toISOString();
    const patch: {
      activities?: typeof session.activities;
      isActive: boolean;
      updatedAt: string;
    } = {
      isActive: false,
      updatedAt,
    };

    if (session.currentSegmentStart) {
      const startedAtMs = new Date(session.currentSegmentStart).getTime();
      const endedAtMs = Math.min(Date.now(), getDayEndMs(session));

      if (endedAtMs > startedAtMs) {
        patch.activities = [
          ...session.activities,
          {
            ...DEFAULT_DEACTIVATED_ACTIVITY,
            durationMs: Math.max(60000, endedAtMs - startedAtMs),
            startedAt: session.currentSegmentStart,
            loggedAt: new Date(endedAtMs).toISOString(),
          },
        ];
      }
    }

    await ctx.db.patch(session._id, patch);
  }
}

export const getForDate = query({
  args: { date: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("flowSessions")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", identity.subject).eq("date", args.date)
      )
      .first();
  },
});

export const getHistory = query({
  args: { days: v.number() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return {};
    const allEntries = await ctx.db
      .query("flowSessions")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();

    const sorted = allEntries
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, args.days);

    const result: Record<
      string,
      { activityCount: number; totalDurationMs: number }
    > = {};
    for (const entry of sorted) {
      const totalDurationMs = entry.activities.reduce(
        (sum, a) => sum + a.durationMs,
        0
      );
      result[entry.date] = {
        activityCount: entry.activities.length,
        totalDurationMs,
      };
    }
    return result;
  },
});

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const allEntries = await ctx.db
      .query("flowSessions")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();

    return allEntries
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(({ date, activities, activatedAt, updatedAt }) => ({
        date,
        activities,
        activatedAt,
        updatedAt,
      }));
  },
});

export const cleanupStale = mutation({
  args: {},
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await cleanupStaleSessions(ctx, identity.subject);
  },
});

export const activate = mutation({
  args: {
    date: v.string(),
    dayEndsAt: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    await cleanupStaleSessions(ctx, userId);

    const existing = await ctx.db
      .query("flowSessions")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", userId).eq("date", args.date)
      )
      .first();

    const now = new Date().toISOString();

    if (existing) {
      await ctx.db.patch(existing._id, {
        isActive: true,
        currentSegmentStart: now,
        dayEndsAt: args.dayEndsAt,
        switchedToChecklist: false,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("flowSessions", {
        userId,
        date: args.date,
        isActive: true,
        currentSegmentStart: now,
        dayEndsAt: args.dayEndsAt,
        activities: [],
        activatedAt: now,
        updatedAt: now,
      });
    }
  },
});

export const logActivity = mutation({
  args: {
    date: v.string(),
    name: v.string(),
    category: v.string(),
    compositionMode: v.optional(flowActivityCompositionValidator),
    components: v.optional(v.array(flowActivityComponentValidator)),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    await cleanupStaleSessions(ctx, userId);

    const session = await ctx.db
      .query("flowSessions")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", userId).eq("date", args.date)
      )
      .first();

    if (!session || !session.isActive) {
      throw new Error("No active flow session");
    }

    const now = new Date();
    const startTime = new Date(session.currentSegmentStart).getTime();
    const durationMs = Math.max(60000, now.getTime() - startTime);

    if (args.components && args.components.length === 0) {
      throw new Error("Flow activity components cannot be empty");
    }

    if (args.components) {
      if (!args.compositionMode) {
        throw new Error("Flow activity composition mode is required with components");
      }

      if (args.components.length === 1 && args.compositionMode !== "single") {
        throw new Error("Single-component activities must use single composition");
      }

      if (
        args.components.length > 1 &&
        args.compositionMode !== "together" &&
        args.compositionMode !== "sequential"
      ) {
        throw new Error(
          "Multi-component activities must use together or sequential composition"
        );
      }
    } else if (args.compositionMode) {
      throw new Error("Flow activity composition mode requires components");
    }

    const newActivity = {
      name: args.name,
      category: args.category,
      durationMs,
      startedAt: session.currentSegmentStart,
      loggedAt: now.toISOString(),
      ...(args.compositionMode ? { compositionMode: args.compositionMode } : {}),
      ...(args.components ? { components: args.components } : {}),
    };

    await ctx.db.patch(session._id, {
      activities: [...session.activities, newActivity],
      currentSegmentStart: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  },
});

export const deactivate = mutation({
  args: { date: v.string(), skipTrailingActivity: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const session = await ctx.db
      .query("flowSessions")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", userId).eq("date", args.date)
      )
      .first();

    if (session) {
      const now = new Date();
      const endedAtMs = Math.min(now.getTime(), getDayEndMs(session));
      const updatedAt = now.toISOString();
      const patch: {
        activities?: typeof session.activities;
        isActive: boolean;
        updatedAt: string;
        switchedToChecklist?: boolean;
      } = {
        isActive: false,
        updatedAt,
        ...(args.skipTrailingActivity ? { switchedToChecklist: true } : {}),
      };

      if (session.isActive && session.currentSegmentStart && !args.skipTrailingActivity) {
        const startedAtMs = new Date(session.currentSegmentStart).getTime();
        const durationMs = Math.max(60000, endedAtMs - startedAtMs);

        if (endedAtMs > startedAtMs) {
          patch.activities = [
            ...session.activities,
            {
              ...DEFAULT_DEACTIVATED_ACTIVITY,
              durationMs,
              startedAt: session.currentSegmentStart,
              loggedAt: new Date(endedAtMs).toISOString(),
            },
          ];
        }
      }

      await ctx.db.patch(session._id, patch);
    }
  },
});
