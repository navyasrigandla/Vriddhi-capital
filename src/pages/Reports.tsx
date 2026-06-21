import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Calendar, TrendingUp, TrendingDown, FileDown } from "lucide-react";

export default function Reports() {
  const [dateRange, setDateRange] = useState({ from: "2025-01-01", to: "2025-06-30" });
  const [incomeData, setIncomeData] = useState<any[]>([]);
  const [expenseData, setExpenseData] = useState<any[]>([]);
  const [pnlData, setPnlData] = useState<any[]>([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, profit: 0 });

  useEffect(() => {
    loadReports();
  }, [dateRange]);

  async function loadReports() {
    // Fetch ALL transactions in the date range, filter by type in JS
    const { data: allTxns } = await supabase
      .from("transactions")
      .select(`
        type,
        amount,
        transaction_date,
        income_category:income_categories(name),
        expense_category:expense_categories(name)
      `)
      .gte("transaction_date", dateRange.from)
      .lte("transaction_date", dateRange.to);

    const incomeTxns = allTxns?.filter((t: any) => t.type === "income") || [];
    const expenseTxns = allTxns?.filter((t: any) => t.type === "expense") || [];

    const incByCat: Record<string, number> = {};
    incomeTxns.forEach((t: any) => {
      const name = t.income_category?.name || "Other";
      incByCat[name] = (incByCat[name] || 0) + Number(t.amount);
    });
    const expByCat: Record<string, number> = {};
    expenseTxns.forEach((t: any) => {
      const name = t.expense_category?.name || "Other";
      expByCat[name] = (expByCat[name] || 0) + Number(t.amount);
    });

    setIncomeData(Object.entries(incByCat).map(([name, value]) => ({ name, value })));
    setExpenseData(Object.entries(expByCat).map(([name, value]) => ({ name, value })));

    const totalInc = incomeTxns.reduce((s, t) => s + Number(t.amount), 0);
    const totalExp = expenseTxns.reduce((s, t) => s + Number(t.amount), 0);
    setSummary({ income: totalInc, expense: totalExp, profit: totalInc - totalExp });

    // Monthly P&L
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const pnl = months.map((m, i) => {
      const mn = String(i + 1).padStart(2, "0");
      const inc = incomeTxns.filter((t: any) => t.transaction_date?.startsWith(`2025-${mn}`)).reduce((s, t) => s + Number(t.amount), 0);
      const exp = expenseTxns.filter((t: any) => t.transaction_date?.startsWith(`2025-${mn}`)).reduce((s, t) => s + Number(t.amount), 0);
      return { month: m, income: inc, expense: exp, profit: inc - exp };
    });
    setPnlData(pnl);
  }

  const formatCurrency = (n: number) => "Rs." + n.toLocaleString("en-IN");
  const COLORS = ["#0f172a", "#334155", "#64748b", "#94a3b8", "#cbd5e1", "#e2e8f0", "#f1f5f9"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500">Profit & Loss and category breakdowns</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
            className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-sm"
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-medium text-slate-500">Total Income</span>
          </div>
          <p className="text-lg font-bold text-slate-900">{formatCurrency(summary.income)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-rose-500" />
            <span className="text-xs font-medium text-slate-500">Total Expenses</span>
          </div>
          <p className="text-lg font-bold text-slate-900">{formatCurrency(summary.expense)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-2">
            <FileDown className="w-4 h-4 text-sky-500" />
            <span className="text-xs font-medium text-slate-500">Net Profit/Loss</span>
          </div>
          <p className={`text-lg font-bold ${summary.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            {formatCurrency(summary.profit)}
          </p>
        </div>
      </div>

      {/* P&L Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Profit & Loss Statement</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pnlData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}K`} />
              <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
              <Legend />
              <Bar dataKey="income" fill="#0f172a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Income by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={incomeData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }: any) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}>
                  {incomeData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Expense by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }: any) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}>
                  {expenseData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed P&L Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Monthly P&L Detail</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Month</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Income</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Expenses</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Profit/Loss</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pnlData.map((row) => (
                <tr key={row.month} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{row.month}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">{formatCurrency(row.income)}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{formatCurrency(row.expense)}</td>
                  <td className={`px-4 py-3 text-right font-medium ${row.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {formatCurrency(row.profit)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {row.income > 0 ? ((row.profit / row.income) * 100).toFixed(1) : 0}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
