import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  Clock,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export default function Dashboard() {
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    totalExpenses: 0,
    netProfit: 0,
    outstandingReceivables: 0,
    cashPosition: 0,
  });
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [expenseBreakdown, setExpenseBreakdown] = useState<any[]>([]);
  const [recentInvoices, setRecentInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);

      // Fetch all transactions and filter by type in JS (avoids .eq issues)
      const { data: allTxns } = await supabase
        .from("transactions")
        .select("amount, transaction_date, type, payment_status, expense_category:expense_categories(name)");

      const incomeData = allTxns?.filter((t: any) => t.type === "income") || [];
      const expenseData = allTxns?.filter((t: any) => t.type === "expense") || [];

      const { data: invoiceData } = await supabase
        .from("invoices")
        .select("total_amount, status, invoice_date, invoice_number, client:clients(name)")
        .order("created_at", { ascending: false })
        .limit(5);

      const totalRevenue = incomeData.reduce((s, t) => s + Number(t.amount), 0);
      const totalExpenses = expenseData.reduce((s, t) => s + Number(t.amount), 0);
      const pendingIncome = incomeData.filter((t: any) => t.payment_status !== "completed").reduce((s, t) => s + Number(t.amount), 0);

      setMetrics({
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        outstandingReceivables: pendingIncome,
        cashPosition: totalRevenue - totalExpenses,
      });

      // Monthly chart data
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
      const monthly = months.map((m, i) => {
        const monthNum = String(i + 1).padStart(2, "0");
        const inc = incomeData.filter((t: any) => t.transaction_date?.startsWith(`2025-${monthNum}`)).reduce((s, t) => s + Number(t.amount), 0);
        const exp = expenseData.filter((t: any) => t.transaction_date?.startsWith(`2025-${monthNum}`)).reduce((s, t) => s + Number(t.amount), 0);
        return { name: m, income: inc, expense: exp };
      });
      setMonthlyData(monthly);

      // Expense breakdown
      const catMap: Record<string, number> = {};
      expenseData.forEach((t: any) => {
        const name = t.expense_category?.name || "Other";
        catMap[name] = (catMap[name] || 0) + Number(t.amount);
      });
      setExpenseBreakdown(Object.entries(catMap).map(([name, value]) => ({ name, value })));

      setRecentInvoices(invoiceData || []);
      setLoading(false);
    }
    loadDashboard();
  }, []);

  const COLORS = ["#0f172a", "#334155", "#64748b", "#94a3b8", "#cbd5e1", "#e2e8f0"];

  const formatCurrency = (n: number) =>
    "Rs." + n.toLocaleString("en-IN");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Financial overview for FY 2025-26</p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <MetricCard
          title="Total Revenue"
          value={formatCurrency(metrics.totalRevenue)}
          icon={TrendingUp}
          trend="+12%"
          positive
        />
        <MetricCard
          title="Total Expenses"
          value={formatCurrency(metrics.totalExpenses)}
          icon={TrendingDown}
          trend="+8%"
          positive={false}
        />
        <MetricCard
          title="Net Profit"
          value={formatCurrency(metrics.netProfit)}
          icon={Wallet}
          trend={metrics.netProfit > 0 ? "+15%" : "-5%"}
          positive={metrics.netProfit > 0}
        />
        <MetricCard
          title="Outstanding"
          value={formatCurrency(metrics.outstandingReceivables)}
          icon={AlertCircle}
          trend="3 invoices"
          positive={false}
        />
        <MetricCard
          title="Cash Position"
          value={formatCurrency(metrics.cashPosition)}
          icon={Receipt}
          trend="Healthy"
          positive={metrics.cashPosition > 0}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Income vs Expenses</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                <Area type="monotone" dataKey="income" stroke="#0f172a" fill="#0f172a" fillOpacity={0.1} strokeWidth={2} />
                <Area type="monotone" dataKey="expense" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Expense Breakdown</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseBreakdown} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                  {expenseBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {expenseBreakdown.slice(0, 4).map((item, i) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-slate-600">{item.name}</span>
                </div>
                <span className="text-slate-900 font-medium">{formatCurrency(item.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Recent Invoices</h2>
          <Clock className="w-4 h-4 text-slate-400" />
        </div>
        <div className="divide-y divide-slate-100">
          {recentInvoices.map((inv: any) => (
            <div key={inv.id} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50">
              <div>
                <p className="text-sm font-medium text-slate-900">{inv.invoice_number}</p>
                <p className="text-xs text-slate-500">{inv.client?.name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-900">{formatCurrency(Number(inv.total_amount))}</p>
                <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${
                  inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                  inv.status === 'overdue' ? 'bg-rose-100 text-rose-700' :
                  inv.status === 'sent' ? 'bg-sky-100 text-sky-700' :
                  'bg-slate-100 text-slate-600'
                }`}>
                  {inv.status === 'paid' && <ArrowUpRight className="w-3 h-3" />}
                  {inv.status === 'overdue' && <ArrowDownRight className="w-3 h-3" />}
                  {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, trend, positive }: any) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center">
          <Icon className="w-4 h-4 text-slate-600" />
        </div>
      </div>
      <p className="text-lg font-bold text-slate-900">{value}</p>
      <p className={`text-xs mt-1 ${positive ? "text-emerald-600" : "text-rose-600"}`}>{trend}</p>
    </div>
  );
}
