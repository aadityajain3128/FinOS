import { useState } from "react";
import {
  useGetJournalEntries, useGetLedger, useGetTrialBalance, useGetProfitLoss,
  useGetBalanceSheet, useGetInvoices, useCreateInvoice, useUpdateInvoice,
  useCreateJournalEntry,
  getGetInvoicesQueryKey, getGetJournalEntriesQueryKey
} from "@workspace/api-client-react";
import { formatINR, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function AccountingPage() {
  const { data: journal, isLoading: loadingJournal } = useGetJournalEntries();
  const { data: ledger, isLoading: loadingLedger } = useGetLedger();
  const { data: trialBalance, isLoading: loadingTb } = useGetTrialBalance();
  const { data: pnl, isLoading: loadingPl } = useGetProfitLoss();
  const { data: balanceSheet, isLoading: loadingBs } = useGetBalanceSheet();
  const { data: invoices, isLoading: loadingInvoices } = useGetInvoices();
  const createInvoice = useCreateInvoice();
  const updateInvoice = useUpdateInvoice();
  const createJournal = useCreateJournalEntry();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [invOpen, setInvOpen] = useState(false);
  const [jeOpen, setJeOpen] = useState(false);
  const [inv, setInv] = useState({
    invoiceNumber: "", clientName: "", clientEmail: "", invoiceDate: "",
    dueDate: "", amount: "", gstAmount: "", notes: ""
  });
  const [je, setJe] = useState({
    entryDate: new Date().toISOString().split("T")[0],
    description: "", debitAccount: "", creditAccount: "", amount: "", reference: ""
  });

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    createInvoice.mutate(
      {
        data: {
          invoiceNumber: inv.invoiceNumber,
          clientName: inv.clientName,
          clientEmail: inv.clientEmail || undefined,
          invoiceDate: inv.invoiceDate,
          dueDate: inv.dueDate,
          amount: parseFloat(inv.amount),
          gstAmount: inv.gstAmount ? parseFloat(inv.gstAmount) : 0,
          notes: inv.notes || undefined,
        }
      },
      {
        onSuccess: () => {
          toast({ title: "Invoice created successfully" });
          setInvOpen(false);
          setInv({ invoiceNumber: "", clientName: "", clientEmail: "", invoiceDate: "", dueDate: "", amount: "", gstAmount: "", notes: "" });
          queryClient.invalidateQueries({ queryKey: getGetInvoicesQueryKey() });
        },
        onError: () => toast({ title: "Failed to create invoice", variant: "destructive" }),
      }
    );
  };

  const handleCreateJE = (e: React.FormEvent) => {
    e.preventDefault();
    createJournal.mutate(
      {
        data: {
          entryDate: je.entryDate,
          description: je.description,
          debitAccount: je.debitAccount,
          creditAccount: je.creditAccount,
          amount: parseFloat(je.amount),
          reference: je.reference || undefined,
        }
      },
      {
        onSuccess: () => {
          toast({ title: "Journal entry posted" });
          setJeOpen(false);
          setJe({ entryDate: new Date().toISOString().split("T")[0], description: "", debitAccount: "", creditAccount: "", amount: "", reference: "" });
          queryClient.invalidateQueries({ queryKey: getGetJournalEntriesQueryKey() });
        },
        onError: () => toast({ title: "Failed to post entry", variant: "destructive" }),
      }
    );
  };

  const markInvoicePaid = (id: number) => {
    updateInvoice.mutate(
      { id, data: { status: "paid" as any } },
      {
        onSuccess: () => {
          toast({ title: "Invoice marked as paid" });
          queryClient.invalidateQueries({ queryKey: getGetInvoicesQueryKey() });
        },
        onError: () => toast({ title: "Failed to update invoice", variant: "destructive" }),
      }
    );
  };

  const getInvoiceStatusBadge = (status: string) => {
    switch (status) {
      case "paid": return <Badge className="bg-green-500 text-white">Paid</Badge>;
      case "sent": return <Badge className="bg-blue-500 text-white">Sent</Badge>;
      case "overdue": return <Badge variant="destructive">Overdue</Badge>;
      case "cancelled": return <Badge variant="secondary">Cancelled</Badge>;
      default: return <Badge variant="outline">Draft</Badge>;
    }
  };

  const LEDGER_ACCOUNTS = [
    "Cash & Bank", "Accounts Receivable", "Fixed Assets", "Inventory",
    "Accounts Payable", "GST Payable", "TDS Payable", "Salaries Payable",
    "Share Capital", "Retained Earnings", "Sales Revenue", "Service Income",
    "Salaries & Wages", "Rent Expense", "Marketing Expense", "Depreciation", "Other Income"
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Accounting Engine</h1>
        <p className="text-muted-foreground">Double-entry bookkeeping, invoices, and financial statements.</p>
      </div>

      <Tabs defaultValue="invoices" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="statements">P&amp;L / Balance Sheet</TabsTrigger>
          <TabsTrigger value="tb">Trial Balance</TabsTrigger>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
          <TabsTrigger value="journal">Journal</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Invoices</CardTitle>
              <Dialog open={invOpen} onOpenChange={setInvOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Invoice</Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader><DialogTitle>Create Invoice</DialogTitle></DialogHeader>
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
                      <Label>Client Name</Label>
                      <Input placeholder="Infosys Ltd" value={inv.clientName}
                        onChange={(e) => setInv(p => ({ ...p, clientName: e.target.value }))} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Client Email (optional)</Label>
                      <Input type="email" placeholder="accounts@infosys.com" value={inv.clientEmail}
                        onChange={(e) => setInv(p => ({ ...p, clientEmail: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Due Date</Label>
                      <Input type="date" value={inv.dueDate}
                        onChange={(e) => setInv(p => ({ ...p, dueDate: e.target.value }))} required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Amount (₹)</Label>
                        <Input type="number" placeholder="100000" value={inv.amount}
                          onChange={(e) => setInv(p => ({ ...p, amount: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label>GST Amount (₹)</Label>
                        <Input type="number" placeholder="18000" value={inv.gstAmount}
                          onChange={(e) => setInv(p => ({ ...p, gstAmount: e.target.value }))} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Notes (optional)</Label>
                      <Input placeholder="Payment terms: Net 30" value={inv.notes}
                        onChange={(e) => setInv(p => ({ ...p, notes: e.target.value }))} />
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setInvOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={createInvoice.isPending}>
                        {createInvoice.isPending ? "Creating..." : "Create Invoice"}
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
                      <TableHead>Client</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Total (incl GST)</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices?.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs font-medium">{inv.invoiceNumber}</TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{inv.clientName}</div>
                          {inv.clientEmail && <div className="text-xs text-muted-foreground">{inv.clientEmail}</div>}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(inv.invoiceDate)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(inv.dueDate)}</TableCell>
                        <TableCell className="text-right">{formatINR(inv.amount)}</TableCell>
                        <TableCell className="text-right font-medium">{formatINR(inv.totalAmount)}</TableCell>
                        <TableCell>{getInvoiceStatusBadge(inv.status)}</TableCell>
                        <TableCell>
                          {inv.status !== "paid" && inv.status !== "cancelled" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs text-green-600 hover:text-green-700"
                              onClick={() => markInvoicePaid(inv.id)}
                              disabled={updateInvoice.isPending}
                            >
                              Mark Paid
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {invoices?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-sm">
                          No invoices yet — click New Invoice to create one
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="statements" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Profit & Loss</CardTitle>
                <p className="text-sm text-muted-foreground">{pnl?.period || "Current Period"}</p>
              </CardHeader>
              <CardContent>
                {loadingPl ? <Skeleton className="h-[300px] w-full" /> : (
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-bold border-b pb-2 mb-2 text-sm uppercase text-muted-foreground tracking-wide">Revenue</h4>
                      {pnl?.revenue?.map((item, i) => (
                        <div key={i} className="flex justify-between py-1.5 text-sm border-b border-border/50 last:border-0">
                          <span>{item.label}</span>
                          <span className="font-medium text-green-600">{formatINR(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                    <div>
                      <h4 className="font-bold border-b pb-2 mb-2 text-sm uppercase text-muted-foreground tracking-wide">Expenses</h4>
                      {pnl?.expenses?.map((item, i) => (
                        <div key={i} className="flex justify-between py-1.5 text-sm border-b border-border/50 last:border-0">
                          <span className="text-muted-foreground">{item.label}</span>
                          <span>{formatINR(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between pt-4 border-t-2 font-bold text-lg">
                      <span>Net Profit</span>
                      <span className={pnl?.netProfit !== undefined && pnl.netProfit >= 0 ? "text-green-600" : "text-red-600"}>
                        {formatINR(pnl?.netProfit)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">Profit Margin: {pnl?.profitMargin}%</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Balance Sheet</CardTitle>
                <p className="text-sm text-muted-foreground">As of {formatDate(balanceSheet?.asOf)}</p>
              </CardHeader>
              <CardContent>
                {loadingBs ? <Skeleton className="h-[300px] w-full" /> : (
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-bold border-b pb-2 mb-2 text-sm uppercase text-muted-foreground tracking-wide">Assets</h4>
                      {balanceSheet?.assets?.map((item, i) => (
                        <div key={i} className="flex justify-between py-1.5 text-sm border-b border-border/50 last:border-0">
                          <span>{item.label}</span>
                          <span className="font-medium">{formatINR(item.amount)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-2 mt-2 border-t font-semibold">
                        <span>Total Assets</span>
                        <span>{formatINR(balanceSheet?.totalAssets)}</span>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-bold border-b pb-2 mb-2 text-sm uppercase text-muted-foreground tracking-wide">Liabilities & Equity</h4>
                      {balanceSheet?.liabilities?.map((item, i) => (
                        <div key={i} className="flex justify-between py-1.5 text-sm border-b border-border/50 last:border-0">
                          <span className="text-muted-foreground">{item.label}</span>
                          <span>{formatINR(item.amount)}</span>
                        </div>
                      ))}
                      {balanceSheet?.equity?.map((item, i) => (
                        <div key={i} className="flex justify-between py-1.5 text-sm border-b border-border/50 last:border-0">
                          <span>{item.label}</span>
                          <span className="font-medium">{formatINR(item.amount)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-2 mt-2 border-t font-semibold">
                        <span>Total Liab. & Equity</span>
                        <span>{formatINR((balanceSheet?.totalLiabilities || 0) + (balanceSheet?.totalEquity || 0))}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tb">
          <Card>
            <CardHeader>
              <CardTitle>Trial Balance</CardTitle>
              <p className="text-sm text-muted-foreground">As of {formatDate(trialBalance?.asOf)}</p>
            </CardHeader>
            <CardContent>
              {loadingTb ? <Skeleton className="h-[400px] w-full" /> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Account Name</TableHead>
                      <TableHead className="text-right">Debit</TableHead>
                      <TableHead className="text-right">Credit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trialBalance?.accounts?.map((acc, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs text-muted-foreground">{acc.accountCode}</TableCell>
                        <TableCell className="text-sm">{acc.accountName}</TableCell>
                        <TableCell className="text-right text-sm">{acc.debit > 0 ? formatINR(acc.debit) : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell className="text-right text-sm">{acc.credit > 0 ? formatINR(acc.credit) : <span className="text-muted-foreground">—</span>}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-muted/50">
                      <TableCell colSpan={2} className="text-right">Totals</TableCell>
                      <TableCell className="text-right">{formatINR(trialBalance?.totalDebits)}</TableCell>
                      <TableCell className="text-right">{formatINR(trialBalance?.totalCredits)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger">
          <Card>
            <CardHeader><CardTitle>Chart of Accounts</CardTitle></CardHeader>
            <CardContent>
              {loadingLedger ? <Skeleton className="h-[400px] w-full" /> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ledger?.map((acc) => (
                    <div key={acc.id} className="border p-4 rounded-lg hover:bg-muted/30 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="font-semibold text-sm">{acc.accountName}</div>
                          <div className="text-xs font-mono text-muted-foreground">{acc.accountCode}</div>
                        </div>
                        <Badge variant="secondary" className="text-xs capitalize">{acc.accountType}</Badge>
                      </div>
                      <div className="flex justify-between items-center border-t pt-3">
                        <span className="text-xs text-muted-foreground">Balance</span>
                        <span className={`font-bold text-sm ${acc.accountType === 'income' || acc.accountType === 'liability' || acc.accountType === 'equity' ? 'text-green-600' : ''}`}>
                          {formatINR(acc.balance)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="journal">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Journal Entries</CardTitle>
              <Dialog open={jeOpen} onOpenChange={setJeOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="w-4 h-4 mr-1" />Post Entry</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Post Journal Entry</DialogTitle></DialogHeader>
                  <form onSubmit={handleCreateJE} className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Entry Date</Label>
                        <Input type="date" value={je.entryDate}
                          onChange={(e) => setJe(p => ({ ...p, entryDate: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Reference</Label>
                        <Input placeholder="JV-001" value={je.reference}
                          onChange={(e) => setJe(p => ({ ...p, reference: e.target.value }))} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input placeholder="Being goods sold to customer" value={je.description}
                        onChange={(e) => setJe(p => ({ ...p, description: e.target.value }))} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Debit Account (Dr)</Label>
                      <Select value={je.debitAccount} onValueChange={(v) => setJe(p => ({ ...p, debitAccount: v }))} required>
                        <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
                        <SelectContent>
                          {LEDGER_ACCOUNTS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Credit Account (Cr)</Label>
                      <Select value={je.creditAccount} onValueChange={(v) => setJe(p => ({ ...p, creditAccount: v }))} required>
                        <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
                        <SelectContent>
                          {LEDGER_ACCOUNTS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Amount (₹)</Label>
                      <Input type="number" placeholder="50000" value={je.amount}
                        onChange={(e) => setJe(p => ({ ...p, amount: e.target.value }))} required />
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setJeOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={createJournal.isPending || !je.debitAccount || !je.creditAccount || !je.amount}>
                        {createJournal.isPending ? "Posting..." : "Post Entry"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {loadingJournal ? <Skeleton className="h-[400px] w-full" /> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead className="text-right">Debit</TableHead>
                      <TableHead className="text-right">Credit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {journal?.map((entry) => (
                      <TableRow key={`je-${entry.id}`}>
                        <TableCell className="align-top text-sm text-muted-foreground" rowSpan={2}>{formatDate(entry.entryDate)}</TableCell>
                        <TableCell className="align-top text-sm" rowSpan={2}>
                          {entry.description}
                          {entry.reference && <div className="text-xs text-muted-foreground mt-0.5">Ref: {entry.reference}</div>}
                        </TableCell>
                        <TableCell className="text-sm font-medium">{entry.debitAccount}</TableCell>
                        <TableCell className="text-right font-mono text-sm">{formatINR(entry.amount)}</TableCell>
                        <TableCell className="text-right text-muted-foreground">—</TableCell>
                      </TableRow>
                    ))}
                    {journal?.map((entry) => (
                      <TableRow key={`je-cr-${entry.id}`} className="border-b-2">
                        <TableCell className="text-sm text-muted-foreground pl-8 italic">{entry.creditAccount}</TableCell>
                        <TableCell className="text-right text-muted-foreground">—</TableCell>
                        <TableCell className="text-right font-mono text-sm">{formatINR(entry.amount)}</TableCell>
                      </TableRow>
                    ))}
                    {journal?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground text-sm">
                          No journal entries — click Post Entry to add one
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
