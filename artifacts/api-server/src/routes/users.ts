import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, likesTable, repostsTable, followsTable, notificationsTable } from "@workspace/db";
import { eq, desc, and, sql, inArray } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { UpdateProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function fetchPinnedPost(pinnedPostId: string | null, viewerId: string) {
  if (!pinnedPostId) return null;
  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, pinnedPostId));
  if (!post) return null;
  const [author] = await db.select().from(usersTable).where(eq(usersTable.id, post.authorId));
  if (!author) return null;
  const [like] = await db.select().from(likesTable).where(and(eq(likesTable.postId, post.id), eq(likesTable.userId, viewerId)));
  return {
    id: post.id,
    content: post.content,
    imageUrl: post.imageUrl,
    parentId: post.parentId,
    likeCount: post.likeCount,
    replyCount: post.replyCount,
    isLiked: !!like,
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

router.get("/users/me/profile", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const user = req.userRecord!;
  const pinnedPost = await fetchPinnedPost(user.pinnedPostId ?? null, user.id);
  res.json({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
    bio: user.bio,
    links: user.links ?? [],
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    postCount: user.postCount,
    isFollowing: false,
    pinnedPost,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/users/me/profile", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.userId!;

  // Validate pinnedPostId belongs to this user if provided
  if (parsed.data.pinnedPostId) {
    const [post] = await db.select({ id: postsTable.id, authorId: postsTable.authorId })
      .from(postsTable).where(eq(postsTable.id, parsed.data.pinnedPostId));
    if (!post || post.authorId !== userId) {
      res.status(400).json({ error: "Can only pin your own posts" });
      return;
    }
  }

  const [updated] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, userId))
    .returning();

  const pinnedPost = await fetchPinnedPost(updated.pinnedPostId ?? null, userId);

  res.json({
    id: updated.id,
    username: updated.username,
    displayName: updated.displayName,
    avatarUrl: updated.avatarUrl,
    bannerUrl: updated.bannerUrl,
    bio: updated.bio,
    followerCount: updated.followerCount,
    followingCount: updated.followingCount,
    postCount: updated.postCount,
    isFollowing: false,
    pinnedPost,
    createdAt: updated.createdAt.toISOString(),
  });
});

router.post("/users/register", async (req: AuthenticatedRequest, res): Promise<void> => {
  const { id, username, displayName, avatarUrl } = req.body as {
    id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
  };

  if (!id || !username || !displayName) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    res.status(400).json({ error: "Username must be 3–20 characters: letters, numbers, or underscores only." });
    return;
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (existing) {
    res.json({ user: existing });
    return;
  }

  const [takenByOther] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.username, username.toLowerCase()));
  if (takenByOther) {
    res.status(409).json({ error: `Username "@${username}" is already taken. Please choose another.` });
    return;
  }

  try {
    const [user] = await db
      .insert(usersTable)
      .values({ id, username: username.toLowerCase(), displayName, avatarUrl })
      .returning();
    res.status(201).json({ user });
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: `Username "@${username}" is already taken. Please choose another.` });
    } else {
      throw err;
    }
  }
});

router.get("/users/:username", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const currentUserId = req.userId!;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [follow] = await db
    .select()
    .from(followsTable)
    .where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, user.id)));

  const pinnedPost = await fetchPinnedPost(user.pinnedPostId ?? null, currentUserId);

  res.json({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
    bio: user.bio,
    links: user.links ?? [],
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    postCount: user.postCount,
    isFollowing: !!follow,
    pinnedPost,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/users/:username/posts", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const userId = req.userId!;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const posts = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.authorId, user.id))
    .orderBy(desc(postsTable.createdAt))
    .limit(20);

  const postIds = posts.map((p) => p.id);
  let likedSet = new Set<string>();
  if (postIds.length > 0) {
    const likes = await db.select().from(likesTable).where(eq(likesTable.userId, userId));
    likedSet = new Set(likes.filter((l) => postIds.includes(l.postId)).map((l) => l.postId));
  }

  res.json({
    posts: posts.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.imageUrl,
      parentId: p.parentId,
      likeCount: p.likeCount,
      replyCount: p.replyCount,
      isLiked: likedSet.has(p.id),
      createdAt: p.createdAt.toISOString(),
      author: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        createdAt: user.createdAt.toISOString(),
      },
    })),
    nextCursor: null,
  });
});

