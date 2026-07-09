import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default router;
