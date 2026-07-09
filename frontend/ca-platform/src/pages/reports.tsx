import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart3, TrendingUp, Scale, Waves, Receipt, FileText,
  ShieldCheck, CalendarCheck, Activity, Trash2, Download, Sparkles, ChevronRight
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const REPORT_TYPES = [
  {
    type: "p_and_l",
    title: "Profit & Loss Statement",
    description: "Revenue, expenses, and net profit for the period",
    icon: TrendingUp,
    color: "text-green-500",
    bg: "bg-green-500/10",
    period: "FY 2024-25",
  },
  {
    type: "balance_sheet",
    title: "Balance Sheet",
    description: "Assets, liabilities, and equity snapshot",
    icon: Scale,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    period: "As of date",
  },
  {
    type: "cash_flow",
    title: "Cash Flow Statement",
    description: "Operating, investing, and financing cash flows",
    icon: Waves,
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    period: "FY 2024-25",
  },
  {
    type: "tax_summary",
    title: "Tax Summary Report",
    description: "Income tax computation, advance tax, TDS summary",
    icon: Receipt,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    period: "FY 2024-25",
  },
  {
    type: "gst_summary",
    title: "GST Summary Report",
    description: "Output tax, ITC, net GST payable reconciliation",
    icon: FileText,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
    period: "FY 2024-25",
  },
  {
    type: "audit_report",
    title: "Audit Report",
    description: "Risk findings, compliance status, recommendations",
    icon: ShieldCheck,
    color: "text-red-500",
    bg: "bg-red-500/10",
    period: "FY 2024-25",
  },
  {
    type: "compliance_report",
    title: "Compliance Report",
    description: "All filings status, deadlines, and penalty risks",
    icon: CalendarCheck,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    period: "FY 2024-25",
  },
  {
    type: "business_health",
    title: "Business Health Report",
    description: "KPIs, ratios, strengths, and growth opportunities",
    icon: Activity,
    color: "text-pink-500",
    bg: "bg-pink-500/10",
    period: "FY 2024-25",
  },
];

type GeneratedReport = {
  id: number;
  reportType: string;
  title: string;
  period: string;
  status: string;
  aiSummary: string | null;
  content: any;
  createdAt: string;
};

