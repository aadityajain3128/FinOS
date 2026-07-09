import { Router } from "express";
import { requireAuth } from "../lib/auth";

const router = Router();

let COMPLIANCE_TASKS: any[] = [
  { id: 1, title: "GSTR-1 Filing — May 2025", description: null, category: "gst", dueDate: "2025-06-11", status: "pending", priority: "high", penalty: "₹200/day after due date", createdAt: new Date().toISOString() },
  { id: 2, title: "GSTR-3B Filing — May 2025", description: null, category: "gst", dueDate: "2025-06-20", status: "pending", priority: "critical", penalty: "₹50/day + 18% interest", createdAt: new Date().toISOString() },
  { id: 3, title: "TDS Payment Q4", description: null, category: "tds", dueDate: "2025-06-30", status: "pending", priority: "high", penalty: "1.5% interest per month", createdAt: new Date().toISOString() },
  { id: 4, title: "ITR Filing — AY 2025-26", description: null, category: "income_tax", dueDate: "2025-07-31", status: "pending", priority: "critical", penalty: "₹5,000 late fee", createdAt: new Date().toISOString() },
  { id: 5, title: "Advance Tax Q1", description: null, category: "income_tax", dueDate: "2025-06-15", status: "pending", priority: "high", penalty: "1% interest per month", createdAt: new Date().toISOString() },
  { id: 6, title: "ROC Annual Return (MGT-7)", description: null, category: "roc", dueDate: "2025-11-29", status: "pending", priority: "medium", penalty: "₹100/day per officer", createdAt: new Date().toISOString() },
  { id: 7, title: "AOC-4 Financial Statements", description: null, category: "mca", dueDate: "2025-10-30", status: "pending", priority: "medium", penalty: "₹100/day", createdAt: new Date().toISOString() },
  { id: 8, title: "Professional Tax Payment", description: null, category: "payroll", dueDate: "2025-06-30", status: "pending", priority: "medium", penalty: null, createdAt: new Date().toISOString() },
];
let nextTaskId = 9;

router.get("/compliance/tasks", requireAuth, async (_req, res) => {
  res.json([...COMPLIANCE_TASKS].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
});

router.post("/compliance/tasks", requireAuth, async (req, res) => {
  const { title, description, category, dueDate, priority, penalty } = req.body;
  const task = { id: nextTaskId++, title, description, category, dueDate, status: "pending", priority, penalty, createdAt: new Date().toISOString() };
  COMPLIANCE_TASKS.push(task);
  res.status(201).json(task);
});

router.patch("/compliance/tasks/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const idx = COMPLIANCE_TASKS.findIndex(x => x.id === id);
  if (idx === -1) { res.status(404).json({ error: "Not found" }); return; }
  Object.assign(COMPLIANCE_TASKS[idx], req.body);
  res.json(COMPLIANCE_TASKS[idx]);
});

router.get("/compliance/calendar", requireAuth, async (_req, res) => {
  const today = new Date();
  const sorted = [...COMPLIANCE_TASKS].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  res.json(sorted.map(t => {
    const due = new Date(t.dueDate);
    const daysLeft = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    let calStatus: string = "upcoming";
    if (t.status === "completed") calStatus = "completed";
    else if (daysLeft < 0) calStatus = "overdue";
    else if (daysLeft <= 7) calStatus = "due_soon";
    return { id: t.id, title: t.title, category: t.category, dueDate: t.dueDate, daysLeft, status: calStatus, penalty: t.penalty };
  }));
});

router.get("/compliance/summary", requireAuth, async (_req, res) => {
  const tasks = COMPLIANCE_TASKS;
  const completed = tasks.filter(t => t.status === "completed").length;
  const pending = tasks.filter(t => t.status === "pending").length;
  const overdue = tasks.filter(t => t.status === "overdue").length;
  const today = new Date();
  const upcoming = tasks.filter(t => {
    const due = new Date(t.dueDate);
    const daysLeft = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysLeft >= 0 && daysLeft <= 30 && t.status !== "completed";
  }).length;
  const total = tasks.length || 1;
  const complianceScore = Math.round(((completed + pending * 0.5) / total) * 100);
  const categories = ["gst", "income_tax", "tds", "roc", "mca", "payroll", "other"];
  const byCategory = categories.map(cat => ({ category: cat, pending: tasks.filter(t => t.category === cat && t.status !== "completed").length, completed: tasks.filter(t => t.category === cat && t.status === "completed").length })).filter(c => c.pending + c.completed > 0);
  res.json({ completedThisMonth: completed, pendingCount: pending, overdueCount: overdue, complianceScore, upcomingDeadlines: upcoming, byCategory });
});

export default router;
