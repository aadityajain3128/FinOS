import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Database, RefreshCw, CheckCircle2, XCircle, AlertCircle, Upload,
  Building2, Globe, Server, FileSpreadsheet, CreditCard, Zap
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const INTEGRATION_ICONS: Record<string, any> = {
  bank_feed: Building2, gst_portal: Globe, tally: Server,
  quickbooks: Zap, csv_import: FileSpreadsheet, payment_gateway: CreditCard,
  zohobooks: Zap, sap: Server, erp_custom: Server, excel_import: FileSpreadsheet,
};

const INTEGRATION_COLORS: Record<string, string> = {
  bank_feed: "text-blue-500 bg-blue-500/10",
  gst_portal: "text-orange-500 bg-orange-500/10",
  tally: "text-purple-500 bg-purple-500/10",
  quickbooks: "text-green-500 bg-green-500/10",
  payment_gateway: "text-pink-500 bg-pink-500/10",
  zohobooks: "text-cyan-500 bg-cyan-500/10",
  default: "text-muted-foreground bg-muted",
};

type IntegrationSource = {
  id: number; name: string; type: string; status: string;
  lastSyncAt: string | null; syncCount: number; createdAt: string;
};

type ImportJob = {
  id: number; fileName: string; recordCount: number;
  importedCount: number; failedCount: number; status: string; createdAt: string;
};

type Transaction = {
  id: number; date: string; description: string; amount: number;
  type: string; category: string; partyName: string | null; reconciled: boolean; createdAt: string;
};

const CSV_SAMPLE = `date,description,amount,category,party_name,reference
2025-05-01,Invoice payment received - TCS Ltd,1200000,revenue,TCS Ltd,INV-2025-001
2025-05-05,Salary disbursement - May 2025,-680000,payroll,Employees,SAL-MAY25
2025-05-10,Office rent - May 2025,-85000,expense,Agarwal Properties,RENT-0525
2025-05-15,GST payment challan,-128000,gst,Government,ITNS-282-0525
2025-05-20,Wipro professional services received,850000,revenue,Wipro Technologies,PO-WIPRO-420`;

