import { useState } from "react";
import { useGetRiskScore, useGetAnomalies, useGetAuditReports } from "@workspace/api-client-react";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetAnomaliesQueryKey, getGetAuditReportsQueryKey } from "@workspace/api-client-react";
import {
  AlertOctagon, ShieldCheck, ShieldAlert, Brain, CheckCircle2,
  AlertTriangle, Lightbulb, TrendingUp, XCircle
} from "lucide-react";

type Finding = {
  id: number; type: string; severity: string; description: string;
  amount: number | null; entries: any[]; recommendation: string;
};

type AnalysisResult = {
  reportId: number; entriesAnalyzed: number; findings: Finding[];
  riskScore: number; aiSummary: string; recommendations: string[];
};

export default function AuditPage() {
  const { data: riskScore, isLoading: loadingRisk } = useGetRiskScore();
  const { data: anomalies, isLoading: loadingAnomalies } = useGetAnomalies();
  const { data: reports, isLoading: loadingReports } = useGetAuditReports();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [runningAnalysis, setRunningAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [resolvingId, setResolvingId] = useState<number | null>(null);

  const getRiskColor = (score: number) => {
    if (score < 30) return "text-green-500";
    if (score < 60) return "text-amber-500";
    return "text-red-500";
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical': return <Badge className="bg-red-600 text-white">Critical</Badge>;
      case 'high': return <Badge variant="destructive">High</Badge>;
      case 'medium': return <Badge variant="outline" className="text-amber-600 border-amber-600">Medium</Badge>;
      case 'low': return <Badge variant="secondary">Low</Badge>;
      default: return <Badge>{severity}</Badge>;
    }
  };

  const runAiAnalysis = async () => {
    setRunningAnalysis(true);
    setAnalysisResult(null);
    try {
      const token = localStorage.getItem("ca_token");
      const res = await fetch("/api/audit/run-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Analysis failed");
      const result: AnalysisResult = await res.json();
      setAnalysisResult(result);
      queryClient.invalidateQueries({ queryKey: getGetAuditReportsQueryKey() });
      toast({ title: "AI Analysis complete", description: `${result.findings.length} findings detected.` });
    } catch {
      toast({ title: "Analysis failed", variant: "destructive" });
    } finally {
      setRunningAnalysis(false);
    }
  };

  const resolveAnomaly = async (id: number) => {
    setResolvingId(id);
    try {
      const token = localStorage.getItem("ca_token");
      const res = await fetch(`/api/audit/anomalies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: "resolved" }),
      });
      if (!res.ok) throw new Error();
      queryClient.invalidateQueries({ queryKey: getGetAnomaliesQueryKey() });
      toast({ title: "Anomaly resolved" });
    } catch {
      toast({ title: "Failed to resolve", variant: "destructive" });
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Engine</h1>
          <p className="text-muted-foreground">AI-powered risk detection and continuous auditing.</p>
        </div>
        <Button onClick={runAiAnalysis} disabled={runningAnalysis} className="flex-shrink-0">
          <Brain className={`w-4 h-4 mr-2 ${runningAnalysis ? "animate-pulse" : ""}`} />
          {runningAnalysis ? "Analyzing..." : "Run AI Analysis"}
        </Button>
      </div>

      {analysisResult && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Brain className="w-4 h-4 text-primary" />
              AI Audit Analysis Results
              <Badge variant="outline" className="ml-auto">{analysisResult.entriesAnalyzed} entries analyzed</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed">{analysisResult.aiSummary}</p>
            {analysisResult.findings.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Findings:</h4>
                {analysisResult.findings.map(f => (
                  <div key={f.id} className="flex items-start gap-3 p-3 bg-background border rounded-md">
                    {getSeverityBadge(f.severity)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium capitalize">{f.type.replace(/_/g, " ")}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{f.description}</p>
                      <p className="text-xs text-primary mt-1 flex items-center gap-1">
                        <Lightbulb className="w-3 h-3" />{f.recommendation}
                      </p>
                    </div>
                    {f.amount && (
                      <span className="text-sm font-mono font-medium whitespace-nowrap">
                        ₹{f.amount.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {analysisResult.findings.length === 0 && (
              <div className="flex items-center gap-2 text-green-500">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-medium">No significant anomalies detected in the analyzed journal entries.</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <CardTitle className="text-lg font-medium text-muted-foreground mb-4">Overall Risk Score</CardTitle>
          {loadingRisk ? (
            <Skeleton className="h-32 w-32 rounded-full" />
          ) : (
            <div className="relative flex items-center justify-center w-40 h-40">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-muted/30" />
                <circle
                  cx="80" cy="80" r="70"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={`${2 * Math.PI * 70}`}
                  strokeDashoffset={`${2 * Math.PI * 70 * (1 - (riskScore?.overall || 0) / 100)}`}
                  className={getRiskColor(riskScore?.overall || 0)}
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className={`text-4xl font-bold ${getRiskColor(riskScore?.overall || 0)}`}>{riskScore?.overall}</span>
                <span className="text-xs text-muted-foreground">/ 100</span>
              </div>
            </div>
          )}
          <p className="mt-4 text-sm font-medium">Grade: {riskScore?.grade || 'N/A'}</p>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Risk by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingRisk ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-full" />)}
              </div>
            ) : (
              <div className="space-y-5">
                {riskScore?.categories?.map((cat: any, i: number) => (
                  <div key={i} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{cat.category}</span>
                        {cat.trend === "worsening" && <TrendingUp className="w-3 h-3 text-red-500 rotate-0" />}
                        {cat.trend === "improving" && <TrendingUp className="w-3 h-3 text-green-500 rotate-180" />}
                      </div>
                      <span className="text-muted-foreground">{cat.issues} issues</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <Progress value={cat.score} className="h-2 flex-1" />
                      <span className={`text-xs font-bold w-8 text-right ${getRiskColor(cat.score)}`}>{cat.score}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-red-500" />
              Detected Anomalies
            </CardTitle>
            <CardDescription>AI-flagged suspicious transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingAnomalies ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="space-y-4">
                {(anomalies as any[])?.map((anomaly) => (
                  <div key={anomaly.id} className={`p-4 border rounded-lg ${anomaly.status === "resolved" ? "opacity-50" : ""}`}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        {getSeverityBadge(anomaly.severity)}
                        <span className="text-xs font-mono text-muted-foreground">{anomaly.type}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatDate(anomaly.detectedAt)}</span>
                    </div>
                    <p className="text-sm mt-2">{anomaly.description}</p>
                    {anomaly.aiExplanation && (
                      <div className="mt-3 p-2.5 bg-muted/50 rounded-md border">
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          <span className="font-medium text-foreground">AI Analysis: </span>
                          {anomaly.aiExplanation}
                        </p>
                      </div>
                    )}
                    {anomaly.amount && (
                      <div className="mt-2 text-sm font-medium">
                        Amount: ₹{anomaly.amount.toLocaleString("en-IN")}
                      </div>
                    )}
                    <div className="mt-3 flex justify-between items-center text-sm">
                      <Badge variant="outline" className="capitalize text-xs">{anomaly.status?.replace('_', ' ')}</Badge>
                      {anomaly.status !== "resolved" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs text-green-600 hover:text-green-700 h-6"
                          onClick={() => resolveAnomaly(anomaly.id)}
                          disabled={resolvingId === anomaly.id}
                        >
                          {resolvingId === anomaly.id ? "Resolving..." : <><CheckCircle2 className="w-3 h-3 mr-1" />Mark Resolved</>}
                        </Button>
                      )}
                      {anomaly.status === "resolved" && (
                        <span className="text-xs text-green-500 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />Resolved
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {(!anomalies || (anomalies as any[]).length === 0) && (
                  <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                    <ShieldCheck className="w-12 h-12 text-green-500/50 mb-3" />
                    <p>No anomalies detected</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audit Reports</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingReports ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Findings</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(reports as any[])?.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>
                        <div className="font-medium text-sm">{report.title}</div>
                        <div className="text-xs text-muted-foreground capitalize">{report.status}</div>
                      </TableCell>
                      <TableCell className="text-sm">{report.period}</TableCell>
                      <TableCell>
                        {report.riskLevel === 'critical' || report.riskLevel === 'high' ?
                          <span className="text-red-500 font-medium capitalize flex items-center gap-1 text-sm">
                            <ShieldAlert className="w-3 h-3" />{report.riskLevel}
                          </span> :
                          <span className="capitalize text-sm">{report.riskLevel}</span>
                        }
                      </TableCell>
                      <TableCell className="font-mono text-sm">{report.findings}</TableCell>
                    </TableRow>
                  ))}
                  {(!reports || (reports as any[]).length === 0) && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-6 text-muted-foreground text-sm">No reports generated</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
