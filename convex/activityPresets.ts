import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    return await ctx.db
      .query("activityPresets")
      .withIndex("by_userId", (q) => q.eq("userId", identity.subject))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    icon: v.string(),
    category: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.db.insert("activityPresets", {
      userId: identity.subject,
      name: args.name,
      icon: args.icon,
      category: args.category,
    });
  },
});

export const remove = mutation({
  args: { id: v.id("activityPresets") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const preset = await ctx.db.get(args.id);
    if (!preset || preset.userId !== identity.subject) {
      throw new Error("Not found");
    }
    await ctx.db.delete(args.id);
  },
});
