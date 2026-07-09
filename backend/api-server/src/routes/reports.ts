import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

const REPORTS: any[] = [];
let nextReportId = 1;

function buildPnlReport() { return { type: "p_and_l", period: "FY 2024-25", revenue: [{ label: "Sales Revenue", amount: 4500000 }, { label: "Service Income", amount: 1200000 }, { label: "Other Income", amount: 255000 }], expenses: [{ label: "Cost of Goods Sold", amount: 1620000 }, { label: "Salaries & Wages", amount: 1800000 }, { label: "Rent Expense", amount: 420000 }, { label: "Marketing", amount: 280000 }, { label: "Depreciation", amount: 210000 }, { label: "Other Expenses", amount: 145000 }], grossProfit: 2880000, netProfit: 280000, profitMargin: 5.9, totalRevenue: 5955000, totalExpenses: 4475000 }; }
function buildBalanceSheetReport() { return { type: "balance_sheet", asOf: new Date().toISOString().split("T")[0], assets: { current: [{ label: "Cash & Bank", amount: 1250000 }, { label: "Accounts Receivable", amount: 580000 }, { label: "Inventory", amount: 450000 }, { label: "Advance Tax Paid", amount: 300000 }], fixed: [{ label: "Plant & Machinery", amount: 1400000 }, { label: "Computer & Software", amount: 400000 }, { label: "Furniture", amount: 300000 }], totalAssets: 4680000 }, liabilities: { current: [{ label: "Accounts Payable", amount: 340000 }, { label: "GST Payable", amount: 128000 }, { label: "TDS Payable", amount: 45000 }, { label: "Salaries Payable", amount: 380000 }], longTerm: [{ label: "Term Loan", amount: 500000 }], totalLiabilities: 1393000 }, equity: [{ label: "Share Capital", amount: 1000000 }, { label: "Retained Earnings", amount: 2417000 }, { label: "Current Year Profit", amount: 280000 }], totalEquity: 3287000 }; }
function buildCashFlowReport() { return { type: "cash_flow", period: "FY 2024-25", operating: [{ label: "Net Profit", amount: 280000 }, { label: "Add: Depreciation", amount: 210000 }, { label: "Changes in Working Capital", amount: -145000 }, { label: "GST/Tax paid", amount: -320000 }], investing: [{ label: "Purchase of Fixed Assets", amount: -145000 }, { label: "Investments made", amount: -200000 }], financing: [{ label: "Term Loan Repaid", amount: -120000 }, { label: "Dividends Paid", amount: -50000 }], netOperating: 25000, netInvesting: -345000, netFinancing: -170000, netChange: -490000, openingBalance: 1740000, closingBalance: 1250000 }; }
function buildTaxReport() { return { type: "tax_summary", fy: "2024-25", grossIncome: 5700000, deductions: { "80C": 150000, "80D": 25000, "80CCD(1B)": 50000, total: 225000 }, taxableIncome: 5475000, taxLiability: { incomeTax: 853500, surcharge: 0, cess: 34140, total: 887640 }, advanceTaxPaid: 650000, tdsDeducted: 250000, balanceDue: -12360, effectiveRate: 16.2, filingStatus: "draft" }; }
function buildGstReport() { return { type: "gst_summary", period: "Apr 2025 — Mar 2026", gstin: "29ABCDE1234F1Z5", outputTax: { igst: 0, cgst: 405000, sgst: 405000, total: 810000 }, inputTaxCredit: { igst: 0, cgst: 180000, sgst: 180000, total: 360000 }, netPayable: 450000, totalTaxableValue: 4500000, filedReturns: 3, pendingReturns: 9, itcUtilizationRate: 44.4 }; }
function buildBusinessHealthReport() { return { type: "business_health", score: 72, grade: "B+", period: "FY 2024-25", kpis: [{ label: "Revenue Growth", value: "+18.4%", status: "good" }, { label: "Profit Margin", value: "5.9%", status: "warning" }, { label: "Current Ratio", value: "2.89", status: "good" }, { label: "Debt/Equity", value: "0.15", status: "good" }], strengths: ["Strong revenue growth of 18.4% YoY", "Healthy current ratio of 2.89"], risks: ["Low profit margin at 5.9%", "9 pending GST returns"] }; }
function buildAuditReport() { return { type: "audit_report", period: "FY 2024-25", overallRisk: 62, grade: "B", findings: [{ category: "Internal Controls", issues: 8, severity: "high", description: "Payments processed without dual authorization" }], recommendations: ["Implement dual authorization for payments above ₹1L"], complianceScore: 76 }; }
function buildComplianceReport() { return { type: "compliance_report", period: "FY 2024-25", overallScore: 82, categories: [{ category: "GST Compliance", score: 75, completed: 3, pending: 9, overdue: 0 }, { category: "Income Tax", score: 90, completed: 2, pending: 1, overdue: 0 }, { category: "TDS", score: 85, completed: 4, pending: 0, overdue: 0 }], upcomingDeadlines: [{ filing: "GSTR-1 (May 2025)", dueDate: "2025-06-11", daysLeft: -1, status: "overdue" }, { filing: "GSTR-3B (May 2025)", dueDate: "2025-06-20", daysLeft: 8, status: "due_soon" }], penalties: { total: 0, potential: 22000, description: "₹22,000 potential penalty for GSTR-1 late filing" } }; }