router.get("/users/:username/reposts", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const userId = req.userId!;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const reposts = await db
    .select()
    .from(repostsTable)
    .where(eq(repostsTable.userId, user.id))
    .orderBy(desc(repostsTable.createdAt))
    .limit(20);

  const postIds = reposts.map((r) => r.postId);
  let postsMap: Record<string, typeof postsTable.$inferSelect> = {};
  let authorsMap: Record<string, typeof usersTable.$inferSelect> = {};
  let likedSet = new Set<string>();
  if (postIds.length > 0) {
    const posts = await db
      .select()
      .from(postsTable)
      .where(inArray(postsTable.id, postIds));
    posts.forEach((p) => { postsMap[p.id] = p; });

    const authorIds = [...new Set(posts.map((p) => p.authorId))];
    const authors = await db
      .select()
      .from(usersTable)
      .where(inArray(usersTable.id, authorIds));
    authors.forEach((a) => { authorsMap[a.id] = a; });

    const likes = await db.select().from(likesTable).where(eq(likesTable.userId, userId));
    likedSet = new Set(likes.filter((l) => postIds.includes(l.postId)).map((l) => l.postId));
  }

  const orderedPosts = reposts
    .map((r) => {
      const p = postsMap[r.postId];
      const a = p ? authorsMap[p.authorId] : undefined;
      if (!p || !a) return null;
      return {
        id: p.id,
        content: p.content,
        imageUrl: p.imageUrl,
        parentId: p.parentId,
        likeCount: p.likeCount,
        replyCount: p.replyCount,
        isLiked: likedSet.has(p.id),
        isReposted: true,
        repostCount: p.repostCount,
        createdAt: p.createdAt.toISOString(),
        author: {
          id: a.id,
          username: a.username,
          displayName: a.displayName,
          avatarUrl: a.avatarUrl,
          bio: a.bio,
          createdAt: a.createdAt.toISOString(),
        },
      };
    })
    .filter(Boolean);

  res.json(orderedPosts);
});

router.post("/users/:username/follow", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const username = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
  const currentUserId = req.userId!;

  const [target] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (target.id === currentUserId) {
    res.status(400).json({ error: "Cannot follow yourself" });
    return;
  }

  const [existing] = await db
    .select()
    .from(followsTable)
    .where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, target.id)));

  if (existing) {
    await db
      .delete(followsTable)
      .where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, target.id)));
    await db
      .update(usersTable)
      .set({ followerCount: sql`GREATEST(${usersTable.followerCount} - 1, 0)` })
      .where(eq(usersTable.id, target.id));
    await db
      .update(usersTable)
      .set({ followingCount: sql`GREATEST(${usersTable.followingCount} - 1, 0)` })
      .where(eq(usersTable.id, currentUserId));

    const [updated] = await db.select().from(usersTable).where(eq(usersTable.id, target.id));
    res.json({ following: false, followerCount: updated?.followerCount ?? 0 });
  } else {
    await db.insert(followsTable).values({ followerId: currentUserId, followingId: target.id });
    await db
      .update(usersTable)
      .set({ followerCount: sql`${usersTable.followerCount} + 1` })
      .where(eq(usersTable.id, target.id));
    await db
      .update(usersTable)
      .set({ followingCount: sql`${usersTable.followingCount} + 1` })
      .where(eq(usersTable.id, currentUserId));

    await db.insert(notificationsTable).values({
      userId: target.id,
      actorId: currentUserId,
      type: "follow",
    });

    const [updated] = await db.select().from(usersTable).where(eq(usersTable.id, target.id));
    res.json({ following: true, followerCount: updated?.followerCount ?? 0 });
  }
});

export default router;
