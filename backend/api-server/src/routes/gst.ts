import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

let GST_RETURNS: any[] = [
  { id: 1, returnType: "GSTR3B", taxPeriod: "May 2025", gstin: "29ABCDE1234F1Z5", status: "filed", totalTaxableValue: 2800000, totalIgst: 0, totalCgst: 252000, totalSgst: 252000, itcClaimed: 180000, dueDate: "2025-06-20", filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 2, returnType: "GSTR1", taxPeriod: "May 2025", gstin: "29ABCDE1234F1Z5", status: "filed", totalTaxableValue: 2800000, totalIgst: 0, totalCgst: 252000, totalSgst: 252000, itcClaimed: null, dueDate: "2025-06-11", filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 3, returnType: "GSTR3B", taxPeriod: "Apr 2025", gstin: "29ABCDE1234F1Z5", status: "filed", totalTaxableValue: 2350000, totalIgst: 0, totalCgst: 211500, totalSgst: 211500, itcClaimed: 145000, dueDate: "2025-05-20", filedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  { id: 4, returnType: "GSTR9", taxPeriod: "FY 2024-25", gstin: "29ABCDE1234F1Z5", status: "ready", totalTaxableValue: 28500000, totalIgst: 0, totalCgst: 2565000, totalSgst: 2565000, itcClaimed: 1800000, dueDate: "2025-12-31", filedAt: null, createdAt: new Date().toISOString() },
];
let GST_INVOICES: any[] = [
  { id: 1, invoiceNumber: "INV-2025-001", partyName: "Infosys Ltd", partyGstin: "29AABCI1234A1Z1", invoiceDate: "2025-05-02", taxableValue: 1200000, igst: 0, cgst: 108000, sgst: 108000, invoiceType: "B2B", createdAt: new Date().toISOString() },
  { id: 2, invoiceNumber: "INV-2025-002", partyName: "Wipro Technologies", partyGstin: "29AAACW0935J1ZB", invoiceDate: "2025-05-08", taxableValue: 850000, igst: 0, cgst: 76500, sgst: 76500, invoiceType: "B2B", createdAt: new Date().toISOString() },
  { id: 3, invoiceNumber: "INV-2025-003", partyName: "TCS", partyGstin: "27AAACT2727Q1ZA", invoiceDate: "2025-05-15", taxableValue: 680000, igst: 122400, cgst: 0, sgst: 0, invoiceType: "B2B", createdAt: new Date().toISOString() },
];
let nextReturnId = 5;
let nextInvoiceId = 4;

router.get("/gst/returns", requireAuth, async (_req, res) => {
  res.json(GST_RETURNS.map(r => ({ ...r, totalGst: (r.totalIgst || 0) + (r.totalCgst || 0) + (r.totalSgst || 0) })));
});

router.post("/gst/returns", requireAuth, async (req, res) => {
  const { returnType, taxPeriod, gstin, totalTaxableValue, totalIgst, totalCgst, totalSgst } = req.body;
  const r = { id: nextReturnId++, returnType, taxPeriod, gstin: gstin || "29ABCDE1234F1Z5", status: "draft", totalTaxableValue: totalTaxableValue || null, totalIgst: totalIgst || 0, totalCgst: totalCgst || 0, totalSgst: totalSgst || 0, itcClaimed: null, dueDate: null, filedAt: null, createdAt: new Date().toISOString() };
  GST_RETURNS.unshift(r);
  res.status(201).json(r);
});

router.get("/gst/returns/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const r = GST_RETURNS.find(x => x.id === id);
  if (!r) { res.status(404).json({ error: "Not found" }); return; }
  res.json(r);
});

router.patch("/gst/returns/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = GST_RETURNS.findIndex(x => x.id === id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  Object.assign(GST_RETURNS[idx], req.body);
  if (req.body.status === "filed") GST_RETURNS[idx].filedAt = new Date().toISOString();
  res.json(GST_RETURNS[idx]);
});

router.get("/gst/summary", requireAuth, async (_req, res) => {
  const pending = GST_RETURNS.filter(r => r.status === "draft" || r.status === "ready");
  res.json({ gstin: "29ABCDE1234F1Z5", itcBalance: 45230, liabilityThisMonth: 128000, paidThisMonth: 82770, mismatches: 3, pendingReturns: pending.map(r => ({ returnType: r.returnType, taxPeriod: r.taxPeriod, dueDate: r.dueDate || "2025-06-20" })) });
});

router.get("/gst/invoices", requireAuth, async (_req, res) => {
  res.json(GST_INVOICES.map(i => ({ ...i, totalGst: (i.igst || 0) + (i.cgst || 0) + (i.sgst || 0) })));
});

router.post("/gst/invoices", requireAuth, async (req, res) => {
  const { invoiceNumber, partyName, partyGstin, invoiceDate, taxableValue, igst, cgst, sgst, invoiceType } = req.body;
  const inv = { id: nextInvoiceId++, invoiceNumber, partyName, partyGstin, invoiceDate, taxableValue: taxableValue || 0, igst: igst || 0, cgst: cgst || 0, sgst: sgst || 0, totalGst: (igst || 0) + (cgst || 0) + (sgst || 0), invoiceType: invoiceType || "B2B", createdAt: new Date().toISOString() };
  GST_INVOICES.unshift(inv);
  res.status(201).json(inv);
});

export default router;
