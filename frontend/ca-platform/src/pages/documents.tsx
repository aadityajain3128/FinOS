import { useState } from "react";
import { useGetDocuments, useGetDocumentStats } from "@workspace/api-client-react";
import { formatDate, formatINR } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileText, UploadCloud, FileImage, CheckCircle, RefreshCw, XCircle,
  Brain, AlertTriangle, ChevronDown, ChevronUp, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetDocumentsQueryKey, getGetDocumentStatsQueryKey } from "@workspace/api-client-react";

export default function DocumentsPage() {
  const { data: documents, isLoading: loadingDocs } = useGetDocuments();
  const { data: stats, isLoading: loadingStats } = useGetDocumentStats();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [docType, setDocType] = useState("");
  const [uploading, setUploading] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [analysisMap, setAnalysisMap] = useState<Record<number, any>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName || !docType) return;
    setUploading(true);
    try {
      const token = localStorage.getItem("ca_token");
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fileName, documentType: docType }),
      });
      if (!res.ok) throw new Error("Upload failed");
      toast({ title: "Document uploaded", description: "Processing started." });
      setOpen(false);
      setFileName("");
      setDocType("");
      queryClient.invalidateQueries({ queryKey: getGetDocumentsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDocumentStatsQueryKey() });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (id: number) => {
    setAnalyzingId(id);
    try {
      const token = localStorage.getItem("ca_token");
      const res = await fetch(`/api/documents/${id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const result = await res.json();
      setAnalysisMap(prev => ({ ...prev, [id]: result }));
      setExpandedId(id);
      queryClient.invalidateQueries({ queryKey: getGetDocumentsQueryKey() });
      toast({ title: "AI analysis complete", description: result.isDuplicate ? "⚠️ Potential duplicate detected" : "Document analyzed successfully." });
    } catch {
      toast({ title: "Analysis failed", variant: "destructive" });
    } finally {
      setAnalyzingId(null);
    }
  };

  const DOC_TYPES = [
    { value: "invoice", label: "Invoice" },
    { value: "receipt", label: "Receipt" },
    { value: "bank_statement", label: "Bank Statement" },
    { value: "gst_certificate", label: "GST Certificate" },
    { value: "pan_card", label: "PAN Card" },
    { value: "balance_sheet", label: "Balance Sheet" },
    { value: "profit_and_loss", label: "P&L Statement" },
    { value: "cash_flow_statement", label: "Cash Flow Statement" },
    { value: "contract", label: "Contract / Agreement" },
    { value: "tax_document", label: "Tax Document" },
    { value: "tds_certificate", label: "TDS Certificate" },
    { value: "audit_report", label: "Audit Report" },
    { value: "other", label: "Other" },
  ];

  const getConfidenceColor = (confidence: number | null) => {
    if (!confidence) return "text-muted-foreground";
    if (confidence >= 0.9) return "text-green-500";
    if (confidence >= 0.75) return "text-amber-500";
    return "text-red-500";
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Document Intelligence</h1>
          <p className="text-muted-foreground">AI-powered OCR, entity extraction, and duplicate detection.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <UploadCloud className="w-4 h-4 mr-2" />
              Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpload} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>File Name</Label>
                <Input
                  placeholder="e.g. Invoice_Infosys_May2025.pdf"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Document Type</Label>
                <Select value={docType} onValueChange={setDocType} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select document type" />
                  </SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={uploading || !fileName || !docType}>
                  {uploading ? "Uploading..." : "Upload & Process"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{loadingStats ? <Skeleton className="h-8 w-12" /> : stats?.totalDocuments}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Processed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{loadingStats ? <Skeleton className="h-8 w-12" /> : stats?.processed}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Confidence</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-500">
              {loadingStats ? <Skeleton className="h-8 w-12" /> : `${Math.round(((stats as any)?.avgConfidence || 0) * 100)}%`}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Duplicates Found</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-500">{loadingStats ? <Skeleton className="h-8 w-12" /> : (stats as any)?.duplicates ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document Repository</CardTitle>
          <CardDescription>Click a row to expand AI analysis. Use "Analyze" to extract entities with AI.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingDocs ? (
            <Skeleton className="h-[400px] w-full" />
          ) : (
            <div className="space-y-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Vendor / Source</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(documents as any[])?.map((doc) => {
                    const analysis = analysisMap[doc.id];
                    const isExpanded = expandedId === doc.id;
                    const displaySummary = analysis?.aiSummary || doc.aiSummary;
                    const displayEntities = analysis?.entities || doc.entities;

                    return (
                      <>
                        <TableRow
                          key={doc.id}
                          className="cursor-pointer hover:bg-muted/30"
                          onClick={() => setExpandedId(isExpanded ? null : doc.id)}
                        >
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <span className="font-medium truncate max-w-[160px] block text-sm">{doc.fileName}</span>
                                {doc.isDuplicate && (
                                  <span className="text-xs text-amber-500 flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />Possible duplicate
                                  </span>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize text-xs">{doc.documentType.replace(/_/g, ' ')}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{doc.vendorName || "—"}</TableCell>
                          <TableCell className="text-sm font-medium text-right">
                            {doc.totalAmount ? formatINR(doc.totalAmount) : "—"}
                          </TableCell>
                          <TableCell>
                            {doc.confidence ? (
                              <span className={`text-sm font-medium ${getConfidenceColor(doc.confidence)}`}>
                                {Math.round(doc.confidence * 100)}%
                              </span>
                            ) : <span className="text-muted-foreground text-sm">—</span>}
                          </TableCell>
                          <TableCell>
                            {doc.status === 'processed' ? (
                              <div className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
                                <CheckCircle className="w-4 h-4" /> Processed
                              </div>
                            ) : doc.status === 'processing' || doc.status === 'uploaded' ? (
                              <div className="flex items-center gap-1.5 text-sm text-blue-600 font-medium">
                                <RefreshCw className="w-4 h-4 animate-spin" /> Processing
                              </div>
                            ) : doc.status === 'failed' ? (
                              <div className="flex items-center gap-1.5 text-sm text-red-600 font-medium">
                                <XCircle className="w-4 h-4" /> Failed
                              </div>
                            ) : (
                              <Badge variant="secondary">Uploaded</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => handleAnalyze(doc.id)}
                                disabled={analyzingId === doc.id}
                              >
                                {analyzingId === doc.id ? (
                                  <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Analyzing</>
                                ) : (
                                  <><Brain className="w-3 h-3 mr-1" />Analyze</>
                                )}
                              </Button>
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                            </div>
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow key={`${doc.id}-expanded`} className="bg-muted/20 hover:bg-muted/20">
                            <TableCell colSpan={7} className="py-4 px-6">
                              <div className="space-y-4">
                                {displaySummary && (
                                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                                    <div className="flex items-center gap-2 mb-2">
                                      <Sparkles className="w-4 h-4 text-primary" />
                                      <span className="font-semibold text-sm">AI Summary</span>
                                      {doc.isDuplicate && (
                                        <Badge variant="outline" className="text-amber-500 border-amber-500 text-xs">
                                          <AlertTriangle className="w-3 h-3 mr-1" />Duplicate Risk
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-sm leading-relaxed">{displaySummary}</p>
                                  </div>
                                )}

                                {displayEntities && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    {displayEntities.vendors?.length > 0 && (
                                      <div className="bg-background border rounded-md p-3">
                                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Vendors</div>
                                        {displayEntities.vendors.map((v: string, i: number) => (
                                          <div key={i} className="text-sm font-medium">{v}</div>
                                        ))}
                                      </div>
                                    )}
                                    {displayEntities.amounts?.length > 0 && (
                                      <div className="bg-background border rounded-md p-3">
                                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Amounts</div>
                                        {displayEntities.amounts.map((a: any, i: number) => (
                                          <div key={i} className="text-sm">
                                            <span className="text-muted-foreground">{a.label}: </span>
                                            <span className="font-medium">₹{(a.value || 0).toLocaleString("en-IN")}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    {displayEntities.taxNumbers?.length > 0 && (
                                      <div className="bg-background border rounded-md p-3">
                                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Tax IDs</div>
                                        {displayEntities.taxNumbers.map((t: any, i: number) => (
                                          <div key={i} className="text-sm">
                                            <span className="text-muted-foreground">{t.type}: </span>
                                            <span className="font-mono font-medium">{t.value}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    {displayEntities.lineItems?.length > 0 && (
                                      <div className="bg-background border rounded-md p-3">
                                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Line Items</div>
                                        {displayEntities.lineItems.map((li: any, i: number) => (
                                          <div key={i} className="text-sm">
                                            <span className="text-muted-foreground truncate block">{li.description}</span>
                                            <span className="font-medium">₹{(li.amount || 0).toLocaleString("en-IN")}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {!displaySummary && !displayEntities && (
                                  <div className="text-sm text-muted-foreground text-center py-2">
                                    Click "Analyze" to extract AI insights, entities, and check for duplicates
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    );
                  })}
                  {(!documents || (documents as any[]).length === 0) && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <FileImage className="w-12 h-12 text-muted-foreground/30" />
                          <p>No documents yet — click Upload to get started</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
