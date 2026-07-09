import crypto from "crypto";
import { type Request, type Response, type NextFunction } from "express";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "ca_platform_salt").digest("hex");
}

export function generateToken(userId: number): string {
  const payload = `${userId}:${Date.now()}:${crypto.randomBytes(16).toString("hex")}`;
  return Buffer.from(payload).toString("base64");
}

export function getUserIdFromToken(token: string): number | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    const userId = parseInt(parts[0], 10);
    return isNaN(userId) ? null : userId;
  } catch {
    return null;
  }
}

// In-memory mock user and org
const MOCK_USER = {
  id: 1,
  name: "Demo User",
  email: "demo@techcorp.in",
  passwordHash: crypto.createHash("sha256").update("demo123" + "ca_platform_salt").digest("hex"),
  role: "owner",
  organizationId: 1,
  createdAt: new Date(),
};

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  const userId = getUserIdFromToken(token);
  if (!userId) {
    res.status(401).json({ error: "Invalid token" });
    return;
  }
  // Always resolve to mock user
  (req as any).user = MOCK_USER;
  (req as any).orgId = MOCK_USER.organizationId;
  next();
}
