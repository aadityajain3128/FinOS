import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

// In-memory store
let FILINGS = [
  { id: 1, filingType: "ITR3", financialYear: "2024-25", assessmentYear: "2025-26", status: "draft", grossIncome: 5700000, taxableIncome: null, taxLiability: null, refundAmount: null, filedAt: null, createdAt: new Date().toISOString() },
  { id: 2, filingType: "ITR3", financialYear: "2023-24", assessmentYear: "2024-25", status: "filed", grossIncome: 4200000, taxableIncome: 3975000, taxLiability: 715500, refundAmount: null, filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 3, filingType: "ITR3", financialYear: "2022-23", assessmentYear: "2023-24", status: "acknowledged", grossIncome: 3600000, taxableIncome: 3375000, taxLiability: 602500, refundAmount: null, filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
];
let TDS_ENTRIES = [
  { id: 1, section: "194J", payeeName: "Infosys Ltd", pan: "AABCI1234A", amount: 2500000, tdsRate: 10, tdsAmount: 250000, quarter: "Q1", status: "filed", createdAt: new Date().toISOString() },
  { id: 2, section: "194J", payeeName: "TCS Ltd", pan: "AABCT1234A", amount: 1800000, tdsRate: 10, tdsAmount: 180000, quarter: "Q1", status: "deposited", createdAt: new Date().toISOString() },
  { id: 3, section: "192B", payeeName: "Salary Payroll", pan: null, amount: 4800000, tdsRate: 15, tdsAmount: 720000, quarter: "Q2", status: "deposited", createdAt: new Date().toISOString() },
  { id: 4, section: "194C", payeeName: "Riya Contractors", pan: "AAHPR1234B", amount: 650000, tdsRate: 2, tdsAmount: 13000, quarter: "Q2", status: "deducted", createdAt: new Date().toISOString() },
];
let nextFilingId = 4;
let nextTdsId = 5;

router.get("/tax/filings", requireAuth, async (req, res) => {
  res.json(FILINGS);
});

router.post("/tax/filings", requireAuth, async (req, res) => {
  const { filingType, financialYear, assessmentYear, grossIncome, taxableIncome } = req.body;
  const filing = {
    id: nextFilingId++, filingType, financialYear,
    assessmentYear: assessmentYear || `${parseInt(financialYear.split("-")[0]) + 1}-${parseInt(financialYear.split("-")[1]) + 1}`,
    status: "draft", grossIncome: grossIncome || null,
    taxableIncome: taxableIncome || null, taxLiability: null,
    refundAmount: null, filedAt: null, createdAt: new Date().toISOString(),
  };
  FILINGS.unshift(filing);
  res.status(201).json(filing);
});

router.get("/tax/filings/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const f = FILINGS.find(x => x.id === id);
  if (!f) { res.status(404).json({ error: "Not found" }); return; }
  res.json(f);
});

router.patch("/tax/filings/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = FILINGS.findIndex(x => x.id === id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  const updates = req.body;
  const f = FILINGS[idx];
  if (updates.status) f.status = updates.status;
  if (updates.grossIncome !== undefined) f.grossIncome = updates.grossIncome;
  if (updates.taxableIncome !== undefined) f.taxableIncome = updates.taxableIncome;
  if (updates.taxLiability !== undefined) f.taxLiability = updates.taxLiability;
  if (updates.refundAmount !== undefined) f.refundAmount = updates.refundAmount;
  if (updates.status === "filed") f.filedAt = new Date().toISOString();
  res.json(f);
});

router.get("/tax/summary", requireAuth, async (req, res) => {
  res.json({
    currentFY: "2024-25", estimatedTaxLiability: 284000,
    totalDeductions: 225000, effectiveRate: 18.2,
    deductions: [
      { section: "80C", description: "ELSS, PPF, Life Insurance", amount: 150000, maxLimit: 150000 },
      { section: "80D", description: "Health Insurance Premium", amount: 25000, maxLimit: 25000 },
      { section: "80CCD(1B)", description: "NPS Additional Contribution", amount: 50000, maxLimit: 50000 },
    ],
    optimizations: [
      { title: "Invest in NPS for additional ₹50K deduction", potentialSaving: 15000, action: "Open NPS account via bank", priority: "high" },
      { title: "Claim HRA deduction — paying ₹28K/month rent", potentialSaving: 84000, action: "Submit rent receipts to employer", priority: "high" },
      { title: "Consider ELSS over FD for 80C investment", potentialSaving: 22000, action: "Redirect ₹1.5L FD to ELSS", priority: "medium" },
    ],
  });
});

