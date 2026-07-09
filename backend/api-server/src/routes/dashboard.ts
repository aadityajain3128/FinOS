import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (_req, res) => {
  res.json({
    totalRevenue: 1200000, totalExpenses: 913000, netProfit: 287000,
    gstDue: 64800, tdsdue: 24000, pendingCompliance: 5,
    businessHealthScore: 78, revenueChange: 12.5, expenseChange: 8.2, profitMargin: 23.9,
  });
});

router.get("/dashboard/financials", requireAuth, async (req, res) => {
  const period = (req.query.period as string) || "monthly";
  const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
  const quarters = ["Q1 (Apr-Jun)", "Q2 (Jul-Sep)", "Q3 (Oct-Dec)", "Q4 (Jan-Mar)"];
  const years = ["FY 2022-23", "FY 2023-24", "FY 2024-25"];
  const periods = period === "quarterly" ? quarters : period === "yearly" ? years : months;
  const data = periods.map((p, i) => {
    const base = 200000 + i * 15000 + (i % 3) * 25000;
    const revenue = Math.round(base);
    const expenses = Math.round(base * 0.65);
    return { period: p, revenue, expenses, profit: revenue - expenses };
  });
  res.json(data);
});

router.get("/dashboard/cashflow", requireAuth, async (_req, res) => {
  const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
  const data = months.map((month, i) => {
    const inflow = Math.round(180000 + i * 10000 + (i % 2) * 20000);
    const outflow = Math.round(inflow * 0.72);
    return { month, inflow, outflow, net: inflow - outflow };
  });
  res.json(data);
});

router.get("/dashboard/tax-liability", requireAuth, async (_req, res) => {
  res.json({
    incomeTax: 284000, gstLiability: 156000, tdsDue: 45000, totalLiability: 485000,
    advanceTaxSchedule: [
      { quarter: "Q1 (Jun 15)", amount: 121250, dueDate: "2025-06-15" },
      { quarter: "Q2 (Sep 15)", amount: 121250, dueDate: "2025-09-15" },
      { quarter: "Q3 (Dec 15)", amount: 121250, dueDate: "2025-12-15" },
      { quarter: "Q4 (Mar 15)", amount: 121250, dueDate: "2026-03-15" },
    ],
  });
});

router.get("/dashboard/business-health", requireAuth, async (_req, res) => {
  res.json({
    score: 78, grade: "B+",
    kpis: [
      { label: "Revenue Growth", value: "+12.5%", trend: 12.5, status: "good" },
      { label: "Profit Margin", value: "28.4%", trend: 2.1, status: "good" },
      { label: "Current Ratio", value: "2.1x", trend: 0.3, status: "good" },
      { label: "Debt-to-Equity", value: "0.42", trend: -0.05, status: "good" },
      { label: "GST Compliance", value: "92%", trend: 5, status: "good" },
      { label: "Overdue Invoices", value: "₹1.2L", trend: -8, status: "warning" },
      { label: "TDS Pending", value: "₹45K", trend: 15, status: "warning" },
      { label: "Cash Runway", value: "8 months", trend: -1, status: "warning" },
    ],
  });
});

router.get("/dashboard/recent-activity", requireAuth, async (_req, res) => {
  res.json([
    { id: 1, type: "filing", description: "GSTR3B filed for April 2025", amount: null, createdAt: new Date().toISOString() },
    { id: 2, type: "invoice", description: "Invoice SINV-2025-001 paid by Infosys Ltd", amount: 1200000, createdAt: new Date(Date.now() - 3600000).toISOString() },
    { id: 3, type: "compliance", description: "TDS Q4 filing pending — due June 30", amount: null, createdAt: new Date(Date.now() - 7200000).toISOString() },
    { id: 4, type: "document", description: "Bank statement processed via OCR (48 transactions)", amount: null, createdAt: new Date(Date.now() - 14400000).toISOString() },
    { id: 5, type: "chat", description: "AI Tax Agent consultation — Section 80C planning", amount: null, createdAt: new Date(Date.now() - 28800000).toISOString() },
    { id: 6, type: "invoice", description: "Invoice SINV-2025-003 overdue — TCS Ltd", amount: 680000, createdAt: new Date(Date.now() - 86400000).toISOString() },
  ]);
});

export default router;
