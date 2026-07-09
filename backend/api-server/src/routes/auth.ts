import { Router } from "express";
import crypto from "crypto";
import { hashPassword, generateToken, requireAuth } from "../lib/auth";

const router = Router();

function mockHash(password: string): string {
  return crypto.createHash("sha256").update(password + "ca_platform_salt").digest("hex");
}

const MOCK_USER = {
  id: 1,
  name: "Demo User",
  email: "demo@techcorp.in",
  passwordHash: mockHash("demo123"),
  role: "owner",
  organizationId: 1,
  createdAt: new Date().toISOString(),
};

router.post("/auth/register", async (req, res) => {
  const { name, email, password, organizationName, businessType } = req.body;
  if (!name || !email || !password || !organizationName) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const token = generateToken(1);
  res.status(201).json({
    token,
    user: { id: 1, name, email, role: "owner", organizationId: 1, createdAt: new Date().toISOString() },
  });
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Missing email or password" });
    return;
  }
  if (email !== MOCK_USER.email || mockHash(password) !== MOCK_USER.passwordHash) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = generateToken(MOCK_USER.id);
  res.json({
    token,
    user: { id: MOCK_USER.id, name: MOCK_USER.name, email: MOCK_USER.email, role: MOCK_USER.role, organizationId: MOCK_USER.organizationId, createdAt: MOCK_USER.createdAt },
  });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  const user = (req as any).user;
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId, createdAt: user.createdAt.toISOString() });
});

export default router;
