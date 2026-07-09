import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

let DOCUMENTS: any[] = [
  { id: 1, fileName: "Infosys_Invoice_Apr2025.pdf", documentType: "invoice", status: "processed", extractedData: { lineItems: 3, taxRate: "18%" }, gstin: "29AABCI1234A1Z1", pan: null, totalAmount: 450000, vendorName: "Infosys Limited", invoiceDate: "2025-04-05", fileUrl: null, confidence: 0.94, aiSummary: "B2B invoice from Infosys Limited for professional services amounting to ₹4.5L including 18% GST.", isDuplicate: false, entities: { vendors: ["Infosys Limited"], amounts: [{ label: "Total", value: 450000 }], taxNumbers: [{ type: "GSTIN", value: "29AABCI1234A1Z1" }] }, createdAt: new Date().toISOString() },
  { id: 2, fileName: "HDFC_Bank_Statement_Mar2025.pdf", documentType: "bank_statement", status: "processed", extractedData: { transactions: 48 }, gstin: null, pan: null, totalAmount: 2845000, vendorName: "HDFC Bank", invoiceDate: null, fileUrl: null, confidence: 0.98, aiSummary: "Bank statement for March 2025 with 48 transactions.", isDuplicate: false, entities: { vendors: ["HDFC Bank"], amounts: [{ label: "Total Credits", value: 2845000 }] }, createdAt: new Date().toISOString() },
  { id: 3, fileName: "GST_Certificate.pdf", documentType: "gst_certificate", status: "processed", extractedData: { gstin: "29ABCDE1234F1Z5" }, gstin: "29ABCDE1234F1Z5", pan: "ABCDE1234F", totalAmount: null, vendorName: null, invoiceDate: null, fileUrl: null, confidence: 0.99, aiSummary: "GST registration certificate for TechCorp Pvt Ltd.", isDuplicate: false, entities: { taxNumbers: [{ type: "GSTIN", value: "29ABCDE1234F1Z5" }] }, createdAt: new Date().toISOString() },
  { id: 4, fileName: "Sharma_Suppliers_Receipt.jpg", documentType: "receipt", status: "processing", extractedData: null, gstin: null, pan: null, totalAmount: null, vendorName: null, invoiceDate: null, fileUrl: null, confidence: null, aiSummary: null, isDuplicate: false, entities: null, createdAt: new Date().toISOString() },
  { id: 5, fileName: "TCS_Invoice_Mar2025.pdf", documentType: "invoice", status: "processed", extractedData: { lineItems: 2, taxRate: "18%" }, gstin: "29AABCT1234A1Z5", pan: null, totalAmount: 680000, vendorName: "TCS Ltd", invoiceDate: "2025-03-15", fileUrl: null, confidence: 0.91, aiSummary: "B2B invoice from TCS Ltd for development services ₹6.8L including 18% GST.", isDuplicate: false, entities: { vendors: ["TCS Ltd"], amounts: [{ label: "Total", value: 680000 }] }, createdAt: new Date().toISOString() },
];
let nextDocId = 6;

router.get("/documents", requireAuth, async (_req, res) => {
  res.json([...DOCUMENTS].reverse());
});

router.post("/documents", requireAuth, async (req, res) => {
  const { fileName, documentType, fileUrl } = req.body;
  const doc: any = { id: nextDocId++, fileName, documentType, status: "uploaded", extractedData: null, gstin: null, pan: null, totalAmount: null, vendorName: null, invoiceDate: null, fileUrl: fileUrl || null, confidence: null, aiSummary: null, isDuplicate: false, entities: null, createdAt: new Date().toISOString() };
  DOCUMENTS.push(doc);
  setTimeout(() => {
    const idx = DOCUMENTS.findIndex(d => d.id === doc.id);
    if (idx !== -1) {
      DOCUMENTS[idx].status = "processed";
      DOCUMENTS[idx].confidence = 0.87;
      DOCUMENTS[idx].vendorName = fileName.split(/[_\-]/)[0] || "Unknown";
      DOCUMENTS[idx].aiSummary = `${documentType.replace(/_/g, " ")} document processed successfully.`;
      DOCUMENTS[idx].entities = { vendors: [DOCUMENTS[idx].vendorName], amounts: [], taxNumbers: [] };
    }
  }, 2000);
  res.status(201).json(doc);
});

router.get("/documents/stats", requireAuth, async (_req, res) => {
  const processed = DOCUMENTS.filter(d => d.status === "processed").length;
  const processing = DOCUMENTS.filter(d => d.status === "processing" || d.status === "uploaded").length;
  const failed = DOCUMENTS.filter(d => d.status === "failed").length;
  const totalExtracted = DOCUMENTS.reduce((s, d) => s + (d.totalAmount || 0), 0);
  const duplicates = DOCUMENTS.filter(d => d.isDuplicate).length;
  const typeMap: Record<string, number> = {};
  DOCUMENTS.forEach(d => { typeMap[d.documentType] = (typeMap[d.documentType] || 0) + 1; });
  res.json({ totalDocuments: DOCUMENTS.length, processed, processing, failed, duplicates, totalExtractedAmount: totalExtracted, avgConfidence: 0.94, byType: Object.entries(typeMap).map(([type, count]) => ({ type, count })) });
});

router.get("/documents/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const doc = DOCUMENTS.find(x => x.id === id);
  if (!doc) { res.status(404).json({ error: "Not found" }); return; }
  res.json(doc);
});

router.post("/documents/:id/analyze", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = DOCUMENTS.findIndex(x => x.id === id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  const doc = DOCUMENTS[idx];
  const potentialDuplicate = DOCUMENTS.find(d => d.id !== id && d.vendorName && doc.vendorName && d.vendorName.toLowerCase() === doc.vendorName?.toLowerCase() && d.totalAmount && doc.totalAmount && Math.abs(d.totalAmount - doc.totalAmount) < 100);
  const aiSummary = potentialDuplicate
    ? `AI analysis of ${doc.fileName}: ⚠️ DUPLICATE DETECTED: Similar document found (${potentialDuplicate.fileName}) with same vendor and amount.`
    : `AI analysis of ${doc.fileName}: ${doc.documentType?.replace(/_/g, " ")} document. No duplicate detected.`;
  DOCUMENTS[idx] = { ...doc, aiSummary, confidence: 0.92, isDuplicate: !!potentialDuplicate };
  res.json({ id: doc.id, fileName: doc.fileName, aiSummary, entities: doc.entities, confidence: 0.92, isDuplicate: !!potentialDuplicate, duplicateOf: potentialDuplicate ? { id: potentialDuplicate.id, fileName: potentialDuplicate.fileName } : null });
});

router.get("/documents/search", requireAuth, async (req, res) => {
  const { q } = req.query as any;
  const filtered = q ? DOCUMENTS.filter(d => d.fileName.toLowerCase().includes(q.toLowerCase()) || (d.vendorName && d.vendorName.toLowerCase().includes(q.toLowerCase()))) : DOCUMENTS;
  res.json(filtered.map(d => ({ id: d.id, fileName: d.fileName, documentType: d.documentType, status: d.status, vendorName: d.vendorName, totalAmount: d.totalAmount, createdAt: d.createdAt })));
});

export default router;
