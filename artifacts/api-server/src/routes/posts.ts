import { Router, type IRouter } from "express";
import { db, postsTable, usersTable, likesTable, repostsTable, notificationsTable } from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { CreatePostBody, ReplyToPostBody } from "@workspace/api-zod";

const router: IRouter = Router();

function buildPostResponse(
  post: typeof postsTable.$inferSelect,
  author: typeof usersTable.$inferSelect,
  isLiked: boolean,
  isReposted: boolean = false,
  repostCount: number = 0,
) {
  return {
    id: post.id,
    content: post.content,
    imageUrl: post.imageUrl,
    parentId: post.parentId,
    likeCount: post.likeCount,
    replyCount: post.replyCount,
    isLiked,
    isReposted,
    repostCount,
    createdAt: post.createdAt.toISOString(),
    author: {
      id: author.id,
      username: author.username,
      displayName: author.displayName,
      avatarUrl: author.avatarUrl,
      bio: author.bio,
      createdAt: author.createdAt.toISOString(),
    },
  };
}

router.post("/posts", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.userId!;
  const [post] = await db
    .insert(postsTable)
    .values({ ...parsed.data, authorId: userId })
    .returning();

  await db
    .update(usersTable)
    .set({ postCount: sql`${usersTable.postCount} + 1` })
    .where(eq(usersTable.id, userId));

  const author = req.userRecord!;
  res.status(201).json(buildPostResponse(post, author, false));
});

router.get("/posts/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [row] = await db
    .select()
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postsTable.id, id));

  if (!row?.users) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [like] = await db
    .select()
    .from(likesTable)
    .where(and(eq(likesTable.userId, userId), eq(likesTable.postId, id)));

  res.json(buildPostResponse(row.posts, row.users, !!like));
});

router.delete("/posts/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  if (post.authorId !== userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db.delete(postsTable).where(eq(postsTable.id, id));
  await db
    .update(usersTable)
    .set({ postCount: sql`GREATEST(${usersTable.postCount} - 1, 0)` })
    .where(eq(usersTable.id, userId));

  res.sendStatus(204);
});

router.post("/posts/:id/like", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(likesTable)
    .where(and(eq(likesTable.userId, userId), eq(likesTable.postId, id)));

  if (existing) {
    await db
      .delete(likesTable)
      .where(and(eq(likesTable.userId, userId), eq(likesTable.postId, id)));
    await db
      .update(postsTable)
      .set({ likeCount: sql`GREATEST(${postsTable.likeCount} - 1, 0)` })
      .where(eq(postsTable.id, id));
    const [updated] = await db.select().from(postsTable).where(eq(postsTable.id, id));
    res.json({ liked: false, likeCount: updated?.likeCount ?? 0 });
  } else {
    await db.insert(likesTable).values({ userId, postId: id });
    await db
      .update(postsTable)
      .set({ likeCount: sql`${postsTable.likeCount} + 1` })
      .where(eq(postsTable.id, id));
    const [updated] = await db.select().from(postsTable).where(eq(postsTable.id, id));

    if (post.authorId !== userId) {
      await db.insert(notificationsTable).values({
        userId: post.authorId,
        actorId: userId,
        type: "like",
        postId: id,
        postContent: post.content.slice(0, 100),
      });
    }

    res.json({ liked: true, likeCount: updated?.likeCount ?? 0 });
  }
});

router.get("/posts/:id/replies", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const replies = await db
    .select()
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postsTable.parentId, id))
    .orderBy(desc(postsTable.createdAt));

  const replyIds = replies.map((r) => r.posts.id);
  let likedSet = new Set<string>();
  if (replyIds.length > 0) {
    const likes = await db
      .select()
      .from(likesTable)
      .where(eq(likesTable.userId, userId));
    likedSet = new Set(likes.filter((l) => replyIds.includes(l.postId)).map((l) => l.postId));
  }

  res.json(
    replies
      .filter((r) => r.users !== null)
      .map((r) => buildPostResponse(r.posts, r.users!, likedSet.has(r.posts.id))),
  );
});

router.post("/posts/:id/replies", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [parent] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!parent) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const parsed = ReplyToPostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reply] = await db
    .insert(postsTable)
    .values({ ...parsed.data, authorId: userId, parentId: id })
    .returning();

  await db
    .update(postsTable)
    .set({ replyCount: sql`${postsTable.replyCount} + 1` })
    .where(eq(postsTable.id, id));

  await db
    .update(usersTable)
    .set({ postCount: sql`${usersTable.postCount} + 1` })
    .where(eq(usersTable.id, userId));

  if (parent.authorId !== userId) {
    await db.insert(notificationsTable).values({
      userId: parent.authorId,
      actorId: userId,
      type: "reply",
      postId: id,
      postContent: parent.content.slice(0, 100),
    });
  }

  const author = req.userRecord!;
  res.status(201).json(buildPostResponse(reply, author, false));
});

router.post("/posts/:id/repost", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, id));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(repostsTable)
    .where(and(eq(repostsTable.userId, userId), eq(repostsTable.postId, id)));

  if (existing) {
    await db
      .delete(repostsTable)
      .where(and(eq(repostsTable.userId, userId), eq(repostsTable.postId, id)));
    await db
      .update(postsTable)
      .set({ repostCount: sql`GREATEST(${postsTable.repostCount} - 1, 0)` })
      .where(eq(postsTable.id, id));
    const [updated] = await db.select().from(postsTable).where(eq(postsTable.id, id));
    res.json({ reposted: false, repostCount: updated?.repostCount ?? 0 });
  } else {
    await db.insert(repostsTable).values({ userId, postId: id });
    await db
      .update(postsTable)
      .set({ repostCount: sql`${postsTable.repostCount} + 1` })
      .where(eq(postsTable.id, id));
    const [updated] = await db.select().from(postsTable).where(eq(postsTable.id, id));

    if (post.authorId !== userId) {
      await db.insert(notificationsTable).values({
        userId: post.authorId,
        actorId: userId,
        type: "repost",
        postId: id,
        postContent: post.content.slice(0, 100),
      });
    }

    res.json({ reposted: true, repostCount: updated?.repostCount ?? 0 });
  }
});

export default router;
