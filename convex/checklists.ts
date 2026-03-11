import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const getForDate = query({
  args: { date: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("checklists")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", identity.subject).eq("date", args.date)
      )
      .first();
  },
});

export const save = mutation({
  args: {
    date: v.string(),
    dayType: v.string(),
    checked: v.any(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;
    const existing = await ctx.db
      .query("checklists")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", userId).eq("date", args.date)
      )
      .first();

    const data = {
      userId,
      date: args.date,
      dayType: args.dayType,
      checked: args.checked,
      updatedAt: new Date().toISOString(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, data);
    } else {
      await ctx.db.insert("checklists", data);
    }
  },
});

export const getHistory = query({
  args: { days: v.number() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return {};
    const allEntries = await ctx.db
      .query("checklists")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();

    const sorted = allEntries
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, args.days);

    const result: Record<string, { dayType: string; checked: Record<string, boolean> }> = {};
    for (const entry of sorted) {
      result[entry.date] = {
        dayType: entry.dayType,
        checked: entry.checked as Record<string, boolean>,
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
      .query("checklists")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();

    return allEntries
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(({ date, dayType, checked, updatedAt }) => ({
        date,
        dayType,
        checked,
        updatedAt,
      }));
  },
});
