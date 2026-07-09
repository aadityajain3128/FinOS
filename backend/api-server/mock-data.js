// Mock data for all API endpoints
const crypto = require("crypto");

function hashPassword(password) {
  return crypto.createHash("sha256").update(password + "ca_platform_salt").digest("hex");
}

const MOCK_ORG = { id: 1, name: "TechCorp Pvt Ltd", businessType: "msme", gstin: "29ABCDE1234F1Z5", pan: "ABCDE1234F", address: "123 MG Road", city: "Bangalore", state: "Karnataka", financialYearStart: "04-01", industry: "Technology", createdAt: new Date().toISOString() };

const MOCK_USER = { id: 1, name: "Demo User", email: "demo@techcorp.in", passwordHash: hashPassword("demo123"), role: "owner", organizationId: 1, createdAt: new Date().toISOString() };

const FILINGS = [
  { id: 1, filingType: "ITR3", financialYear: "2024-25", assessmentYear: "2025-26", status: "draft", grossIncome: 5700000, taxableIncome: null, taxLiability: null, refundAmount: null, filedAt: null, createdAt: new Date().toISOString() },
  { id: 2, filingType: "ITR3", financialYear: "2023-24", assessmentYear: "2024-25", status: "filed", grossIncome: 4200000, taxableIncome: 3975000, taxLiability: 715500, refundAmount: null, filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 3, filingType: "ITR3", financialYear: "2022-23", assessmentYear: "2023-24", status: "acknowledged", grossIncome: 3600000, taxableIncome: 3375000, taxLiability: 602500, refundAmount: null, filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
];

const TDS_ENTRIES = [
  { id: 1, section: "194J", payeeName: "Infosys Ltd", pan: "AABCI1234A", amount: 2500000, tdsRate: 10, tdsAmount: 250000, quarter: "Q1", status: "filed", createdAt: new Date().toISOString() },
  { id: 2, section: "194J", payeeName: "TCS Ltd", pan: "AABCT1234A", amount: 1800000, tdsRate: 10, tdsAmount: 180000, quarter: "Q1", status: "deposited", createdAt: new Date().toISOString() },
  { id: 3, section: "192B", payeeName: "Salary Payroll", pan: null, amount: 4800000, tdsRate: 15, tdsAmount: 720000, quarter: "Q2", status: "deposited", createdAt: new Date().toISOString() },
  { id: 4, section: "194C", payeeName: "Riya Contractors", pan: "AAHPR1234B", amount: 650000, tdsRate: 2, tdsAmount: 13000, quarter: "Q2", status: "deducted", createdAt: new Date().toISOString() },
];

const GST_RETURNS = [
  { id: 1, returnType: "GSTR3B", taxPeriod: "May 2025", gstin: "29ABCDE1234F1Z5", status: "filed", totalTaxableValue: 2800000, totalIgst: 0, totalCgst: 252000, totalSgst: 252000, itcClaimed: 180000, dueDate: "2025-06-20", filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 2, returnType: "GSTR1", taxPeriod: "May 2025", gstin: "29ABCDE1234F1Z5", status: "filed", totalTaxableValue: 2800000, totalIgst: 0, totalCgst: 252000, totalSgst: 252000, itcClaimed: null, dueDate: "2025-06-11", filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 3, returnType: "GSTR3B", taxPeriod: "Apr 2025", gstin: "29ABCDE1234F1Z5", status: "filed", totalTaxableValue: 2350000, totalIgst: 0, totalCgst: 211500, totalSgst: 211500, itcClaimed: 145000, dueDate: "2025-05-20", filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 4, returnType: "GSTR9", taxPeriod: "FY 2024-25", gstin: "29ABCDE1234F1Z5", status: "ready", totalTaxableValue: 28500000, totalIgst: 0, totalCgst: 2565000, totalSgst: 2565000, itcClaimed: 1800000, dueDate: "2025-12-31", filedAt: null, createdAt: new Date().toISOString() },
];

const GST_INVOICES = [
  { id: 1, invoiceNumber: "INV-2025-001", partyName: "Infosys Ltd", partyGstin: "29AABCI1234A1Z1", invoiceDate: "2025-05-02", taxableValue: 1200000, igst: 0, cgst: 108000, sgst: 108000, invoiceType: "B2B", createdAt: new Date().toISOString() },
  { id: 2, invoiceNumber: "INV-2025-002", partyName: "Wipro Technologies", partyGstin: "29AAACW0935J1ZB", invoiceDate: "2025-05-08", taxableValue: 850000, igst: 0, cgst: 76500, sgst: 76500, invoiceType: "B2B", createdAt: new Date().toISOString() },
  { id: 3, invoiceNumber: "INV-2025-003", partyName: "TCS", partyGstin: "27AAACT2727Q1ZA", invoiceDate: "2025-05-15", taxableValue: 680000, igst: 122400, cgst: 0, sgst: 0, invoiceType: "B2B", createdAt: new Date().toISOString() },
];

const JOURNAL_ENTRIES = [
  { id: 1, entryDate: "2025-05-01", description: "Cash received from Infosys", debitAccount: "Cash & Bank", creditAccount: "Sales Revenue", amount: 1200000, reference: "JV-2025-001", createdAt: new Date().toISOString() },
  { id: 2, entryDate: "2025-05-05", description: "Monthly salaries paid", debitAccount: "Salaries & Wages", creditAccount: "Cash & Bank", amount: 680000, reference: "JV-2025-002", createdAt: new Date().toISOString() },
  { id: 3, entryDate: "2025-05-10", description: "Office rent May 2025", debitAccount: "Rent Expense", creditAccount: "Cash & Bank", amount: 85000, reference: "JV-2025-003", createdAt: new Date().toISOString() },
  { id: 4, entryDate: "2025-05-15", description: "GST liability payment", debitAccount: "GST Payable", creditAccount: "Cash & Bank", amount: 128000, reference: "JV-2025-004", createdAt: new Date().toISOString() },
  { id: 5, entryDate: "2025-05-20", description: "Computer equipment purchase", debitAccount: "Fixed Assets", creditAccount: "Accounts Payable", amount: 145000, reference: "JV-2025-005", createdAt: new Date().toISOString() },
];

const INVOICES = [
  { id: 1, invoiceNumber: "SINV-2025-001", clientName: "Infosys Ltd", clientEmail: "accounts@infosys.com", invoiceDate: "2025-05-02", dueDate: "2025-06-01", amount: 1200000, gstAmount: 216000, status: "paid", notes: "Q1 software services", createdAt: new Date().toISOString() },
  { id: 2, invoiceNumber: "SINV-2025-002", clientName: "Wipro Technologies", clientEmail: "ap@wipro.com", invoiceDate: "2025-05-08", dueDate: "2025-06-07", amount: 850000, gstAmount: 153000, status: "sent", notes: "Consulting April-May", createdAt: new Date().toISOString() },
  { id: 3, invoiceNumber: "SINV-2025-003", clientName: "TCS Ltd", clientEmail: "finance@tcs.com", invoiceDate: "2025-04-15", dueDate: "2025-05-15", amount: 680000, gstAmount: 122400, status: "overdue", notes: "Dev project milestone 2", createdAt: new Date().toISOString() },
  { id: 4, invoiceNumber: "SINV-2025-004", clientName: "HCL Technologies", clientEmail: null, invoiceDate: "2025-05-22", dueDate: "2025-06-21", amount: 450000, gstAmount: 81000, status: "draft", notes: "Infrastructure support Q2", createdAt: new Date().toISOString() },
];

const COMPLIANCE_TASKS = [
  { id: 1, title: "GSTR-1 Filing — May 2025", description: null, category: "gst", dueDate: "2025-06-11", status: "pending", priority: "high", penalty: "₹200/day after due date", createdAt: new Date().toISOString() },
  { id: 2, title: "GSTR-3B Filing — May 2025", description: null, category: "gst", dueDate: "2025-06-20", status: "pending", priority: "critical", penalty: "₹50/day + 18% interest", createdAt: new Date().toISOString() },
  { id: 3, title: "TDS Payment Q4", description: null, category: "tds", dueDate: "2025-06-30", status: "pending", priority: "high", penalty: "1.5% interest per month", createdAt: new Date().toISOString() },
  { id: 4, title: "ITR Filing — AY 2025-26", description: null, category: "income_tax", dueDate: "2025-07-31", status: "pending", priority: "critical", penalty: "₹5,000 late fee", createdAt: new Date().toISOString() },
  { id: 5, title: "Advance Tax Q1", description: null, category: "income_tax", dueDate: "2025-06-15", status: "pending", priority: "high", penalty: "1% interest per month", createdAt: new Date().toISOString() },
  { id: 6, title: "ROC Annual Return (MGT-7)", description: null, category: "roc", dueDate: "2025-11-29", status: "pending", priority: "medium", penalty: "₹100/day per officer", createdAt: new Date().toISOString() },
  { id: 7, title: "AOC-4 Financial Statements", description: null, category: "mca", dueDate: "2025-10-30", status: "pending", priority: "medium", penalty: "₹100/day", createdAt: new Date().toISOString() },
  { id: 8, title: "Professional Tax Payment", description: null, category: "payroll", dueDate: "2025-06-30", status: "pending", priority: "medium", penalty: null, createdAt: new Date().toISOString() },
];

const DOCUMENTS = [
  { id: 1, fileName: "Infosys_Invoice_Apr2025.pdf", documentType: "invoice", status: "processed", extractedData: { lineItems: 3, taxRate: "18%" }, gstin: "29AABCI1234A1Z1", pan: null, totalAmount: 450000, vendorName: "Infosys Limited", invoiceDate: "2025-04-05", fileUrl: null, confidence: 0.94, aiSummary: "B2B invoice from Infosys for professional services ₹4.5L including 18% GST.", isDuplicate: false, entities: { vendors: ["Infosys Limited"], amounts: [{ label: "Total", value: 450000 }], taxNumbers: [{ type: "GSTIN", value: "29AABCI1234A1Z1" }] }, createdAt: new Date().toISOString() },
  { id: 2, fileName: "HDFC_Bank_Statement_Mar2025.pdf", documentType: "bank_statement", status: "processed", extractedData: { transactions: 48 }, gstin: null, pan: null, totalAmount: 2845000, vendorName: "HDFC Bank", invoiceDate: null, fileUrl: null, confidence: 0.98, aiSummary: "Bank statement for March 2025 with 48 transactions.", isDuplicate: false, entities: { vendors: ["HDFC Bank"], amounts: [{ label: "Total Credits", value: 2845000 }] }, createdAt: new Date().toISOString() },
  { id: 3, fileName: "GST_Certificate.pdf", documentType: "gst_certificate", status: "processed", extractedData: { gstin: "29ABCDE1234F1Z5" }, gstin: "29ABCDE1234F1Z5", pan: "ABCDE1234F", totalAmount: null, vendorName: null, invoiceDate: null, fileUrl: null, confidence: 0.99, aiSummary: "GST registration certificate for TechCorp Pvt Ltd.", isDuplicate: false, entities: { taxNumbers: [{ type: "GSTIN", value: "29ABCDE1234F1Z5" }] }, createdAt: new Date().toISOString() },
];

const ANOMALIES = [
  { id: 1, type: "duplicate_transaction", description: "Duplicate payment of ₹45,000 to Sharma Suppliers", severity: "high", amount: 45000, status: "open", detectedAt: new Date().toISOString(), aiExplanation: "Two identical transactions detected within 24 hours." },
  { id: 2, type: "unusual_amount", description: "Marketing expense ₹2.8L — 340% above daily average", severity: "medium", amount: 280000, status: "investigating", detectedAt: new Date().toISOString(), aiExplanation: "Single-day marketing spend 3.4x average." },
  { id: 3, type: "missing_documentation", description: "12 invoices above ₹50,000 without purchase orders", severity: "medium", amount: null, status: "open", detectedAt: new Date().toISOString(), aiExplanation: "Control deficiency per ICAI SA 315." },
  { id: 4, type: "timing_anomaly", description: "3 payments processed after business hours totaling ₹1.2L", severity: "high", amount: 120000, status: "open", detectedAt: new Date().toISOString(), aiExplanation: "Transactions between 11 PM and 2 AM — red flag." },
  { id: 5, type: "round_tripping", description: "Funds transferred and returned within 48 hours — ₹5L", severity: "critical", amount: 500000, status: "investigating", detectedAt: new Date().toISOString(), aiExplanation: "Classic round-tripping pattern. High risk under PMLA 2002." },
];

const CONVERSATIONS = [];
const REPORTS = [];

module.exports = {
  hashPassword, MOCK_ORG, MOCK_USER, FILINGS, TDS_ENTRIES, GST_RETURNS,
  GST_INVOICES, JOURNAL_ENTRIES, INVOICES, COMPLIANCE_TASKS, DOCUMENTS,
  ANOMALIES, CONVERSATIONS, REPORTS
};
