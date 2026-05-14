import { type Request, type Response, type NextFunction } from "express";
import { verifySupabaseToken } from "../lib/supabase";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userRecord?: typeof usersTable.$inferSelect;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = authHeader.slice(7);
  const supabaseUser = await verifySupabaseToken(token);
  if (!supabaseUser) {
    res.status(401).json({ error: "Invalid token" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, supabaseUser.id));

  if (!user) {
    res.status(404).json({ error: "User profile not found. Please complete registration." });
    return;
  }

  req.userId = supabaseUser.id;
  req.userRecord = user;
  next();
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const supabaseUser = await verifySupabaseToken(token);
    if (supabaseUser) {
      req.userId = supabaseUser.id;
    }
  }
  next();
}
