import { useGetComplianceTasks, useGetComplianceSummary, useUpdateComplianceTask, getGetComplianceTasksQueryKey, getGetComplianceSummaryQueryKey } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar as CalendarIcon, CheckCircle2, AlertCircle, Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";

export default function CompliancePage() {
  const { data: tasks, isLoading: loadingTasks } = useGetComplianceTasks();
  const { data: summary, isLoading: loadingSummary } = useGetComplianceSummary();
  const updateTask = useUpdateComplianceTask();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", category: "", dueDate: "", priority: "medium" });
  const [saving, setSaving] = useState(false);

  const markComplete = (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    updateTask.mutate(
      { id, data: { status: nextStatus as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetComplianceTasksQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetComplianceSummaryQueryKey() });
          toast({ title: nextStatus === "completed" ? "Task marked complete ✓" : "Task reopened" });
        },
        onError: () => toast({ title: "Failed to update task", variant: "destructive" }),
      }
    );
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title || !newTask.category || !newTask.dueDate) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("ca_token");
      const res = await fetch("/api/compliance/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(newTask),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Task added successfully" });
      setAddOpen(false);
      setNewTask({ title: "", category: "", dueDate: "", priority: "medium" });
      queryClient.invalidateQueries({ queryKey: getGetComplianceTasksQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetComplianceSummaryQueryKey() });
    } catch {
      toast({ title: "Failed to add task", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical': return <Badge className="bg-red-500 text-white">Critical</Badge>;
      case 'high': return <Badge variant="destructive">High</Badge>;
      case 'medium': return <Badge variant="outline" className="text-amber-600 border-amber-600">Medium</Badge>;
      case 'low': return <Badge variant="secondary">Low</Badge>;
      default: return <Badge>{priority}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'overdue': return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'in_progress': return <Clock className="w-5 h-5 text-blue-500" />;
      default: return <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />;
    }
  };

  const today = new Date();
  const getDaysLeft = (dueDate: string) => {
    const due = new Date(dueDate);
    return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compliance Manager</h1>
          <p className="text-muted-foreground">Track all statutory deadlines and regulatory requirements.</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Add Task</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Compliance Task</DialogTitle></DialogHeader>
            <form onSubmit={handleAddTask} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Task Title</Label>
                <Input placeholder="e.g. GSTR-1 Filing June 2025" value={newTask.title}
                  onChange={(e) => setNewTask(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={newTask.category} onValueChange={(v) => setNewTask(p => ({ ...p, category: v }))} required>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {["gst", "income_tax", "tds", "roc", "mca", "payroll", "other"].map(c => (
                        <SelectItem key={c} value={c}>{c.replace("_", " ").toUpperCase()}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={newTask.priority} onValueChange={(v) => setNewTask(p => ({ ...p, priority: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["low", "medium", "high", "critical"].map(p => (
                        <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input type="date" value={newTask.dueDate}
                  onChange={(e) => setNewTask(p => ({ ...p, dueDate: e.target.value }))} required />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Adding..." : "Add Task"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Compliance Score</CardDescription>
            <CardTitle className="text-3xl text-primary">
              {loadingSummary ? <Skeleton className="h-8 w-16" /> : `${summary?.complianceScore ?? 0}%`}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Tasks</CardDescription>
            <CardTitle className="text-3xl">
              {loadingSummary ? <Skeleton className="h-8 w-16" /> : summary?.pendingCount ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className={(summary?.overdueCount ?? 0) > 0 ? "border-red-500/50 bg-red-500/5" : ""}>
          <CardHeader className="pb-2">
            <CardDescription>Overdue</CardDescription>
            <CardTitle className="text-3xl text-red-500">
              {loadingSummary ? <Skeleton className="h-8 w-16" /> : summary?.overdueCount ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completed This Month</CardDescription>
            <CardTitle className="text-3xl text-green-600">
              {loadingSummary ? <Skeleton className="h-8 w-16" /> : summary?.completedThisMonth ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Task List</CardTitle>
            <CardDescription>Click the circle icon to mark tasks as complete</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingTasks ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {tasks?.map((task) => {
                  const daysLeft = getDaysLeft(task.dueDate);
                  const isOverdue = daysLeft < 0 && task.status !== "completed";
                  const isDueSoon = daysLeft >= 0 && daysLeft <= 7 && task.status !== "completed";
                  return (
                    <div
                      key={task.id}
                      className={`flex gap-4 p-4 border rounded-lg transition-colors ${
                        isOverdue ? "border-red-500/30 bg-red-500/5" :
                        isDueSoon ? "border-amber-500/30 bg-amber-500/5" :
                        "hover:bg-muted/50"
                      }`}
                    >
                      <button
                        className="pt-1 shrink-0 cursor-pointer"
                        onClick={() => markComplete(task.id, task.status)}
                        title={task.status === "completed" ? "Mark as pending" : "Mark as complete"}
                      >
                        {getStatusIcon(isOverdue ? "overdue" : task.status)}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className={`font-semibold truncate ${task.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                            {task.title}
                          </h4>
                          <div className="flex gap-2 shrink-0">
                            {getPriorityBadge(task.priority)}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-xs flex-wrap">
                          <Badge variant="outline" className="uppercase text-xs">{task.category.replace(/_/g, ' ')}</Badge>
                          <span className={`flex items-center gap-1 ${isOverdue ? 'text-red-500 font-bold' : isDueSoon ? 'text-amber-600 font-medium' : 'text-muted-foreground'}`}>
                            <CalendarIcon className="w-3 h-3" />
                            {isOverdue ? `${Math.abs(daysLeft)} days overdue` : daysLeft === 0 ? "Due today!" : `${daysLeft} days left`}
                            {" "}— {formatDate(task.dueDate)}
                          </span>
                          {task.penalty && (
                            <span className="text-red-500/80 hidden sm:inline-block">⚠ {task.penalty}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {tasks?.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">No tasks — click Add Task to create one</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By Category</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingSummary ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="space-y-6">
                {summary?.byCategory?.map((cat, i) => {
                  const total = (cat.pending || 0) + (cat.completed || 0);
                  const pct = total > 0 ? Math.round(((cat.completed || 0) / total) * 100) : 0;
                  return (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium uppercase">{cat.category?.replace(/_/g, ' ')}</span>
                        <span className="text-muted-foreground">{cat.completed}/{total}</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
