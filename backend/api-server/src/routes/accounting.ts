import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

let JOURNAL_ENTRIES: any[] = [
  { id: 1, entryDate: "2025-05-01", description: "Cash received from Infosys for services rendered", debitAccount: "Cash & Bank", creditAccount: "Sales Revenue", amount: 1200000, reference: "JV-2025-001", createdAt: new Date().toISOString() },
  { id: 2, entryDate: "2025-05-05", description: "Monthly salaries paid to employees", debitAccount: "Salaries & Wages", creditAccount: "Cash & Bank", amount: 680000, reference: "JV-2025-002", createdAt: new Date().toISOString() },
  { id: 3, entryDate: "2025-05-10", description: "Office rent payment for May 2025", debitAccount: "Rent Expense", creditAccount: "Cash & Bank", amount: 85000, reference: "JV-2025-003", createdAt: new Date().toISOString() },
  { id: 4, entryDate: "2025-05-15", description: "GST liability payment to government", debitAccount: "GST Payable", creditAccount: "Cash & Bank", amount: 128000, reference: "JV-2025-004", createdAt: new Date().toISOString() },
  { id: 5, entryDate: "2025-05-20", description: "Purchase of computer equipment — HP Workstation", debitAccount: "Fixed Assets", creditAccount: "Accounts Payable", amount: 145000, reference: "JV-2025-005", createdAt: new Date().toISOString() },
];
let INVOICES: any[] = [
  { id: 1, invoiceNumber: "SINV-2025-001", clientName: "Infosys Ltd", clientEmail: "accounts@infosys.com", invoiceDate: "2025-05-02", dueDate: "2025-06-01", amount: 1200000, gstAmount: 216000, totalAmount: 1416000, status: "paid", notes: "Q1 software services", createdAt: new Date().toISOString() },
  { id: 2, invoiceNumber: "SINV-2025-002", clientName: "Wipro Technologies", clientEmail: "ap@wipro.com", invoiceDate: "2025-05-08", dueDate: "2025-06-07", amount: 850000, gstAmount: 153000, totalAmount: 1003000, status: "sent", notes: "Consulting services April-May", createdAt: new Date().toISOString() },
  { id: 3, invoiceNumber: "SINV-2025-003", clientName: "TCS Ltd", clientEmail: "finance@tcs.com", invoiceDate: "2025-04-15", dueDate: "2025-05-15", amount: 680000, gstAmount: 122400, totalAmount: 802400, status: "overdue", notes: "Development project milestone 2", createdAt: new Date().toISOString() },
  { id: 4, invoiceNumber: "SINV-2025-004", clientName: "HCL Technologies", clientEmail: null, invoiceDate: "2025-05-22", dueDate: "2025-06-21", amount: 450000, gstAmount: 81000, totalAmount: 531000, status: "draft", notes: "Infrastructure support Q2", createdAt: new Date().toISOString() },
];
let nextJournalId = 6;
let nextInvoiceId = 5;

router.get("/accounting/journal-entries", requireAuth, async (_req, res) => {
  res.json([...JOURNAL_ENTRIES].reverse());
});

router.post("/accounting/journal-entries", requireAuth, async (req, res) => {
  const { entryDate, description, debitAccount, creditAccount, amount, reference } = req.body;
  const entry = { id: nextJournalId++, entryDate, description, debitAccount, creditAccount, amount, reference, createdAt: new Date().toISOString() };
  JOURNAL_ENTRIES.push(entry);
  res.status(201).json(entry);
});

router.get("/accounting/ledger", requireAuth, async (_req, res) => {
  res.json([
    { id: 1, accountName: "Cash & Bank", accountCode: "1001", accountType: "asset", balance: 1250000, normalBalance: "debit" },
    { id: 2, accountName: "Accounts Receivable", accountCode: "1002", accountType: "asset", balance: 580000, normalBalance: "debit" },
    { id: 3, accountName: "Fixed Assets", accountCode: "1003", accountType: "asset", balance: 2100000, normalBalance: "debit" },
    { id: 4, accountName: "Accounts Payable", accountCode: "2001", accountType: "liability", balance: 340000, normalBalance: "credit" },
    { id: 5, accountName: "GST Payable", accountCode: "2002", accountType: "liability", balance: 128000, normalBalance: "credit" },
    { id: 6, accountName: "TDS Payable", accountCode: "2003", accountType: "liability", balance: 45000, normalBalance: "credit" },
    { id: 7, accountName: "Share Capital", accountCode: "3001", accountType: "equity", balance: 1000000, normalBalance: "credit" },
    { id: 8, accountName: "Retained Earnings", accountCode: "3002", accountType: "equity", balance: 2417000, normalBalance: "credit" },
    { id: 9, accountName: "Sales Revenue", accountCode: "4001", accountType: "income", balance: 4500000, normalBalance: "credit" },
    { id: 10, accountName: "Service Income", accountCode: "4002", accountType: "income", balance: 1200000, normalBalance: "credit" },
    { id: 11, accountName: "Salaries & Wages", accountCode: "5001", accountType: "expense", balance: 1800000, normalBalance: "debit" },
    { id: 12, accountName: "Rent Expense", accountCode: "5002", accountType: "expense", balance: 420000, normalBalance: "debit" },
    { id: 13, accountName: "Marketing Expense", accountCode: "5003", accountType: "expense", balance: 280000, normalBalance: "debit" },
  ]);
});

