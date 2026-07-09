import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

const INTEGRATIONS: any[] = [
  { id: 1, name: "HDFC Bank Current Account", type: "bank_feed", status: "active", lastSyncAt: "2 hours ago", syncCount: 248, config: null, createdAt: new Date().toISOString() },
  { id: 2, name: "GST Portal (GSTIN: 29ABCDE1234F1Z5)", type: "gst_portal", status: "active", lastSyncAt: "6 hours ago", syncCount: 12, config: null, createdAt: new Date().toISOString() },
  { id: 3, name: "Tally Prime", type: "tally", status: "inactive", lastSyncAt: "3 days ago", syncCount: 1420, config: null, createdAt: new Date().toISOString() },
  { id: 4, name: "QuickBooks Online", type: "quickbooks", status: "inactive", lastSyncAt: null, syncCount: 0, config: null, createdAt: new Date().toISOString() },
  { id: 5, name: "Razorpay Payment Gateway", type: "payment_gateway", status: "error", lastSyncAt: "1 day ago", syncCount: 89, config: null, createdAt: new Date().toISOString() },
  { id: 6, name: "Zoho Books", type: "zohobooks", status: "inactive", lastSyncAt: null, syncCount: 0, config: null, createdAt: new Date().toISOString() },
];
let nextIntegrationId = 7;

const IMPORT_JOBS: any[] = [
  { id: 1, fileName: "bank_statement_apr2025.csv", recordCount: 48, importedCount: 46, failedCount: 2, status: "completed", createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 2, fileName: "gst_invoices_q4.xlsx", recordCount: 124, importedCount: 124, failedCount: 0, status: "completed", createdAt: new Date(Date.now() - 172800000).toISOString() },
  { id: 3, fileName: "tally_export_may2025.csv", recordCount: 312, importedCount: 298, failedCount: 14, status: "completed", createdAt: new Date(Date.now() - 604800000).toISOString() },
];
let nextJobId = 4;

const TRANSACTIONS: any[] = [
  { id: 1, date: "2025-05-01", description: "HDFC Bank receipt — Infosys Ltd", amount: 1200000, type: "credit", category: "revenue", partyName: "Infosys Ltd", reconciled: true, createdAt: new Date().toISOString() },
  { id: 2, date: "2025-05-05", description: "Salary payment via NEFT", amount: -680000, type: "debit", category: "payroll", partyName: "Employees", reconciled: true, createdAt: new Date().toISOString() },
  { id: 3, date: "2025-05-10", description: "Office rent — May 2025", amount: -85000, type: "debit", category: "expense", partyName: "Agarwal Properties", reconciled: false, createdAt: new Date().toISOString() },
  { id: 4, date: "2025-05-15", description: "GST payment challan", amount: -128000, type: "debit", category: "gst", partyName: "Government", reconciled: true, createdAt: new Date().toISOString() },
  { id: 5, date: "2025-05-20", description: "Wipro payment received", amount: 850000, type: "credit", category: "revenue", partyName: "Wipro Technologies", reconciled: false, createdAt: new Date().toISOString() },
];
let nextTxnId = 6;

router.get("/integrations/sources", requireAuth, async (_req, res) => {
  res.json(INTEGRATIONS);
});

router.post("/integrations/sources", requireAuth, async (req, res) => {
  const { name, type } = req.body;
  const source = { id: nextIntegrationId++, name, type, status: "inactive", lastSyncAt: null, syncCount: 0, config: null, createdAt: new Date().toISOString() };
  INTEGRATIONS.push(source);
  res.status(201).json(source);
});

router.post("/integrations/sources/:id/sync", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = INTEGRATIONS.findIndex(x => x.id === id);
  if (idx !== -1) {
    INTEGRATIONS[idx].status = "syncing";
    INTEGRATIONS[idx].lastSyncAt = "just now";
    setTimeout(() => { if (INTEGRATIONS[idx]) INTEGRATIONS[idx].status = "active"; }, 3000);
  }
  res.json({ message: "Sync initiated", status: "syncing" });
});

router.get("/integrations/imports", requireAuth, async (_req, res) => {
  res.json([...IMPORT_JOBS].reverse());
});

router.post("/integrations/import/csv", requireAuth, async (req, res) => {
  const { fileName, data } = req.body;
  if (!fileName || !data || !Array.isArray(data)) { res.status(400).json({ error: "fileName and data array required" }); return; }
  let importedCount = 0;
  let failedCount = 0;
  const errors: string[] = [];
  for (const row of data) {
    if (!row.date || !row.description || !row.amount) { failedCount++; errors.push(`Row missing required fields: ${JSON.stringify(row)}`); continue; }
    const amount = parseFloat(row.amount);
    if (isNaN(amount)) { failedCount++; continue; }
    TRANSACTIONS.push({ id: nextTxnId++, date: row.date, description: row.description, amount, type: amount >= 0 ? "credit" : "debit", category: row.category || "other", partyName: row.party_name || row.partyName || null, reconciled: false, createdAt: new Date().toISOString() });
    importedCount++;
  }
  const job = { id: nextJobId++, fileName, recordCount: data.length, importedCount, failedCount, status: "completed", createdAt: new Date().toISOString() };
  IMPORT_JOBS.push(job);
  res.status(201).json({ ...job, errors: errors.slice(0, 10) });
});

router.get("/integrations/transactions", requireAuth, async (_req, res) => {
  res.json([...TRANSACTIONS].reverse().slice(0, 100));
});

export default router;
