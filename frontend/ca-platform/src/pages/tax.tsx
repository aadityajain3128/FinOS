import { useState, useEffect } from "react";
import {
  useGetTaxFilings, useGetTaxSummary, useGetTdsEntries,
  useCreateTaxFiling, useCreateTdsEntry,
  getGetTaxFilingsQueryKey, getGetTdsEntriesQueryKey
} from "@workspace/api-client-react";
import { formatINR, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Lightbulb, AlertCircle, CheckCircle2, Plus, Brain, TrendingUp, Clock, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

type TaxIntelligence = {
  readinessScore: number;
  readinessGrade: string;
  readinessChecks: { check: string; status: string; impact: string }[];
  forecast: { month: string; incomeTax: number; gst: number; total: number }[];
  alerts: {
    id: number; type: string; title: string; description: string;
    severity: string; dueDate: string | null; daysLeft: number | null; action: string;
  }[];
  summary: { estimatedAnnualLiability: number; paidToDate: number; remaining: number; pendingTdsDeposit: number; effectiveRate: number };
};

export default function TaxPage() {
  const { data: filings, isLoading: loadingFilings } = useGetTaxFilings();
  const { data: summary, isLoading: loadingSummary } = useGetTaxSummary();
  const { data: tds, isLoading: loadingTds } = useGetTdsEntries();
  const createFiling = useCreateTaxFiling();
  const createTds = useCreateTdsEntry();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filingOpen, setFilingOpen] = useState(false);
  const [tdsOpen, setTdsOpen] = useState(false);
  const [filing, setFiling] = useState({ filingType: "", financialYear: "2024-25", grossIncome: "" });
  const [tdsEntry, setTdsEntry] = useState({ section: "", payeeName: "", pan: "", amount: "", tdsRate: "10", quarter: "Q1" });
  const [intelligence, setIntelligence] = useState<TaxIntelligence | null>(null);
  const [loadingIntel, setLoadingIntel] = useState(false);

  const loadIntelligence = async () => {
    setLoadingIntel(true);
    try {
      const token = localStorage.getItem("ca_token");
      const res = await fetch("/api/tax/intelligence", { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setIntelligence(await res.json());
    } catch {
      toast({ title: "Failed to load tax intelligence", variant: "destructive" });
    } finally {
      setLoadingIntel(false);
    }
  };

  const handleCreateFiling = (e: React.FormEvent) => {
    e.preventDefault();
    createFiling.mutate(
      { data: { filingType: filing.filingType as any, financialYear: filing.financialYear, grossIncome: filing.grossIncome ? parseFloat(filing.grossIncome) : undefined } },
      {
        onSuccess: () => {
          toast({ title: "Tax filing created" });
          setFilingOpen(false);
          setFiling({ filingType: "", financialYear: "2024-25", grossIncome: "" });
          queryClient.invalidateQueries({ queryKey: getGetTaxFilingsQueryKey() });
        },
        onError: () => toast({ title: "Failed to create filing", variant: "destructive" }),
      }
    );
  };

  const handleCreateTds = (e: React.FormEvent) => {
    e.preventDefault();
    createTds.mutate(
      { data: { section: tdsEntry.section, payeeName: tdsEntry.payeeName, pan: tdsEntry.pan, amount: parseFloat(tdsEntry.amount), tdsRate: parseFloat(tdsEntry.tdsRate), quarter: tdsEntry.quarter } },
      {
        onSuccess: () => {
          toast({ title: "TDS entry added" });
          setTdsOpen(false);
          setTdsEntry({ section: "", payeeName: "", pan: "", amount: "", tdsRate: "10", quarter: "Q1" });
          queryClient.invalidateQueries({ queryKey: getGetTdsEntriesQueryKey() });
        },
        onError: () => toast({ title: "Failed to add TDS entry", variant: "destructive" }),
      }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'filed': case 'acknowledged': return <Badge className="bg-green-500 text-white">{status}</Badge>;
      case 'in_review': return <Badge variant="secondary" className="text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30">{status}</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getAlertColor = (severity: string) => {
    if (severity === "high" || severity === "critical") return "border-red-500/30 bg-red-500/5";
    if (severity === "medium") return "border-amber-500/30 bg-amber-500/5";
    return "border-blue-500/30 bg-blue-500/5";
  };

  const getCheckIcon = (status: string) => {
    if (status === "done") return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    if (status === "pending") return <AlertCircle className="w-4 h-4 text-red-500" />;
    return <Clock className="w-4 h-4 text-amber-500" />;
  };

  const maxForecast = intelligence ? Math.max(...intelligence.forecast.map(f => f.total)) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tax Engine</h1>
        <p className="text-muted-foreground">Direct Tax filing, planning, TDS management, and AI intelligence.</p>
      </div>

      <Tabs defaultValue="filings">
        <TabsList className="flex-wrap">
          <TabsTrigger value="filings">Filings & TDS</TabsTrigger>
          <TabsTrigger value="deductions">Deductions</TabsTrigger>
          <TabsTrigger value="intelligence" onClick={() => !intelligence && loadIntelligence()}>
            <Brain className="w-3.5 h-3.5 mr-1.5" />Tax Intelligence
          </TabsTrigger>
        </TabsList>

        <TabsContent value="filings" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle>Tax Filings</CardTitle>
                <Dialog open={filingOpen} onOpenChange={setFilingOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Filing</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Create Tax Filing</DialogTitle></DialogHeader>
                    <form onSubmit={handleCreateFiling} className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label>ITR Type</Label>
                        <Select value={filing.filingType} onValueChange={(v) => setFiling(p => ({ ...p, filingType: v }))} required>
                          <SelectTrigger><SelectValue placeholder="Select ITR form" /></SelectTrigger>
                          <SelectContent>
                            {["ITR1", "ITR2", "ITR3", "ITR4", "ITR5", "ITR6", "ITR7"].map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Financial Year</Label>
                        <Select value={filing.financialYear} onValueChange={(v) => setFiling(p => ({ ...p, financialYear: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["2024-25", "2023-24", "2022-23", "2021-22"].map(y => (
                              <SelectItem key={y} value={y}>{y}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Gross Income (₹)</Label>
                        <Input type="number" placeholder="e.g. 1500000" value={filing.grossIncome}
                          onChange={(e) => setFiling(p => ({ ...p, grossIncome: e.target.value }))} />
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setFilingOpen(false)}>Cancel</Button>
                        <Button type="submit" disabled={createFiling.isPending || !filing.filingType}>
                          {createFiling.isPending ? "Creating..." : "Create Filing"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {loadingFilings ? <Skeleton className="h-[200px] w-full" /> : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Financial Year</TableHead>
                        <TableHead>AY</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Taxable Income</TableHead>
                        <TableHead className="text-right">Tax Liability</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(filings as any[])?.map((f) => (
                        <TableRow key={f.id}>
                          <TableCell><Badge variant="outline" className="font-mono">{f.filingType}</Badge></TableCell>
                          <TableCell>{f.financialYear}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{f.assessmentYear || "—"}</TableCell>
                          <TableCell>{getStatusBadge(f.status)}</TableCell>
                          <TableCell className="text-right">{f.taxableIncome ? formatINR(f.taxableIncome) : "—"}</TableCell>
                          <TableCell className="text-right font-medium">{f.taxLiability ? formatINR(f.taxLiability) : "—"}</TableCell>
                        </TableRow>
                      ))}
                      {(!filings || (filings as any[]).length === 0) && (
                        <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-sm">No filings — click New Filing</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tax Summary</CardTitle>
                <CardDescription>{(summary as any)?.currentFY || "FY 2024-25"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {loadingSummary ? <Skeleton className="h-[200px] w-full" /> : (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Estimated Liability</span>
                        <span className="font-bold">{formatINR((summary as any)?.estimatedTaxLiability)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Total Deductions</span>
                        <span className="font-medium text-green-600">-{formatINR((summary as any)?.totalDeductions)}</span>
                      </div>
                      <div className="flex justify-between text-sm pt-2 border-t">
                        <span className="font-medium">Effective Rate</span>
                        <span className="font-bold">{(summary as any)?.effectiveRate}%</span>
                      </div>
                    </div>
                    <div className="space-y-3 pt-2 border-t">
                      <h4 className="font-medium flex items-center gap-2 text-sm">
                        <Lightbulb className="w-4 h-4 text-amber-500" />AI Optimization Tips
                      </h4>
                      {(summary as any)?.optimizations?.map((tip: any, idx: number) => (
                        <div key={idx} className="bg-muted p-3 rounded-md border text-sm">
                          <div className="font-medium flex justify-between gap-2">
                            <span className="line-clamp-2">{tip.title}</span>
                            <span className="text-green-600 font-bold whitespace-nowrap shrink-0">Save {formatINR(tip.potentialSaving)}</span>
                          </div>
                          <p className="text-muted-foreground mt-1 text-xs">{tip.action}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>TDS Entries</CardTitle>
                  <CardDescription className="mt-1">Tax Deducted at Source</CardDescription>
                </div>
                <Dialog open={tdsOpen} onOpenChange={setTdsOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><Plus className="w-4 h-4 mr-1" />Add TDS</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add TDS Entry</DialogTitle></DialogHeader>
                    <form onSubmit={handleCreateTds} className="space-y-4 pt-2">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Section</Label>
                          <Select value={tdsEntry.section} onValueChange={(v) => setTdsEntry(p => ({ ...p, section: v }))} required>
                            <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                            <SelectContent>
                              {["194J", "194C", "194I", "194A", "194H", "192B"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Quarter</Label>
                          <Select value={tdsEntry.quarter} onValueChange={(v) => setTdsEntry(p => ({ ...p, quarter: v }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {["Q1", "Q2", "Q3", "Q4"].map(q => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Payee Name</Label>
                        <Input placeholder="e.g. Infosys Ltd" value={tdsEntry.payeeName}
                          onChange={(e) => setTdsEntry(p => ({ ...p, payeeName: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label>PAN (optional)</Label>
                        <Input placeholder="ABCDE1234F" value={tdsEntry.pan}
                          onChange={(e) => setTdsEntry(p => ({ ...p, pan: e.target.value.toUpperCase() }))} maxLength={10} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Amount (₹)</Label>
                          <Input type="number" placeholder="500000" value={tdsEntry.amount}
                            onChange={(e) => setTdsEntry(p => ({ ...p, amount: e.target.value }))} required />
                        </div>
                        <div className="space-y-2">
                          <Label>TDS Rate (%)</Label>
                          <Input type="number" value={tdsEntry.tdsRate}
                            onChange={(e) => setTdsEntry(p => ({ ...p, tdsRate: e.target.value }))} min="0" max="30" step="0.01" required />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setTdsOpen(false)}>Cancel</Button>
                        <Button type="submit" disabled={createTds.isPending || !tdsEntry.section || !tdsEntry.payeeName || !tdsEntry.amount}>
                          {createTds.isPending ? "Adding..." : "Add Entry"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {loadingTds ? <Skeleton className="h-[250px] w-full" /> : (
                  <div className="space-y-3">
                    {(tds as any[])?.map((entry) => (
                      <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{entry.payeeName}</span>
                            <Badge variant="outline" className="text-xs font-mono">{entry.section}</Badge>
                            <Badge variant="secondary" className="text-xs">{entry.quarter}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Base: {formatINR(entry.amount)} × {entry.tdsRate}%
                            {entry.pan && <span className="ml-2 font-mono">{entry.pan}</span>}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold">{formatINR(entry.tdsAmount)}</div>
                          <div className="text-xs mt-1 text-muted-foreground flex items-center justify-end gap-1">
                            {entry.status === 'deposited' || entry.status === 'filed'
                              ? <CheckCircle2 className="w-3 h-3 text-green-500" />
                              : <AlertCircle className="w-3 h-3 text-amber-500" />}
                            {entry.status}
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!tds || (tds as any[]).length === 0) && (
                      <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg text-sm">No TDS entries</div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="deductions">
          <Card>
            <CardHeader>
              <CardTitle>Deduction Analyzer</CardTitle>
              <CardDescription>Section 80 utilization for FY 2024-25</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingSummary ? <Skeleton className="h-[250px] w-full" /> : (
                <div className="space-y-6 max-w-lg">
                  {(summary as any)?.deductions?.map((d: any, idx: number) => {
                    const pct = Math.min(100, Math.round((d.amount / d.maxLimit) * 100));
                    return (
                      <div key={idx} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">
                            Sec {d.section}
                            <span className="text-muted-foreground font-normal ml-1 text-xs">— {d.description}</span>
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {formatINR(d.amount)} / {formatINR(d.maxLimit)}
                          </span>
                        </div>
                        <Progress value={pct} className="h-2" />
                        <p className="text-xs text-muted-foreground">{pct}% utilized</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="intelligence" className="space-y-6">
          {loadingIntel ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : intelligence ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="flex flex-col items-center justify-center p-6 text-center">
                  <CardTitle className="text-sm font-medium text-muted-foreground mb-3">Filing Readiness</CardTitle>
                  <div className="relative flex items-center justify-center w-32 h-32">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="10" fill="transparent" className="text-muted/30" />
                      <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="10" fill="transparent"
                        strokeDasharray={`${2 * Math.PI * 56}`}
                        strokeDashoffset={`${2 * Math.PI * 56 * (1 - intelligence.readinessScore / 100)}`}
                        className={intelligence.readinessScore >= 80 ? "text-green-500" : intelligence.readinessScore >= 60 ? "text-amber-500" : "text-red-500"}
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className={`text-3xl font-bold ${intelligence.readinessScore >= 80 ? "text-green-500" : intelligence.readinessScore >= 60 ? "text-amber-500" : "text-red-500"}`}>
                        {intelligence.readinessScore}
                      </span>
                      <span className="text-xs text-muted-foreground">/100</span>
                    </div>
                  </div>
                  <p className="mt-2 font-semibold">Grade: {intelligence.readinessGrade}</p>
                </Card>

                <Card className="md:col-span-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Readiness Checklist</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2.5">
                      {intelligence.readinessChecks.map((check, i) => (
                        <div key={i} className="flex items-center gap-3">
                          {getCheckIcon(check.status)}
                          <span className="text-sm flex-1">{check.check}</span>
                          <Badge variant="outline" className={`text-xs ${check.impact === "high" ? "border-red-500/50 text-red-500" : check.impact === "medium" ? "border-amber-500/50 text-amber-500" : "border-muted-foreground/50"}`}>
                            {check.impact}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      Tax Alerts & Deadlines
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {intelligence.alerts.map(alert => (
                        <div key={alert.id} className={`p-4 border rounded-lg ${getAlertColor(alert.severity)}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-sm">{alert.title}</div>
                            {alert.daysLeft !== null && (
                              <Badge variant={alert.daysLeft <= 3 ? "destructive" : "outline"} className="text-xs whitespace-nowrap">
                                {alert.daysLeft <= 0 ? "Overdue" : `${alert.daysLeft}d left`}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1.5">{alert.description}</p>
                          <div className="mt-2 text-xs font-medium text-primary flex items-center gap-1">
                            <Lightbulb className="w-3 h-3" />{alert.action}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <TrendingUp className="w-4 h-4 text-blue-500" />
                      Monthly Tax Forecast
                    </CardTitle>
                    <CardDescription>Estimated monthly tax outflows</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {intelligence.forecast.map((f, i) => (
                        <div key={i} className="flex items-center gap-3 text-sm">
                          <span className="w-8 text-muted-foreground font-medium">{f.month}</span>
                          <div className="flex-1">
                            <div className="h-5 bg-muted rounded-sm overflow-hidden">
                              <div
                                className="h-full bg-primary/70 rounded-sm"
                                style={{ width: `${(f.total / maxForecast) * 100}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-xs font-mono w-20 text-right text-muted-foreground">
                            ₹{(f.total / 1000).toFixed(0)}K
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 pt-3 border-t grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-muted-foreground text-xs">Annual Liability</div>
                        <div className="font-bold">{formatINR(intelligence.summary.estimatedAnnualLiability)}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground text-xs">Remaining to Pay</div>
                        <div className="font-bold text-amber-500">{formatINR(intelligence.summary.remaining)}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <Brain className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>Click the Intelligence tab to load AI-powered tax insights</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