router.get("/tax/tds-entries", requireAuth, async (req, res) => {
  res.json(TDS_ENTRIES);
});

router.post("/tax/tds-entries", requireAuth, async (req, res) => {
  const { section, payeeName, pan, amount, tdsRate, quarter } = req.body;
  const tdsAmount = (amount * tdsRate) / 100;
  const entry = {
    id: nextTdsId++, section, payeeName, pan,
    amount, tdsRate, tdsAmount, quarter, status: "deducted",
    createdAt: new Date().toISOString(),
  };
  TDS_ENTRIES.unshift(entry as any);
  res.status(201).json(entry);
});

router.get("/tax/intelligence", requireAuth, async (req, res) => {
  const draftFiling = FILINGS.find(f => f.status === "draft");
  const totalTdsPaid = TDS_ENTRIES.reduce((s, e) => s + e.tdsAmount, 0);
  const pendingTds = TDS_ENTRIES.filter(t => t.status === "deducted");
  const totalPendingTds = pendingTds.reduce((s, e) => s + e.tdsAmount, 0);

  const forecastMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const forecast = forecastMonths.map((m, i) => {
    const baseMonthly = 28400 + (Math.sin(i * 0.5) * 8000);
    const gstMonthly = 37500 + (Math.cos(i * 0.3) * 5000);
    return { month: m, incomeTax: Math.round(baseMonthly), gst: Math.round(gstMonthly), total: Math.round(baseMonthly + gstMonthly) };
  });

  const readinessScore = draftFiling ? 45 : FILINGS.length > 0 ? 85 : 20;
  const readinessChecks = [
    { check: "ITR form filed for FY 2024-25", status: draftFiling ? "pending" : "done", impact: "high" },
    { check: "All TDS entries deposited", status: pendingTds.length === 0 ? "done" : "pending", impact: "high" },
    { check: "Section 80C investments completed", status: "done", impact: "medium" },
    { check: "Advance Tax Q1 paid (Jun 15)", status: "upcoming", impact: "high" },
    { check: "Books reconciled with bank statements", status: "pending", impact: "medium" },
    { check: "Capital gains documented", status: "done", impact: "low" },
  ];

  const alerts = [
    { id: 1, type: "deadline", title: "Advance Tax Q1 Due — June 15, 2025", description: "Pay 15% of estimated annual tax by June 15.", severity: "high", dueDate: "2025-06-15", daysLeft: 3, action: "Pay ₹1,32,600 via challan ITNS-280" },
    { id: 2, type: "optimization", title: "HRA Deduction — ₹84,000 Unclaimed", description: "You are paying ₹28,000/month rent.", severity: "medium", dueDate: null, daysLeft: null, action: "Submit rent receipts and landlord PAN" },
    ...(pendingTds.length > 0 ? [{ id: 3, type: "compliance", title: `${pendingTds.length} TDS Entries Not Yet Deposited`, description: `₹${totalPendingTds.toLocaleString("en-IN")} TDS deducted but not deposited.`, severity: "high", dueDate: "2025-07-07", daysLeft: 25, action: "Pay via NSDL challan ITNS-281" }] : []),
    { id: 4, type: "forecast", title: "Q2 Advance Tax Deadline — Sept 15, 2025", description: "Pay 45% of estimated annual tax liability by September 15.", severity: "low", dueDate: "2025-09-15", daysLeft: 95, action: "Schedule payment of ₹3,98,000" },
  ];

  res.json({
    readinessScore,
    readinessGrade: readinessScore >= 80 ? "A" : readinessScore >= 60 ? "B" : "C",
    readinessChecks, forecast, alerts,
    summary: {
      estimatedAnnualLiability: 887640, paidToDate: totalTdsPaid,
      remaining: Math.max(0, 887640 - totalTdsPaid),
      pendingTdsDeposit: totalPendingTds, effectiveRate: 16.2,
    },
  });
});

export default router;