const REPORT_BUILDERS: Record<string, () => any> = { p_and_l: buildPnlReport, balance_sheet: buildBalanceSheetReport, cash_flow: buildCashFlowReport, tax_summary: buildTaxReport, gst_summary: buildGstReport, business_health: buildBusinessHealthReport, audit_report: buildAuditReport, compliance_report: buildComplianceReport };

const AI_SUMMARIES: Record<string, string> = {
  p_and_l: "Revenue grew strongly to ₹59.6L. Net profit margin is thin at 5.9% vs industry average 12%. Key cost drivers: salaries (₹18L) and COGS (₹16.2L). Recommendation: Increase service pricing by 8-10%.",
  balance_sheet: "Business is financially healthy with current ratio 2.89. Total assets ₹46.8L primarily funded by equity (70%). Low debt D/E ratio 0.15. Watch: Accounts receivable ₹5.8L.",
  cash_flow: "Operating cash flow marginally positive at ₹25,000. Business consumed ₹3.45L in investments. Net cash decreased ₹4.9L to ₹12.5L. Alert: Low operating cash conversion.",
  tax_summary: "Estimated tax liability FY 2024-25: ₹8.88L. Against advance tax ₹6.5L + TDS ₹2.5L, net refund ₹12,360. File ITR-3 before July 31, 2025.",
  gst_summary: "Total GST output: ₹8.1L. ITC: ₹3.6L. Net payable: ₹4.5L. 9 returns pending — file immediately to avoid 18% interest under Section 50.",
  business_health: "Overall health score: 72/100 (Grade B+). Priority actions: File pending GST returns, chase overdue debtors ₹8L, review pricing strategy.",
  audit_report: "Audit risk score: 62/100. High risk: Internal controls — 8 payments without dual authorization. Implement payment authorization matrix immediately.",
  compliance_report: "Compliance score: 82/100. GSTR-1 for May is overdue — file immediately. Advance Tax Q1 (June 15) is critical. Potential penalty: ₹22,000.",
};

router.get("/reports", requireAuth, async (_req, res) => {
  res.json([...REPORTS].reverse());
});

router.post("/reports/generate", requireAuth, async (req, res) => {
  const { reportType, period, title } = req.body;
  if (!reportType || !REPORT_BUILDERS[reportType]) { res.status(400).json({ error: "Invalid report type" }); return; }
  const content = REPORT_BUILDERS[reportType]();
  const aiSummary = AI_SUMMARIES[reportType] || "Report generated successfully.";
  const reportTitle = title || `${reportType.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())} — ${period || "FY 2024-25"}`;
  const report = { id: nextReportId++, reportType, title: reportTitle, period: period || "FY 2024-25", status: "completed", content, aiSummary, createdAt: new Date().toISOString() };
  REPORTS.push(report);
  res.status(201).json(report);
});

router.get("/reports/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const report = REPORTS.find(r => r.id === id);
  if (!report) { res.status(404).json({ error: "Not found" }); return; }
  res.json(report);
});

router.delete("/reports/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = REPORTS.findIndex(r => r.id === id);
  if (idx !== -1) REPORTS.splice(idx, 1);
  res.status(204).send();
});

export default router;
