import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

// In-memory stores for conversations and messages
const CONVERSATIONS: any[] = [];
const MESSAGES: Map<number, any[]> = new Map();
let nextConvId = 1;
let nextMsgId = 1;

const MOCK_CONTEXT = {
  totalRevenue: 3180000, overdueInvoices: 1, pendingTds: 1,
  pendingTasks: 5, openAnomalies: 3,
};

const SYSTEM_PROMPTS: Record<string, string> = {
  general: `You are CA.ai, an expert AI Chartered Accountant for India. You have deep knowledge of Indian tax law, GST, TDS, Ind AS standards, and compliance. Give precise, actionable answers with section references. Use Indian Rupee (₹). Mention penalties for non-compliance.`,
  tax: `You are a Senior Tax Consultant at CA.ai specializing in Indian Direct Taxation. Know every section of the Income Tax Act 1961. Calculate tax liability under old and new regime. Handle advance tax, capital gains, TDS/TCS.`,
  gst: `You are a GST Expert at CA.ai. Know all CGST/SGST/IGST provisions. Handle all GST returns: GSTR-1, GSTR-3B, GSTR-9. Input Tax Credit, e-invoicing, e-way bill, refunds.`,
  audit: `You are an Internal Audit Expert at CA.ai. Conduct risk-based internal audits, identify financial fraud patterns, statutory audit requirements under Section 44AB.`,
  accounting: `You are a Senior Accountant at CA.ai. Apply Ind AS and Indian GAAP. Handle double-entry bookkeeping, journal entries, financial statements.`,
  compliance: `You are a Compliance Manager at CA.ai. Track ROC filings: AOC-4, MGT-7. GST return deadlines, TDS filing, advance tax dates. Annual compliance calendar.`,
  advisory: `You are a Business Advisor at CA.ai. Recommend optimal business structures, financial ratio analysis, working capital management, fundraising options.`,
};

const MOCK_REPLIES: Record<string, string[]> = {
  general: [
    "Based on your financial data, I recommend reviewing your TDS compliance status. You have pending TDS entries that need to be deposited to avoid Section 234E late fees of ₹200/day.",
    "Your GST compliance score is at 87%. I suggest filing the pending GSTR-1 and GSTR-3B returns immediately to avoid late fees under Section 47 CGST Act.",
    "Looking at your financials, your current ratio is 2.89 which indicates strong short-term liquidity. However, your profit margin at 5.9% is below the industry average of 12%.",
  ],
  tax: [
    "Under the new tax regime (Section 115BAC), your estimated tax liability for FY 2024-25 is ₹8.88L. Under old regime with deductions of ₹2.25L, it's ₹7.15L. Old regime saves you ₹1.73L.",
    "For Advance Tax Q1 (due June 15), you need to pay 15% of estimated annual liability = ₹1,32,600. Late payment attracts 1% interest per month under Section 234B/C.",
    "Your Section 80C limit of ₹1.5L is fully utilized. Consider NPS (Section 80CCD(1B)) for additional ₹50,000 deduction, saving ₹15,000-₹20,000 in tax.",
  ],
  gst: [
    "Your GSTIN 29ABCDE1234F1Z5 has ITC balance of ₹45,230. Ensure proper reconciliation with GSTR-2B before claiming ITC to avoid notices under Rule 86B.",
    "GSTR-3B for May 2025 is due June 20. Late filing attracts ₹50/day penalty + 18% p.a. interest under Section 50 CGST Act on outstanding tax.",
    "For e-invoicing, if your annual turnover exceeds ₹5 crore, you must generate IRN on the IRP portal for all B2B invoices. Non-compliance attracts ₹10,000 penalty per invoice.",
  ],
  audit: [
    "Based on audit analysis of your journal entries, I've identified 2 high-risk findings: duplicate transactions and high-value payments without dual authorization.",
    "Your internal control risk score is 78/100. Priority: Implement payment authorization matrix for transactions above ₹1L. This addresses 8 control deficiencies.",
    "Round-tripping pattern detected in transactions. This is a high-risk indicator under PMLA 2002 and Income Tax Section 68-69. Immediate forensic review recommended.",
  ],
  accounting: [
    "For the computer equipment purchase of ₹1,45,000: Dr Fixed Assets ₹1,45,000 / Cr Accounts Payable ₹1,45,000. Depreciation under Companies Act: 15% WDV or 6.33% SLM.",
    "Your trial balance shows total debits = credits = ₹66,40,000, confirming arithmetic accuracy. Review accounts receivable of ₹5.8L for overdue collections.",
    "Under Ind AS 115 (Revenue Recognition), service revenue should be recognized over the performance period. Ensure milestone-based invoicing aligns with contract terms.",
  ],
  compliance: [
    "Compliance calendar alert: GSTR-1 (June 11), GSTR-3B (June 20), Advance Tax Q1 (June 15), TDS Q4 deposit (June 30). All critical deadlines within 30 days.",
    "ROC annual return (MGT-7) is due November 29. AOC-4 financial statements due October 30. Start preparation now — late filing penalty is ₹100/day per officer.",
    "Director KYC (DIR-3 KYC) must be filed annually by September 30. Non-filing results in DIN deactivation and ₹5,000 penalty.",
  ],
  advisory: [
    "Your D/E ratio of 0.15 is very healthy. With strong liquidity (current ratio 2.89), you can consider CGTMSE-backed term loan for expansion at 8-10% interest rates.",
    "To improve your profit margin from 5.9% to 12%: (1) Increase billing rates by 8-10%, (2) Reduce payroll costs through automation, (3) Negotiate better vendor terms.",
    "Consider converting to a Private Limited company structure for better funding access, limited liability, and credibility with enterprise clients.",
  ],
};

