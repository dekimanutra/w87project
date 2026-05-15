import { Router, type IRouter } from "express";
import { db, postsTable, usersTable, likesTable, repostsTable } from "@workspace/db";
import { eq, desc, lt, and, sql, inArray } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/feed", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const cursor = req.query.cursor as string | undefined;
  const userId = req.userId!;

  const conditions = cursor ? [lt(postsTable.createdAt, new Date(cursor))] : [];
  const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;

  const posts = await db
    .select()
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(whereCondition)
    .orderBy(desc(postsTable.createdAt))
    .limit(limit + 1);

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;

  const postIds = sliced.map((p) => p.posts.id);
  let likedSet = new Set<string>();
  let repostedSet = new Set<string>();
  let repostCounts: Record<string, number> = {};
  if (postIds.length > 0) {
    const [likes, reposts, repostCountsRaw] = await Promise.all([
      db.select().from(likesTable).where(eq(likesTable.userId, userId)),
      db.select().from(repostsTable).where(eq(repostsTable.userId, userId)),
      db
        .select({ postId: repostsTable.postId, count: sql<number>`COUNT(*)::int` })
        .from(repostsTable)
        .where(inArray(repostsTable.postId, postIds))
        .groupBy(repostsTable.postId),
    ]);
    likedSet = new Set(likes.filter((l) => postIds.includes(l.postId)).map((l) => l.postId));
    repostedSet = new Set(reposts.filter((r) => postIds.includes(r.postId)).map((r) => r.postId));
    repostCountsRaw.forEach((rc) => { repostCounts[rc.postId] = rc.count; });
  }

  const mappedPosts = sliced
    .filter((p) => p.users !== null)
    .map((p) => {
      const u = p.users!;
      return {
        id: p.posts.id,
        content: p.posts.content,
        imageUrl: p.posts.imageUrl,
        parentId: p.posts.parentId,
        likeCount: p.posts.likeCount,
        replyCount: p.posts.replyCount,
        isLiked: likedSet.has(p.posts.id),
        isReposted: repostedSet.has(p.posts.id),
        repostCount: repostCounts[p.posts.id] ?? 0,
        createdAt: p.posts.createdAt.toISOString(),
        author: {
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          avatarUrl: u.avatarUrl,
          bio: u.bio,
          createdAt: u.createdAt.toISOString(),
        },
      };
    });

  const nextCursor =
    hasMore && sliced.length > 0
      ? sliced[sliced.length - 1].posts.createdAt.toISOString()
      : null;

  res.json({ posts: mappedPosts, nextCursor });
});

export default router;
