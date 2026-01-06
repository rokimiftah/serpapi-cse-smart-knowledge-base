import { mutation } from "../_generated/server";

const BATCH_SIZE = 100;

// Mutation to clear issues in batches (for fresh re-sync)
export const clearAllIssues = mutation({
  args: {},
  handler: async (ctx) => {
    let totalDeleted = 0;
    let hasMore = true;

    while (hasMore) {
      const batch = await ctx.db.query("issues").take(BATCH_SIZE);

      if (batch.length === 0) {
        hasMore = false;
        break;
      }

      for (const issue of batch) {
        await ctx.db.delete(issue._id);
      }
      totalDeleted += batch.length;

      if (batch.length < BATCH_SIZE) {
        hasMore = false;
      }
    }

    console.log(`Clearing ${totalDeleted} issues from database...`);

    // Reset stats
    const stats = await ctx.db.query("issueStats").first();
    if (stats) {
      await ctx.db.patch(stats._id, {
        total: 0,
        byCategory: { Bug: 0, FeatureRequest: 0, Question: 0, Other: 0 },
        byConfidence: { High: 0, Medium: 0, Low: 0 },
        lastSync: undefined,
      });
    }

    console.log(`Successfully cleared ${totalDeleted} issues.`);

    return {
      deleted: totalDeleted,
      message: `Cleared ${totalDeleted} issues. Ready for fresh sync.`,
    };
  },
});
