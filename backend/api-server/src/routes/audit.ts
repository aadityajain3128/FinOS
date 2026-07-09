import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

const AUDIT_REPORTS: any[] = [
  { id: 1, title: "Annual Statutory Audit FY 2024-25", period: "FY 2024-25", riskScore: 62, riskLevel: "medium", status: "completed", findings: 8, recommendations: 12, summary: "Overall financial health is satisfactory with some areas requiring attention.", createdAt: new Date().toISOString() },
  { id: 2, title: "GST Compliance Audit Q4", period: "Q4 FY 2024-25", riskScore: 34, riskLevel: "low", status: "completed", findings: 3, recommendations: 5, summary: "GST compliance is largely in order with minor reconciliation discrepancies.", createdAt: new Date().toISOString() },
  { id: 3, title: "Internal Controls Review", period: "H2 FY 2024-25", riskScore: 78, riskLevel: "high", status: "in_progress", findings: 14, recommendations: 18, summary: null, createdAt: new Date().toISOString() },
];
let nextReportId = 4;

const ANOMALIES: any[] = [
  { id: 1, type: "duplicate_transaction", description: "Duplicate payment of ₹45,000 to Sharma Suppliers", severity: "high", amount: 45000, status: "open", detectedAt: new Date().toISOString(), aiExplanation: "Two identical transactions detected within 24 hours." },
  { id: 2, type: "unusual_amount", description: "Marketing expense ₹2.8L — 340% above daily average", severity: "medium", amount: 280000, status: "investigating", detectedAt: new Date().toISOString(), aiExplanation: "Single-day marketing spend 3.4x average." },
  { id: 3, type: "missing_documentation", description: "12 invoices above ₹50,000 without purchase orders", severity: "medium", amount: null, status: "open", detectedAt: new Date().toISOString(), aiExplanation: "Control deficiency per ICAI SA 315." },
  { id: 4, type: "timing_anomaly", description: "3 payments processed after business hours totaling ₹1.2L", severity: "high", amount: 120000, status: "open", detectedAt: new Date().toISOString(), aiExplanation: "Transactions between 11 PM and 2 AM — red flag." },
  { id: 5, type: "round_tripping", description: "Funds transferred and returned within 48 hours — ₹5L", severity: "critical", amount: 500000, status: "investigating", detectedAt: new Date().toISOString(), aiExplanation: "Classic round-tripping pattern. High risk under PMLA 2002." },
];

const MOCK_JOURNAL_ENTRIES = [
  { id: 1, entryDate: "2025-05-01", description: "Cash received from Infosys", debitAccount: "Cash & Bank", creditAccount: "Sales Revenue", amount: 1200000 },
  { id: 2, entryDate: "2025-05-05", description: "Monthly salaries paid", debitAccount: "Salaries & Wages", creditAccount: "Cash & Bank", amount: 680000 },
  { id: 3, entryDate: "2025-05-10", description: "Office rent May 2025", debitAccount: "Rent Expense", creditAccount: "Cash & Bank", amount: 85000 },
  { id: 4, entryDate: "2025-05-15", description: "GST liability payment", debitAccount: "GST Payable", creditAccount: "Cash & Bank", amount: 128000 },
  { id: 5, entryDate: "2025-05-20", description: "Computer equipment purchase", debitAccount: "Fixed Assets", creditAccount: "Accounts Payable", amount: 145000 },
];

router.get("/audit/reports", requireAuth, async (_req, res) => {
  res.json(AUDIT_REPORTS);
});

router.post("/audit/reports", requireAuth, async (req, res) => {
  const { title, period } = req.body;
  const report = { id: nextReportId++, title, period, riskScore: 0, riskLevel: "low", status: "in_progress", findings: 0, recommendations: 0, summary: null, createdAt: new Date().toISOString() };
  AUDIT_REPORTS.push(report);
  res.status(201).json(report);
});

router.get("/audit/anomalies", requireAuth, async (_req, res) => {
  res.json(ANOMALIES);
});

router.patch("/audit/anomalies/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = ANOMALIES.findIndex(x => x.id === id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  Object.assign(ANOMALIES[idx], req.body);
  res.json(ANOMALIES[idx]);
});

router.get("/audit/risk-score", requireAuth, async (_req, res) => {
  res.json({ overall: 62, grade: "B", categories: [ { category: "Financial Reporting", score: 45, issues: 3, trend: "stable" }, { category: "GST Compliance", score: 34, issues: 2, trend: "improving" }, { category: "TDS Compliance", score: 58, issues: 4, trend: "stable" }, { category: "Internal Controls", score: 78, issues: 8, trend: "worsening" }, { category: "Related Party Transactions", score: 82, issues: 5, trend: "stable" }, { category: "Documentation", score: 65, issues: 6, trend: "improving" } ] });
});

router.post("/audit/run-analysis", requireAuth, async (_req, res) => {
  const entries = MOCK_JOURNAL_ENTRIES;
  const findings: any[] = [];

  const amountMap: Record<string, any[]> = {};
  entries.forEach(e => {
    const key = e.amount.toFixed(0);
    if (!amountMap[key]) amountMap[key] = [];
    amountMap[key].push(e);
  });
  for (const [amount, group] of Object.entries(amountMap)) {
    if (group.length >= 2 && parseFloat(amount) > 10000) {
      findings.push({ id: findings.length + 1, type: "duplicate_transaction", severity: parseFloat(amount) > 100000 ? "high" : "medium", description: `${group.length} journal entries with same amount ₹${parseFloat(amount).toLocaleString("en-IN")}`, amount: parseFloat(amount), entries: group.map(e => ({ id: e.id, date: e.entryDate, desc: e.description })), recommendation: "Verify these are not duplicate postings." });
    }
  }
  const highValue = entries.filter(e => e.amount > 500000);
  if (highValue.length > 0) {
    findings.push({ id: findings.length + 1, type: "high_value_transaction", severity: "low", description: `${highValue.length} high-value transactions (>₹5L) detected`, amount: highValue.reduce((s, e) => s + e.amount, 0), entries: highValue.map(e => ({ id: e.id, date: e.entryDate, desc: e.description })), recommendation: "Confirm board approval documentation for each transaction." });
  }
  const riskScore = Math.min(100, 30 + findings.length * 8 + findings.filter(f => f.severity === "high").length * 15);
  const aiSummary = `Audit analysis of ${entries.length} journal entries completed. ${findings.length} findings detected. Key concerns: ${findings.map(f => f.type.replace(/_/g, " ")).join(", ") || "none"}.`;
  const report = { id: nextReportId++, title: `AI Audit Analysis — ${new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`, period: new Date().getFullYear().toString(), riskScore, riskLevel: riskScore < 30 ? "low" : riskScore < 60 ? "medium" : riskScore < 80 ? "high" : "critical", status: "completed", findings: findings.length, recommendations: findings.length + 2, summary: aiSummary, createdAt: new Date().toISOString() };
  AUDIT_REPORTS.push(report);
  res.json({ reportId: report.id, entriesAnalyzed: entries.length, findings, riskScore, aiSummary, recommendations: ["Implement a payment authorization matrix with dual approval for amounts above ₹1L", "Establish a purchase order system before vendor payments", "Set up automated alerts for after-hours transaction attempts", ...findings.map(f => f.recommendation)] });
});

export default router;