router.get("/accounting/trial-balance", requireAuth, async (_req, res) => {
  res.json({ asOf: new Date().toISOString().split("T")[0], accounts: [ { accountName: "Cash & Bank", accountCode: "1001", debit: 1250000, credit: 0 }, { accountName: "Accounts Receivable", accountCode: "1002", debit: 580000, credit: 0 }, { accountName: "Fixed Assets", accountCode: "1003", debit: 2100000, credit: 0 }, { accountName: "Accounts Payable", accountCode: "2001", debit: 0, credit: 340000 }, { accountName: "GST Payable", accountCode: "2002", debit: 0, credit: 128000 }, { accountName: "Share Capital", accountCode: "3001", debit: 0, credit: 1000000 }, { accountName: "Retained Earnings", accountCode: "3002", debit: 0, credit: 2417000 }, { accountName: "Sales Revenue", accountCode: "4001", debit: 0, credit: 4500000 }, { accountName: "Salaries", accountCode: "5001", debit: 1800000, credit: 0 }, { accountName: "Rent", accountCode: "5002", debit: 420000, credit: 0 }, { accountName: "Marketing", accountCode: "5003", debit: 280000, credit: 0 }, { accountName: "Depreciation", accountCode: "5004", debit: 210000, credit: 0 }, { accountName: "Other Income", accountCode: "4003", debit: 0, credit: 255000 }, ], totalDebits: 6640000, totalCredits: 6640000 });
});

router.get("/accounting/profit-loss", requireAuth, async (_req, res) => {
  res.json({ period: "FY 2024-25", revenue: [{ label: "Sales Revenue", amount: 4500000, subItems: [{ label: "Product Sales", amount: 3200000 }, { label: "Service Revenue", amount: 1300000 }] }, { label: "Other Income", amount: 255000, subItems: [{ label: "Interest Income", amount: 120000 }, { label: "Miscellaneous", amount: 135000 }] }], expenses: [{ label: "Cost of Goods Sold", amount: 1620000, subItems: [] }, { label: "Salaries & Wages", amount: 1800000, subItems: [] }, { label: "Rent", amount: 420000, subItems: [] }, { label: "Marketing", amount: 280000, subItems: [] }, { label: "Depreciation", amount: 210000, subItems: [] }, { label: "Other Expenses", amount: 145000, subItems: [] }], grossProfit: 2880000, operatingExpenses: 2855000, netProfit: 280000, profitMargin: 5.9 });
});

router.get("/accounting/balance-sheet", requireAuth, async (_req, res) => {
  res.json({ asOf: new Date().toISOString().split("T")[0], assets: [{ label: "Current Assets", amount: 2580000, subItems: [{ label: "Cash & Bank", amount: 1250000 }, { label: "Accounts Receivable", amount: 580000 }, { label: "Inventory", amount: 450000 }, { label: "Advance Tax Paid", amount: 300000 }] }, { label: "Fixed Assets (Net)", amount: 2100000, subItems: [{ label: "Plant & Machinery", amount: 1400000 }, { label: "Computer & Software", amount: 400000 }, { label: "Furniture", amount: 300000 }] }], liabilities: [{ label: "Current Liabilities", amount: 893000, subItems: [{ label: "Accounts Payable", amount: 340000 }, { label: "GST Payable", amount: 128000 }, { label: "TDS Payable", amount: 45000 }, { label: "Salaries Payable", amount: 380000 }] }, { label: "Long-term Liabilities", amount: 500000, subItems: [{ label: "Term Loan", amount: 500000 }] }], equity: [{ label: "Share Capital", amount: 1000000, subItems: [] }, { label: "Retained Earnings", amount: 2417000, subItems: [] }, { label: "Current Year Profit", amount: 280000, subItems: [] }], totalAssets: 4680000, totalLiabilities: 1393000, totalEquity: 3287000 });
});

router.get("/accounting/invoices", requireAuth, async (_req, res) => {
  res.json([...INVOICES].reverse());
});

router.post("/accounting/invoices", requireAuth, async (req, res) => {
  const { invoiceNumber, clientName, clientEmail, invoiceDate, dueDate, amount, gstAmount, notes } = req.body;
  const inv = { id: nextInvoiceId++, invoiceNumber, clientName, clientEmail, invoiceDate, dueDate, amount, gstAmount: gstAmount || 0, totalAmount: amount + (gstAmount || 0), status: "draft", notes, createdAt: new Date().toISOString() };
  INVOICES.push(inv);
  res.status(201).json(inv);
});

router.get("/accounting/invoices/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const inv = INVOICES.find(x => x.id === id);
  if (!inv) { res.status(404).json({ error: "Not found" }); return; }
  res.json(inv);
});

router.patch("/accounting/invoices/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = INVOICES.findIndex(x => x.id === id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  Object.assign(INVOICES[idx], req.body);
  res.json(INVOICES[idx]);
});

router.delete("/accounting/invoices/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  INVOICES = INVOICES.filter(x => x.id !== id);
  res.status(204).send();
});

export default router;
