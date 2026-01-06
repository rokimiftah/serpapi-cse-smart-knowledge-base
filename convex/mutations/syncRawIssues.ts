import { v } from "convex/values";

import { internalMutation, mutation } from "../_generated/server";

export const saveRawIssue = mutation({
  args: {
    syncId: v.string(),
    githubId: v.number(),
    number: v.number(),
    title: v.string(),
    body: v.string(),
    url: v.string(),
    commentsCount: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("syncRawIssues", {
      syncId: args.syncId,
      githubId: args.githubId,
      number: args.number,
      title: args.title,
      body: args.body,
      url: args.url,
      commentsCount: args.commentsCount,
      commentsFetched: false,
      comments: [],
    });
  },
});

export const saveRawIssueIfNew = mutation({
  args: {
    syncId: v.string(),
    githubId: v.number(),
    number: v.number(),
    title: v.string(),
    body: v.string(),
    url: v.string(),
    commentsCount: v.number(),
  },
  handler: async (ctx, args): Promise<boolean> => {
    const existing = await ctx.db
      .query("issues")
      .withIndex("by_github_id", (q) => q.eq("githubIssueId", args.githubId))
      .first();

    if (existing) {
      return false;
    }

    await ctx.db.insert("syncRawIssues", {
      syncId: args.syncId,
      githubId: args.githubId,
      number: args.number,
      title: args.title,
      body: args.body,
      url: args.url,
      commentsCount: args.commentsCount,
      commentsFetched: false,
      comments: [],
    });

    return true;
  },
});

export const updateRawIssueComments = mutation({
  args: {
    syncId: v.string(),
    githubId: v.number(),
    comments: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const issue = await ctx.db
      .query("syncRawIssues")
      .withIndex("by_sync_id", (q) => q.eq("syncId", args.syncId))
      .filter((q) => q.eq(q.field("githubId"), args.githubId))
      .first();

    if (issue) {
      await ctx.db.patch(issue._id, {
        comments: args.comments,
        commentsFetched: true,
      });
    }
  },
});

export const clearRawIssues = mutation({
  args: {
    syncId: v.string(),
  },
  handler: async (ctx, args) => {
    const issues = await ctx.db
      .query("syncRawIssues")
      .withIndex("by_sync_id", (q) => q.eq("syncId", args.syncId))
      .collect();

    for (const issue of issues) {
      await ctx.db.delete(issue._id);
    }
  },
});

export const deleteRawIssue = internalMutation({
  args: {
    syncId: v.string(),
    githubId: v.number(),
  },
  handler: async (ctx, args) => {
    const issue = await ctx.db
      .query("syncRawIssues")
      .withIndex("by_sync_id", (q) => q.eq("syncId", args.syncId))
      .filter((q) => q.eq(q.field("githubId"), args.githubId))
      .first();

    if (issue) {
      await ctx.db.delete(issue._id);
    }
  },
});
