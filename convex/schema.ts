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
});
