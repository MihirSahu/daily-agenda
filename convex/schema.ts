import { defineSchema, defineTable } from "convex/server";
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

export default defineSchema({
  checklists: defineTable({
    userId: v.string(),
    date: v.string(),
    dayType: v.string(),
    checked: v.any(),
    updatedAt: v.string(),
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_userId", ["userId"]),

  flowSessions: defineTable({
    userId: v.string(),
    date: v.string(),
    isActive: v.boolean(),
    currentSegmentStart: v.string(),
    dayEndsAt: v.optional(v.string()),
    activities: v.array(
      v.object({
        name: v.string(),
        category: v.string(),
        durationMs: v.number(),
        startedAt: v.string(),
        loggedAt: v.string(),
        compositionMode: v.optional(flowActivityCompositionValidator),
        components: v.optional(v.array(flowActivityComponentValidator)),
      })
    ),
    switchedToChecklist: v.optional(v.boolean()),
    activatedAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_userId", ["userId"]),

  sleepNights: defineTable({
    userId: v.string(),
    date: v.string(),
    totalSleepMinutes: v.number(),
    sleepStartAt: v.string(),
    sleepEndAt: v.string(),
    sampleCount: v.number(),
    source: v.string(),
    lastIngestedAt: v.string(),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_userId", ["userId"]),

  sleepSyncSources: defineTable({
    userId: v.string(),
    source: v.string(),
    tokenId: v.string(),
    tokenHash: v.string(),
    tokenPreview: v.string(),
    isActive: v.boolean(),
    lastAttemptAt: v.optional(v.string()),
    lastSuccessAt: v.optional(v.string()),
    lastError: v.optional(v.string()),
    lastWindowDays: v.optional(v.number()),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_userId", ["userId"])
    .index("by_tokenId", ["tokenId"]),
});
