import { Router, type IRouter } from "express";
import {
  db,
  conversationsTable,
  conversationParticipantsTable,
  messagesTable,
  usersTable,
} from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { CreateConversationBody, SendMessageBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/conversations", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const userId = req.userId!;

  const myConvos = await db
    .select()
    .from(conversationParticipantsTable)
    .where(eq(conversationParticipantsTable.userId, userId));

  const convosWithData = await Promise.all(
    myConvos.map(async (cp) => {
      const [convo] = await db
        .select()
        .from(conversationsTable)
        .where(eq(conversationsTable.id, cp.conversationId));
      if (!convo) return null;

      const participants = await db
        .select()
        .from(conversationParticipantsTable)
        .leftJoin(usersTable, eq(conversationParticipantsTable.userId, usersTable.id))
        .where(eq(conversationParticipantsTable.conversationId, convo.id));

      const [lastMsg] = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.conversationId, convo.id))
        .orderBy(desc(messagesTable.createdAt))
        .limit(1);

      return {
        id: convo.id,
        updatedAt: convo.updatedAt.toISOString(),
        unreadCount: cp.unreadCount,
        lastMessage: lastMsg
          ? { content: lastMsg.content, createdAt: lastMsg.createdAt.toISOString() }
          : null,
        participants: participants
          .filter((p) => p.users !== null)
          .map((p) => {
            const u = p.users!;
            return {
              id: u.id,
              username: u.username,
              displayName: u.displayName,
              avatarUrl: u.avatarUrl,
              bio: u.bio,
              createdAt: u.createdAt.toISOString(),
            };
          }),
      };
    }),
  );

  res.json(convosWithData.filter(Boolean));
});

router.post("/conversations", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.userId!;
  const { participantUsername } = parsed.data;

  const [otherUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, participantUsername));

  if (!otherUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (otherUser.id === userId) {
    res.status(400).json({ error: "Cannot message yourself" });
    return;
  }

  const [convo] = await db.insert(conversationsTable).values({}).returning();

  await db.insert(conversationParticipantsTable).values([
    { conversationId: convo.id, userId },
    { conversationId: convo.id, userId: otherUser.id },
  ]);

  const currentUser = req.userRecord!;

  res.status(201).json({
    id: convo.id,
    updatedAt: convo.updatedAt.toISOString(),
    unreadCount: 0,
    lastMessage: null,
    participants: [
      {
        id: currentUser.id,
        username: currentUser.username,
        displayName: currentUser.displayName,
        avatarUrl: currentUser.avatarUrl,
        bio: currentUser.bio,
        createdAt: currentUser.createdAt.toISOString(),
      },
      {
        id: otherUser.id,
        username: otherUser.username,
        displayName: otherUser.displayName,
        avatarUrl: otherUser.avatarUrl,
        bio: otherUser.bio,
        createdAt: otherUser.createdAt.toISOString(),
      },
    ],
  });
});

router.get("/conversations/:id/messages", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [cp] = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        eq(conversationParticipantsTable.userId, userId),
      ),
    );

  if (!cp) {
    res.status(403).json({ error: "Not a participant" });
    return;
  }

  await db
    .update(conversationParticipantsTable)
    .set({ unreadCount: 0 })
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        eq(conversationParticipantsTable.userId, userId),
      ),
    );

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, id))
    .orderBy(desc(messagesTable.createdAt))
    .limit(50);

  res.json(
    messages.map((m) => ({
      id: m.id,
      content: m.content,
      senderId: m.senderId,
      conversationId: m.conversationId,
      createdAt: m.createdAt.toISOString(),
    })),
  );
});

router.post("/conversations/:id/messages", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const userId = req.userId!;

  const [cp] = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        eq(conversationParticipantsTable.userId, userId),
      ),
    );

  if (!cp) {
    res.status(403).json({ error: "Not a participant" });
    return;
  }

  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [msg] = await db
    .insert(messagesTable)
    .values({ conversationId: id, senderId: userId, content: parsed.data.content })
    .returning();

  const allParticipants = await db
    .select()
    .from(conversationParticipantsTable)
    .where(eq(conversationParticipantsTable.conversationId, id));

  for (const p of allParticipants) {
    if (p.userId !== userId) {
      await db
        .update(conversationParticipantsTable)
        .set({ unreadCount: p.unreadCount + 1 })
        .where(
          and(
            eq(conversationParticipantsTable.conversationId, id),
            eq(conversationParticipantsTable.userId, p.userId),
          ),
        );
    }
  }

  res.status(201).json({
    id: msg.id,
    content: msg.content,
    senderId: msg.senderId,
    conversationId: msg.conversationId,
    createdAt: msg.createdAt.toISOString(),
  });
});

export default router;
