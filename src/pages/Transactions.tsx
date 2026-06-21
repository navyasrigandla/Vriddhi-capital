import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Plus, Search, ArrowUpRight, ArrowDownRight, X } from "lucide-react";

export default function Transactions() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<any[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    type: "income" as "income" | "expense",
    amount: "",
    category_id: "",
    description: "",
    transaction_date: new Date().toISOString().split("T")[0],
    client_id: "",
    vendor_id: "",
    payment_status: "completed" as "completed" | "pending" | "partial",
    payment_method: "Bank Transfer",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: txns } = await supabase
      .from("transactions")
      .select(`
        *,
        client:clients(*),
        vendor:vendors(*),
        income_category:income_categories(*),
        expense_category:expense_categories(*)
      `)
      .order("transaction_date", { ascending: false });
    setTransactions(txns || []);

    const { data: incCats } = await supabase.from("income_categories").select("*");
    setIncomeCategories(incCats || []);
    const { data: expCats } = await supabase.from("expense_categories").select("*");
    setExpenseCategories(expCats || []);

    const { data: cl } = await supabase.from("clients").select("*");
    setClients(cl || []);

    const { data: vn } = await supabase.from("vendors").select("*");
    setVendors(vn || []);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!form.category_id) {
      setError("Please select a category");
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    const payload: any = {
      type: form.type,
      amount: Number(form.amount),
      description: form.description,
      transaction_date: form.transaction_date,
      payment_status: form.payment_status,
      payment_method: form.payment_method,
    };

    if (form.type === "income") {
      payload.income_category_id = form.category_id;
      payload.client_id = form.client_id || null;
      payload.expense_category_id = null;
      payload.vendor_id = null;
    } else {
      payload.expense_category_id = form.category_id;
      payload.vendor_id = form.vendor_id || null;
      payload.income_category_id = null;
      payload.client_id = null;
    }

    const { error: insertError } = await supabase.from("transactions").insert(payload);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    setShowForm(false);
    setForm({
      type: "income",
      amount: "",
      category_id: "",
      description: "",
      transaction_date: new Date().toISOString().split("T")[0],
      client_id: "",
      vendor_id: "",
      payment_status: "completed",
      payment_method: "Bank Transfer",
    });
    loadData();
  }

  const filtered = transactions.filter((t) => {
    if (filter !== "all" && t.type !== filter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        t.description?.toLowerCase().includes(s) ||
        t.client?.name?.toLowerCase().includes(s) ||
        t.vendor?.name?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  const formatCurrency = (n: number) => "Rs." + n.toLocaleString("en-IN");

  const currentCategories = form.type === "income" ? incomeCategories : expenseCategories;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Transactions</h1>
          <p className="text-sm text-slate-500">Income and expense entries</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setError(""); }}
          className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "income", "expense"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                filter === f ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Description</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Category</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Party</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Amount</th>
                <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{t.transaction_date}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                      t.type === "income" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    }`}>
                      {t.type === "income" ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {t.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-900 max-w-xs truncate">{t.description}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.income_category?.name || t.expense_category?.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.client?.name || t.vendor?.name || "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">
                    {formatCurrency(Number(t.amount))}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      t.payment_status === "completed" ? "bg-emerald-100 text-emerald-700" :
                      t.payment_status === "pending" ? "bg-amber-100 text-amber-700" :
                      "bg-sky-100 text-sky-700"
                    }`}>
                      {t.payment_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-slate-400">No transactions found</div>
        )}
      </div>

      {/* Add Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">Add Transaction</h2>
              <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="bg-rose-50 text-rose-700 text-sm p-3 rounded-lg">{error}</div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as "income" | "expense", category_id: "" })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount</label>
                  <input
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    required
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  required
                >
                  <option value="">Select category</option>
                  {currentCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={form.transaction_date}
                    onChange={(e) => setForm({ ...form, transaction_date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  >
                    <option>Bank Transfer</option>
                    <option>UPI</option>
                    <option>Credit Card</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{form.type === "income" ? "Client" : "Vendor"}</label>
                  <select
                    value={form.type === "income" ? form.client_id : form.vendor_id}
                    onChange={(e) => form.type === "income" ? setForm({ ...form, client_id: e.target.value }) : setForm({ ...form, vendor_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="">Select {form.type === "income" ? "client" : "vendor"}</option>
                    {(form.type === "income" ? clients : vendors).map((p: any) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.payment_status}
                    onChange={(e) => setForm({ ...form, payment_status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                  >
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="w-full bg-slate-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800">
                Save Transaction
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