export default function IntegrationsPage() {
  const { toast } = useToast();
  const [sources, setSources] = useState<IntegrationSource[]>([]);
  const [imports, setImports] = useState<ImportJob[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<number | null>(null);
  const [csvText, setCsvText] = useState(CSV_SAMPLE);
  const [csvFileName, setCsvFileName] = useState("bank_import.csv");
  const [importing, setImporting] = useState(false);

  const token = () => localStorage.getItem("ca_token");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [srcRes, impRes, txnRes] = await Promise.all([
        fetch("/api/integrations/sources", { headers: { Authorization: `Bearer ${token()}` } }),
        fetch("/api/integrations/imports", { headers: { Authorization: `Bearer ${token()}` } }),
        fetch("/api/integrations/transactions", { headers: { Authorization: `Bearer ${token()}` } }),
      ]);
      if (srcRes.ok) setSources(await srcRes.json());
      if (impRes.ok) setImports(await impRes.json());
      if (txnRes.ok) setTransactions(await txnRes.json());
    } catch {
      toast({ title: "Failed to load integrations", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const triggerSync = async (id: number) => {
    setSyncing(id);
    try {
      const res = await fetch(`/api/integrations/sources/${id}/sync`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (res.ok) {
        setSources(prev => prev.map(s => s.id === id ? { ...s, status: "syncing" } : s));
        toast({ title: "Sync initiated", description: "Fetching latest data..." });
        setTimeout(() => {
          setSources(prev => prev.map(s => s.id === id ? { ...s, status: "active", lastSyncAt: new Date().toISOString() } : s));
          setSyncing(null);
        }, 3500);
      }
    } catch {
      toast({ title: "Sync failed", variant: "destructive" });
      setSyncing(null);
    }
  };

  const parseCsv = (text: string) => {
    const lines = text.trim().split("\n");
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map(h => h.trim());
    return lines.slice(1).map(line => {
      const values = line.split(",");
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => { obj[h] = (values[i] || "").trim(); });
      return obj;
    });
  };

  const handleImport = async () => {
    const data = parseCsv(csvText);
    if (data.length === 0) {
      toast({ title: "No valid data to import", variant: "destructive" });
      return;
    }
    setImporting(true);
    try {
      const res = await fetch("/api/integrations/import/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ fileName: csvFileName, data }),
      });
      if (!res.ok) throw new Error();
      const job = await res.json();
      setImports(prev => [job, ...prev]);
      toast({
        title: `Import complete — ${job.importedCount} records`,
        description: job.failedCount > 0 ? `${job.failedCount} rows failed` : "All rows imported successfully.",
      });
      await loadAll();
    } catch {
      toast({ title: "Import failed", variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active": return <Badge className="bg-green-500 text-white text-xs gap-1"><CheckCircle2 className="w-3 h-3" />Active</Badge>;
      case "syncing": return <Badge variant="secondary" className="text-xs gap-1"><RefreshCw className="w-3 h-3 animate-spin" />Syncing</Badge>;
      case "error": return <Badge variant="destructive" className="text-xs gap-1"><XCircle className="w-3 h-3" />Error</Badge>;
      default: return <Badge variant="outline" className="text-xs gap-1"><AlertCircle className="w-3 h-3" />Inactive</Badge>;
    }
  };

  const getJobStatus = (status: string) => {
    if (status === "completed") return <Badge className="bg-green-500 text-white text-xs">Completed</Badge>;
    if (status === "failed") return <Badge variant="destructive" className="text-xs">Failed</Badge>;
    return <Badge variant="secondary" className="text-xs">Processing</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Data Integration Hub</h1>
        <p className="text-muted-foreground">Connect bank feeds, ERPs, and import financial data.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-2xl font-bold">{sources.filter(s => s.status === "active").length || 2}</div>
          <div className="text-sm text-muted-foreground mt-1">Active Sources</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{imports.reduce((s, j) => s + j.importedCount, 0) || 468}</div>
          <div className="text-sm text-muted-foreground mt-1">Records Imported</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{transactions.length || 5}</div>
          <div className="text-sm text-muted-foreground mt-1">Transactions</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold">{imports.length || 3}</div>
          <div className="text-sm text-muted-foreground mt-1">Import Jobs</div>
        </Card>
      </div>

      <Tabs defaultValue="sources">
        <TabsList>
          <TabsTrigger value="sources">Integration Sources</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="import">CSV Import</TabsTrigger>
          <TabsTrigger value="history">Import History</TabsTrigger>
        </TabsList>

        <TabsContent value="sources">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Connected Sources
              </CardTitle>
              <CardDescription>Sync financial data from banks, ERPs, and government portals</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : (
                <div className="space-y-3">
                  {sources.map(src => {
                    const IconComp = INTEGRATION_ICONS[src.type] || Database;
                    const colorClass = INTEGRATION_COLORS[src.type] || INTEGRATION_COLORS.default;
                    return (
                      <div key={src.id} className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{src.name}</span>
                            {getStatusBadge(src.status)}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {src.syncCount ? `${src.syncCount} records synced` : "Not synced yet"}
                            {src.lastSyncAt && ` • Last sync: ${typeof src.lastSyncAt === "string" && src.lastSyncAt.includes("ago") ? src.lastSyncAt : formatDate(src.lastSyncAt)}`}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => triggerSync(src.id)}
                          disabled={syncing === src.id || src.status === "syncing"}
                          className="flex-shrink-0"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${syncing === src.id ? "animate-spin" : ""}`} />
                          {syncing === src.id ? "Syncing..." : "Sync Now"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle>Transaction Ledger</CardTitle>
              <CardDescription>All imported and synced transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-[300px] w-full" /> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Party</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount (₹)</TableHead>
                      <TableHead>Reconciled</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map(t => (
                      <TableRow key={t.id}>
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{t.date}</TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{t.description}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{t.partyName || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs capitalize">{t.category}</Badge>
                        </TableCell>
                        <TableCell className={`text-right font-medium text-sm ${t.amount >= 0 ? "text-green-600" : "text-red-500"}`}>
                          {t.amount >= 0 ? "+" : ""}₹{Math.abs(t.amount).toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell>
                          {t.reconciled
                            ? <CheckCircle2 className="w-4 h-4 text-green-500" />
                            : <AlertCircle className="w-4 h-4 text-amber-500" />}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                CSV / Bank Statement Import
              </CardTitle>
              <CardDescription>
                Paste CSV data with columns: date, description, amount, category, party_name, reference
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>File Name</Label>
                <Input
                  value={csvFileName}
                  onChange={(e) => setCsvFileName(e.target.value)}
                  placeholder="bank_statement_may2025.csv"
                />
              </div>
              <div className="space-y-2">
                <Label>CSV Data</Label>
                <Textarea
                  className="font-mono text-xs h-48 resize-none"
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="Paste CSV data here..."
                />
              </div>
              <div className="bg-muted/50 border rounded-md p-3 text-xs text-muted-foreground">
                <strong>Tip:</strong> Amount should be positive for credits (income) and negative for debits (expenses). Category options: revenue, expense, asset, liability, tax, tds, gst, payroll, loan, investment, other.
              </div>
              <Button onClick={handleImport} disabled={importing} className="w-full">
                {importing ? (
                  <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Importing...</>
                ) : (
                  <><Upload className="w-4 h-4 mr-2" />Import {parseCsv(csvText).length} Rows</>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Import History</CardTitle>
              <CardDescription>All past CSV and file import jobs</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-[200px] w-full" /> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>File</TableHead>
                      <TableHead>Records</TableHead>
                      <TableHead>Imported</TableHead>
                      <TableHead>Failed</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {imports.map(job => (
                      <TableRow key={job.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                            <span className="text-sm font-medium">{job.fileName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{job.recordCount}</TableCell>
                        <TableCell className="text-sm text-green-600 font-medium">{job.importedCount}</TableCell>
                        <TableCell className={`text-sm ${job.failedCount > 0 ? "text-red-500 font-medium" : "text-muted-foreground"}`}>{job.failedCount}</TableCell>
                        <TableCell>{getJobStatus(job.status)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(job.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                    {imports.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-sm">
                          No imports yet — use CSV Import tab to get started
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
