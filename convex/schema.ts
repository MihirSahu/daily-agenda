import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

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
      })
    ),
    switchedToChecklist: v.optional(v.boolean()),
    activatedAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_userId", ["userId"]),

  activityPresets: defineTable({
    userId: v.string(),
    name: v.string(),
    icon: v.string(),
    category: v.string(),
  }).index("by_userId", ["userId"]),
});