function getMockReply(agentType: string, userMessage: string): string {
  const replies = MOCK_REPLIES[agentType] || MOCK_REPLIES["general"];
  // Simple keyword matching for more relevant replies
  const msg = userMessage.toLowerCase();
  if (msg.includes("gst") || msg.includes("return")) return MOCK_REPLIES["gst"][Math.floor(Math.random() * MOCK_REPLIES["gst"].length)];
  if (msg.includes("tax") || msg.includes("itr") || msg.includes("tds")) return MOCK_REPLIES["tax"][Math.floor(Math.random() * MOCK_REPLIES["tax"].length)];
  if (msg.includes("audit") || msg.includes("fraud") || msg.includes("anomal")) return MOCK_REPLIES["audit"][Math.floor(Math.random() * MOCK_REPLIES["audit"].length)];
  if (msg.includes("journal") || msg.includes("account") || msg.includes("balance")) return MOCK_REPLIES["accounting"][Math.floor(Math.random() * MOCK_REPLIES["accounting"].length)];
  if (msg.includes("compliance") || msg.includes("roc") || msg.includes("filing")) return MOCK_REPLIES["compliance"][Math.floor(Math.random() * MOCK_REPLIES["compliance"].length)];
  return replies[Math.floor(Math.random() * replies.length)];
}

router.get("/chat/conversations", requireAuth, async (_req, res) => {
  res.json([...CONVERSATIONS].reverse());
});

router.post("/chat/conversations", requireAuth, async (req, res) => {
  const { title, agentType } = req.body;
  const conv = { id: nextConvId++, title: title || "New Conversation", agentType: agentType || "general", messageCount: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  CONVERSATIONS.push(conv);
  MESSAGES.set(conv.id, []);
  res.status(201).json(conv);
});

router.get("/chat/conversations/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const conv = CONVERSATIONS.find(c => c.id === id);
  if (!conv) { res.status(404).json({ error: "Not found" }); return; }
  const messages = MESSAGES.get(id) || [];
  res.json({ ...conv, messages });
});

router.post("/chat/conversations/:id/messages", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const conv = CONVERSATIONS.find(c => c.id === id);
  if (!conv) { res.status(404).json({ error: "Not found" }); return; }
  const { content } = req.body;
  const messages = MESSAGES.get(id) || [];
  const userMsg = { id: nextMsgId++, role: "user", content, citations: [], confidence: null, createdAt: new Date().toISOString() };
  messages.push(userMsg);

  const aiContent = getMockReply(conv.agentType, content);
  const aiMsg = { id: nextMsgId++, role: "assistant", content: aiContent, citations: [], confidence: 0.95, createdAt: new Date().toISOString() };
  messages.push(aiMsg);
  MESSAGES.set(id, messages);

  const convIdx = CONVERSATIONS.findIndex(c => c.id === id);
  if (convIdx !== -1) {
    CONVERSATIONS[convIdx].messageCount = messages.length;
    CONVERSATIONS[convIdx].updatedAt = new Date().toISOString();
  }

  res.json(aiMsg);
});

export default router;