export default function ReportsPage() {
  const { toast } = useToast();
  const [reports, setReports] = useState<GeneratedReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [generatingType, setGeneratingType] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<GeneratedReport | null>(null);
  const [loaded, setLoaded] = useState(false);

  const token = () => localStorage.getItem("ca_token");

  const loadReports = async () => {
    if (loaded) return;
    setLoadingReports(true);
    try {
      const res = await fetch("/api/reports", {
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (res.ok) setReports(await res.json());
      setLoaded(true);
    } catch {
      toast({ title: "Failed to load reports", variant: "destructive" });
    } finally {
      setLoadingReports(false);
    }
  };

  if (!loaded) loadReports();

  const generateReport = async (type: string) => {
    setGeneratingType(type);
    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ reportType: type }),
      });
      if (!res.ok) throw new Error("Failed");
      const report: GeneratedReport = await res.json();
      setReports(prev => [report, ...prev]);
      setSelectedReport(report);
      toast({ title: "Report generated", description: `${report.title} ready with AI insights.` });
    } catch {
      toast({ title: "Generation failed", variant: "destructive" });
    } finally {
      setGeneratingType(null);
    }
  };

  const deleteReport = async (id: number) => {
    try {
      await fetch(`/api/reports/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}` },
      });
      setReports(prev => prev.filter(r => r.id !== id));
      toast({ title: "Report deleted" });
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "completed") return <Badge className="bg-green-500 text-white text-xs">Ready</Badge>;
    if (status === "generating") return <Badge variant="secondary" className="text-xs">Generating...</Badge>;
    return <Badge variant="destructive" className="text-xs">Failed</Badge>;
  };

  const typeInfo = (type: string) => REPORT_TYPES.find(r => r.type === type);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reporting Engine</h1>
        <p className="text-muted-foreground">Generate AI-powered financial reports with intelligent analysis.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {REPORT_TYPES.map((rt) => {
          const Icon = rt.icon;
          const isGenerating = generatingType === rt.type;
          return (
            <Card key={rt.type} className="hover:shadow-md transition-shadow cursor-pointer group">
              <CardContent className="p-5 flex flex-col gap-3">
                <div className={`w-10 h-10 rounded-lg ${rt.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${rt.color}`} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-sm leading-tight">{rt.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{rt.description}</p>
                </div>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => generateReport(rt.type)}
                  disabled={isGenerating || generatingType !== null}
                >
                  {isGenerating ? (
                    <>
                      <Sparkles className="w-3 h-3 mr-1 animate-pulse" />Generating...
                    </>
                  ) : (
                    <>Generate<ChevronRight className="w-3 h-3 ml-1" /></>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Generated Reports
          </CardTitle>
          <CardDescription>Click a report to view AI insights and details</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingReports ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
              <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No reports yet</p>
              <p className="text-sm mt-1">Click any report type above to generate your first report</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reports.map(r => {
                const info = typeInfo(r.reportType);
                const Icon = info?.icon || BarChart3;
                return (
                  <div
                    key={r.id}
                    className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => setSelectedReport(r)}
                  >
                    <div className={`w-9 h-9 rounded-lg ${info?.bg || "bg-muted"} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-4 h-4 ${info?.color || "text-muted-foreground"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{r.title}</span>
                        {getStatusBadge(r.status)}
                      </div>
                      <p className="text-xs text-muted-foreground">{r.period} • Generated {formatDate(r.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8"
                        onClick={(e) => { e.stopPropagation(); deleteReport(r.id); }}>
                        <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Download className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedReport && (() => {
                const info = typeInfo(selectedReport.reportType);
                const Icon = info?.icon || BarChart3;
                return (
                  <>
                    <div className={`w-7 h-7 rounded-md ${info?.bg} flex items-center justify-center`}>
                      <Icon className={`w-4 h-4 ${info?.color}`} />
                    </div>
                    {selectedReport.title}
                  </>
                );
              })()}
            </DialogTitle>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-5 pt-2">
              {selectedReport.aiSummary && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-sm">AI Insights</span>
                  </div>
                  <p className="text-sm leading-relaxed">{selectedReport.aiSummary}</p>
                </div>
              )}

              {selectedReport.content && selectedReport.reportType === "p_and_l" && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide border-b pb-2 mb-2">Revenue</h4>
                    {selectedReport.content.revenue?.map((item: any, i: number) => (
                      <div key={i} className="flex justify-between py-1.5 text-sm">
                        <span>{item.label}</span>
                        <span className="font-medium text-green-600">₹{item.amount?.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide border-b pb-2 mb-2">Expenses</h4>
                    {selectedReport.content.expenses?.map((item: any, i: number) => (
                      <div key={i} className="flex justify-between py-1.5 text-sm">
                        <span className="text-muted-foreground">{item.label}</span>
                        <span>₹{item.amount?.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between pt-3 border-t-2 font-bold text-base">
                    <span>Net Profit</span>
                    <span className={selectedReport.content.netProfit >= 0 ? "text-green-600" : "text-red-600"}>
                      ₹{selectedReport.content.netProfit?.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              )}

              {selectedReport.content && selectedReport.reportType === "business_health" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="text-4xl font-bold">{selectedReport.content.score}</div>
                    <div>
                      <div className="text-xl font-semibold">{selectedReport.content.grade}</div>
                      <div className="text-sm text-muted-foreground">Business Health Score</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedReport.content.kpis?.map((kpi: any, i: number) => (
                      <div key={i} className={`p-3 rounded-lg border text-sm ${kpi.status === "good" ? "border-green-500/30 bg-green-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
                        <div className="text-muted-foreground text-xs">{kpi.label}</div>
                        <div className="font-bold mt-1">{kpi.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSelectedReport(null)}>Close</Button>
            <Button>
              <Download className="w-4 h-4 mr-2" />Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
