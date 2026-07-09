import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

const MOCK_ORG = {
  id: 1, name: "TechCorp Pvt Ltd", businessType: "msme",
  gstin: "29ABCDE1234F1Z5", pan: "ABCDE1234F",
  address: "123 MG Road", city: "Bangalore", state: "Karnataka",
  financialYearStart: "04-01", industry: "Technology",
  createdAt: new Date().toISOString(),
};

router.get("/organizations/current", requireAuth, async (req, res) => {
  res.json(MOCK_ORG);
});

router.patch("/organizations/current", requireAuth, async (req, res) => {
  const { name, gstin, pan, address, city, state, industry } = req.body;
  if (name) MOCK_ORG.name = name;
  if (gstin !== undefined) MOCK_ORG.gstin = gstin;
  if (pan !== undefined) MOCK_ORG.pan = pan;
  if (address !== undefined) MOCK_ORG.address = address;
  if (city !== undefined) MOCK_ORG.city = city;
  if (state !== undefined) MOCK_ORG.state = state;
  if (industry !== undefined) MOCK_ORG.industry = industry;
  res.json(MOCK_ORG);
});

export default router;
