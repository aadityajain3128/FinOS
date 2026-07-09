import { useState } from "react";
import {
  useGetGstReturns, useGetGstSummary, useGetGstInvoices,
  useCreateGstReturn, useCreateGstInvoice,
  getGetGstReturnsQueryKey, getGetGstInvoicesQueryKey
} from "@workspace/api-client-react";
import { formatINR, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { AlertTriangle, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function GstPage() {
  const { data: returns, isLoading: loadingReturns } = useGetGstReturns();
  const { data: summary, isLoading: loadingSummary } = useGetGstSummary();
  const { data: invoices, isLoading: loadingInvoices } = useGetGstInvoices();
  const createReturn = useCreateGstReturn();
  const createInvoice = useCreateGstInvoice();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [retOpen, setRetOpen] = useState(false);
  const [invOpen, setInvOpen] = useState(false);
  const [ret, setRet] = useState({ returnType: "", taxPeriod: "", totalTaxableValue: "" });
  const [inv, setInv] = useState({
    invoiceNumber: "", partyName: "", partyGstin: "", invoiceDate: "",
    taxableValue: "", cgst: "", sgst: "", igst: "", invoiceType: "B2B"
  });

  const handleCreateReturn = (e: React.FormEvent) => {
    e.preventDefault();
    createReturn.mutate(
      {
        data: {
          returnType: ret.returnType as any,
          taxPeriod: ret.taxPeriod,
          totalTaxableValue: ret.totalTaxableValue ? parseFloat(ret.totalTaxableValue) : undefined,
        }
      },
      {
        onSuccess: () => {
          toast({ title: "GST return created" });
          setRetOpen(false);
          setRet({ returnType: "", taxPeriod: "", totalTaxableValue: "" });
          queryClient.invalidateQueries({ queryKey: getGetGstReturnsQueryKey() });
        },
        onError: () => toast({ title: "Failed to create return", variant: "destructive" }),
      }
    );
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    createInvoice.mutate(
      {
        data: {
          invoiceNumber: inv.invoiceNumber,
          partyName: inv.partyName,
          partyGstin: inv.partyGstin || undefined,
          invoiceDate: inv.invoiceDate,
          taxableValue: parseFloat(inv.taxableValue),
          cgst: inv.cgst ? parseFloat(inv.cgst) : 0,
          sgst: inv.sgst ? parseFloat(inv.sgst) : 0,
          igst: inv.igst ? parseFloat(inv.igst) : 0,
          invoiceType: inv.invoiceType as any,
        }
      },
      {
        onSuccess: () => {
          toast({ title: "GST invoice added" });
          setInvOpen(false);
          setInv({ invoiceNumber: "", partyName: "", partyGstin: "", invoiceDate: "", taxableValue: "", cgst: "", sgst: "", igst: "", invoiceType: "B2B" });
          queryClient.invalidateQueries({ queryKey: getGetGstInvoicesQueryKey() });
        },
        onError: () => toast({ title: "Failed to add invoice", variant: "destructive" }),
      }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'filed': return <Badge className="bg-green-500 text-white">Filed</Badge>;
      case 'ready': return <Badge className="bg-blue-500 text-white">Ready</Badge>;
      case 'late_filed': return <Badge variant="secondary" className="text-red-600 bg-red-100 dark:bg-red-900/30">Late Filed</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">GST Expert</h1>
        <p className="text-muted-foreground">GST returns, ITC matching, and e-invoice management.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Liability This Month</CardDescription>
            <CardTitle className="text-3xl">
              {loadingSummary ? <Skeleton className="h-8 w-28" /> : formatINR(summary?.liabilityThisMonth)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Paid: {formatINR(summary?.paidThisMonth)}</p>
            <p className="text-xs text-muted-foreground mt-1 font-mono">GSTIN: {summary?.gstin || "Not configured"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>ITC Balance Available</CardDescription>
            <CardTitle className="text-3xl text-green-600">
              {loadingSummary ? <Skeleton className="h-8 w-28" /> : formatINR(summary?.itcBalance)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Available for offset against output liability</p>
          </CardContent>
        </Card>

        <Card className={(summary?.mismatches ?? 0) > 0 ? "border-amber-500/50 bg-amber-500/5" : ""}>
          <CardHeader className="pb-2">
            <CardDescription>GSTR-2A/2B Mismatches</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              {loadingSummary ? <Skeleton className="h-8 w-16" /> : (
                <>
                  {summary?.mismatches || 0}
                  {!!(summary?.mismatches) && <AlertTriangle className="w-6 h-6 text-amber-500" />}
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {(summary?.mismatches ?? 0) > 0 ? "Action required to claim full ITC" : "All invoices matched"}
            </p>
          </CardContent>
        </Card>
      </div>

      {(summary?.pendingReturns?.length ?? 0) > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Pending Returns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {summary?.pendingReturns?.map((r, i) => (
                <div key={i} className="flex items-center gap-2 text-sm bg-background border rounded-md px-3 py-2">
                  <Badge variant="outline" className="font-bold">{r.returnType}</Badge>
                  <span>{r.taxPeriod}</span>
                  <span className="text-muted-foreground">— due {formatDate(r.dueDate)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="returns" className="space-y-4">
        <TabsList>
          <TabsTrigger value="returns">GST Returns</TabsTrigger>
          <TabsTrigger value="invoices">B2B Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="returns">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Return Filing Tracker</CardTitle>
              <Dialog open={retOpen} onOpenChange={setRetOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Return</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Create GST Return</DialogTitle></DialogHeader>
                  <form onSubmit={handleCreateReturn} className="space-y-4 pt-2">
                    <div className="space-y-2">
                      <Label>Return Type</Label>
                      <Select value={ret.returnType} onValueChange={(v) => setRet(p => ({ ...p, returnType: v }))} required>
                        <SelectTrigger><SelectValue placeholder="Select return type" /></SelectTrigger>
                        <SelectContent>
                          {["GSTR1", "GSTR3B", "GSTR9", "GSTR9C"].map(t => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Tax Period</Label>
                      <Input placeholder="e.g. May 2025 or FY 2024-25" value={ret.taxPeriod}
                        onChange={(e) => setRet(p => ({ ...p, taxPeriod: e.target.value }))} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Total Taxable Value (₹)</Label>
                      <Input type="number" placeholder="e.g. 1000000" value={ret.totalTaxableValue}
                        onChange={(e) => setRet(p => ({ ...p, totalTaxableValue: e.target.value }))} />
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setRetOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={createReturn.isPending || !ret.returnType || !ret.taxPeriod}>
                        {createReturn.isPending ? "Creating..." : "Create Return"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {loadingReturns ? <Skeleton className="h-[300px] w-full" /> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Return</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Taxable Value</TableHead>
                      <TableHead className="text-right">Total GST</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {returns?.map((r) => {
                      const totalGst = (r.totalIgst || 0) + (r.totalCgst || 0) + (r.totalSgst || 0);
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="font-bold">{r.returnType}</TableCell>
                          <TableCell>{r.taxPeriod}</TableCell>
                          <TableCell>{getStatusBadge(r.status)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{formatDate(r.dueDate) || "—"}</TableCell>
                          <TableCell className="text-right">{r.totalTaxableValue ? formatINR(r.totalTaxableValue) : "—"}</TableCell>
                          <TableCell className="text-right font-medium">{totalGst > 0 ? formatINR(totalGst) : "—"}</TableCell>
                        </TableRow>
                      );
                    })}
                    {returns?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-sm">
                          No returns found — click New Return to add one
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>GST Invoices</CardTitle>
              <Dialog open={invOpen} onOpenChange={setInvOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="w-4 h-4 mr-1" />Add Invoice</Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader><DialogTitle>Add GST Invoice</DialogTitle></DialogHeader>
                  <form onSubmit={handleCreateInvoice} className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Invoice Number</Label>
                        <Input placeholder="INV-001" value={inv.invoiceNumber}
                          onChange={(e) => setInv(p => ({ ...p, invoiceNumber: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Invoice Date</Label>
                        <Input type="date" value={inv.invoiceDate}
                          onChange={(e) => setInv(p => ({ ...p, invoiceDate: e.target.value }))} required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Party Name</Label>
                      <Input placeholder="Infosys Ltd" value={inv.partyName}
                        onChange={(e) => setInv(p => ({ ...p, partyName: e.target.value }))} required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Party GSTIN (optional)</Label>
                        <Input placeholder="29AABCI1234A1Z1" value={inv.partyGstin}
                          onChange={(e) => setInv(p => ({ ...p, partyGstin: e.target.value.toUpperCase() }))} maxLength={15} />
                      </div>
                      <div className="space-y-2">
                        <Label>Type</Label>
                        <Select value={inv.invoiceType} onValueChange={(v) => setInv(p => ({ ...p, invoiceType: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["B2B", "B2C", "export", "import"].map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Taxable Value (₹)</Label>
                      <Input type="number" placeholder="100000" value={inv.taxableValue}
                        onChange={(e) => setInv(p => ({ ...p, taxableValue: e.target.value }))} required />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>CGST (₹)</Label>
                        <Input type="number" placeholder="9000" value={inv.cgst}
                          onChange={(e) => setInv(p => ({ ...p, cgst: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label>SGST (₹)</Label>
                        <Input type="number" placeholder="9000" value={inv.sgst}
                          onChange={(e) => setInv(p => ({ ...p, sgst: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label>IGST (₹)</Label>
                        <Input type="number" placeholder="0" value={inv.igst}
                          onChange={(e) => setInv(p => ({ ...p, igst: e.target.value }))} />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setInvOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={createInvoice.isPending || !inv.invoiceNumber || !inv.taxableValue}>
                        {createInvoice.isPending ? "Adding..." : "Add Invoice"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {loadingInvoices ? <Skeleton className="h-[300px] w-full" /> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Party</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Taxable</TableHead>
                      <TableHead className="text-right">GST</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices?.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs font-medium">{inv.invoiceNumber}</TableCell>
                        <TableCell className="text-sm">{formatDate(inv.invoiceDate)}</TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{inv.partyName}</div>
                          {inv.partyGstin && <div className="text-xs text-muted-foreground font-mono">{inv.partyGstin}</div>}
                        </TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{inv.invoiceType}</Badge></TableCell>
                        <TableCell className="text-right">{formatINR(inv.taxableValue)}</TableCell>
                        <TableCell className="text-right font-medium">{formatINR(inv.totalGst)}</TableCell>
                      </TableRow>
                    ))}
                    {invoices?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-sm">
                          No invoices — click Add Invoice to get started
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
