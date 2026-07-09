import { useState } from "react";
import { useGetDashboardSummary, useGetBusinessHealth, useGetCashflow, useGetTaxLiability, useGetRecentActivity, useGetFinancials, GetFinancialsPeriod } from "@workspace/api-client-react";
import { formatINR } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, AreaChart, Area, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, PieChart, Pie, Cell,
} from "recharts";
import {
  ArrowUpRight, ArrowDownRight, Activity, Receipt, ShieldCheck, Wallet, Landmark,
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, Clock, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const COLORS = ["hsl(var(--primary))", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function DashboardPage() {
  const [financialPeriod, setFinancialPeriod] = useState<GetFinancialsPeriod>(GetFinancialsPeriod.monthly);

  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: health, isLoading: loadingHealth } = useGetBusinessHealth();
  const { data: cashflow, isLoading: loadingCashflow } = useGetCashflow();
  const { data: taxLiability, isLoading: loadingTax } = useGetTaxLiability();
  const { data: activity, isLoading: loadingActivity } = useGetRecentActivity();
  const { data: financials, isLoading: loadingFinancials } = useGetFinancials({ period: financialPeriod });

  const healthScore = health?.score ?? 0;
  const healthColor =
    healthScore >= 80 ? "text-green-600" :
    healthScore >= 60 ? "text-yellow-600" :
    "text-red-600";
  const healthBg =
    healthScore >= 80 ? "bg-green-50 border-green-200" :
    healthScore >= 60 ? "bg-yellow-50 border-yellow-200" :
    "bg-red-50 border-red-200";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Your business financial command center.</p>
        </div>
        <Badge variant="outline" className="text-xs text-green-600 border-green-200 bg-green-50 hidden sm:flex">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 inline-block animate-pulse" />
          Live Data
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard title="Total Revenue" value={summary?.totalRevenue} change={summary?.revenueChange} icon={Wallet} loading={loadingSummary} />
        <SummaryCard title="Total Expenses" value={summary?.totalExpenses} change={summary?.expenseChange} icon={Receipt} loading={loadingSummary} invertColors />
        <SummaryCard title="Net Profit" value={summary?.netProfit} change={summary?.profitMargin} isPercentage icon={Landmark} loading={loadingSummary} />
        <Card className={cn("border", loadingHealth ? "" : healthBg)}>
          <CardContent className="p-6">
            <div className="flex flex-row items-center justify-between pb-2">
              <p className="text-sm font-medium">Business Health</p>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </div>
            {loadingHealth ? (
              <div className="space-y-2"><Skeleton className="h-8 w-20" /><Skeleton className="h-4 w-16" /></div>
            ) : (
              <div>
                <div className={cn("text-2xl font-bold", healthColor)}>{healthScore}/100</div>
                <p className="text-xs text-muted-foreground mt-1">Grade: <span className="font-semibold">{health?.grade}</span></p>
                <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all", healthScore >= 80 ? "bg-green-500" : healthScore >= 60 ? "bg-yellow-500" : "bg-red-500")}
                    style={{ width: `${healthScore}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Financial Health Section */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-bold">Financial Health</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Revenue vs Expenses vs Profit trend */}
          <Card className="col-span-1 lg:col-span-2">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Revenue · Expenses · Profit</CardTitle>
                  <CardDescription>FY 2024-25 performance trend</CardDescription>
                </div>
                <Tabs value={financialPeriod} onValueChange={(v) => setFinancialPeriod(v as GetFinancialsPeriod)}>
                  <TabsList className="h-7 text-xs">
                    <TabsTrigger value={GetFinancialsPeriod.monthly} className="text-xs px-2 py-1">Monthly</TabsTrigger>
                    <TabsTrigger value={GetFinancialsPeriod.quarterly} className="text-xs px-2 py-1">Quarterly</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardHeader>
            <CardContent>
              {loadingFinancials ? (
                <Skeleton className="h-[260px] w-full" />
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={financials} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} width={50} />
                      <Tooltip formatter={(value: number) => formatINR(value)} contentStyle={{ fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area type="monotone" dataKey="revenue" name="Revenue" stroke="hsl(var(--primary))" fill="url(#gradRevenue)" strokeWidth={2} dot={false} />
                      <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#f59e0b" fill="none" strokeWidth={2} strokeDasharray="4 3" dot={false} />
                      <Area type="monotone" dataKey="profit" name="Profit" stroke="#22c55e" fill="url(#gradProfit)" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Health Radar */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Health Radar</CardTitle>
              <CardDescription>Multi-dimensional health score</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingHealth ? (
                <Skeleton className="h-[260px] w-full" />
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={health?.kpis?.slice(0, 6).map(k => ({
                      subject: k.label.replace(" ", "\n"),
                      value: Math.abs(k.trend ?? 50) + 50,
                    })) || []}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                      <Radar name="Health" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Cash Flow */}
          <Card className="col-span-1 lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Cash Flow</CardTitle>
              <CardDescription>Monthly inflow vs outflow</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingCashflow ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashflow} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} width={50} />
                      <Tooltip formatter={(value: number) => formatINR(value)} contentStyle={{ fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="inflow" name="Inflow" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="outflow" name="Outflow" fill="#ef4444" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tax Liability Donut */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Tax Breakdown</CardTitle>
              <CardDescription>Current FY liability</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingTax ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <div>
                  <div className="h-[160px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Income Tax", value: taxLiability?.incomeTax || 0 },
                            { name: "GST Liability", value: taxLiability?.gstLiability || 0 },
                            { name: "TDS Due", value: taxLiability?.tdsDue || 0 },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={70}
                          dataKey="value"
                          paddingAngle={3}
                        >
                          {["#3b82f6", "#f59e0b", "#ef4444"].map((color, i) => (
                            <Cell key={i} fill={color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-1.5 mt-2">
                    {[
                      { label: "Income Tax", value: taxLiability?.incomeTax, color: "#3b82f6" },
                      { label: "GST Liability", value: taxLiability?.gstLiability, color: "#f59e0b" },
                      { label: "TDS Due", value: taxLiability?.tdsDue, color: "#ef4444" },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: item.color }} />
                          <span className="text-muted-foreground">{item.label}</span>
                        </div>
                        <span className="font-medium">{formatINR(item.value)}</span>
                      </div>
                    ))}
                    <div className="border-t pt-1.5 flex justify-between text-xs font-semibold">
                      <span>Total</span>
                      <span className="text-destructive">{formatINR(taxLiability?.totalLiability)}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* KPI Grid */}
        {!loadingHealth && health?.kpis && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {health.kpis.map((kpi, idx) => {
              const isGood = kpi.status === "good";
              const isWarning = kpi.status === "warning";
              const trend = kpi.trend ?? 0;
              return (
                <Card key={idx} className="border">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-1">
                      <p className="text-xs text-muted-foreground leading-tight">{kpi.label}</p>
                      {isGood ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                      ) : isWarning ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-lg font-bold">{kpi.value}</p>
                    <div className={cn("flex items-center gap-1 text-xs mt-1", trend >= 0 ? "text-green-600" : "text-red-500")}>
                      {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      <span>{trend >= 0 ? "+" : ""}{trend}% trend</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingActivity ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {activity?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center border-b pb-3 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.description}</p>
                      <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                    </div>
                    {item.amount && (
                      <span className="text-sm font-semibold ml-4 shrink-0">{formatINR(item.amount)}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Advance Tax Schedule</CardTitle>
            <CardDescription>FY 2025-26 installments</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadingTax ? (
              <div className="space-y-3">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : (
              taxLiability?.advanceTaxSchedule?.map((item, i) => {
                const due = new Date(item.dueDate!);
                const isPast = due < new Date();
                return (
                  <div key={i} className={cn(
                    "flex justify-between items-center p-3 rounded-lg border",
                    isPast ? "bg-muted/50 opacity-60" : "bg-muted/30"
                  )}>
                    <div>
                      <p className="text-sm font-medium">{item.quarter}</p>
                      <p className="text-xs text-muted-foreground">
                        Due: {due.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{formatINR(item.amount)}</p>
                      <Badge variant={isPast ? "secondary" : "outline"} className="text-[10px] mt-0.5">
                        {isPast ? "Past" : "Upcoming"}
                      </Badge>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SummaryCard({ title, value, change, isPercentage, loading, icon: Icon, invertColors }: any) {
  const isPositive = change >= 0;
  const isGood = invertColors ? !isPositive : isPositive;
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-row items-center justify-between pb-2">
          <p className="text-sm font-medium">{title}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        {loading ? (
          <div className="space-y-2"><Skeleton className="h-8 w-24" /><Skeleton className="h-4 w-16" /></div>
        ) : (
          <div>
            <div className="text-2xl font-bold">
              {isPercentage ? `${value || 0}%` : formatINR(value)}
            </div>
            {change !== undefined && (
              <p className={cn("text-xs flex items-center mt-1", isGood ? "text-green-600" : "text-destructive")}>
                {isPositive ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                {Math.abs(change)}% from last month
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
