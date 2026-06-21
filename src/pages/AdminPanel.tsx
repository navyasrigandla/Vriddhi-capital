import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Settings, Save, CheckCircle, Bell, Mail, MessageSquare } from "lucide-react";

export default function AdminPanel() {
  const [company, setCompany] = useState<any>(null);
  const [form, setForm] = useState({
    company_name: "",
    gstin: "",
    address: "",
    email: "",
    phone: "",
    state_code: "",
  });
  const [stats, setStats] = useState({ clients: 0, vendors: 0, transactions: 0, invoices: 0 });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notificationLog, setNotificationLog] = useState<any[]>([]);

  useEffect(() => {
    loadData();
    loadNotificationLog();
  }, []);

  async function loadData() {
    const { data: comp, error: compError } = await supabase.from("company_settings").select("*").limit(1).single();
    if (comp && !compError) {
      setCompany(comp);
      setForm({
        company_name: comp.company_name || "",
        gstin: comp.gstin || "",
        address: comp.address || "",
        email: comp.email || "",
        phone: comp.phone || "",
        state_code: comp.state_code || "",
      });
    }

    const [{ count: clientCount }, { count: vendorCount }, { count: txnCount }, { count: invCount }] = await Promise.all([
      supabase.from("clients").select("*", { count: "exact", head: true }),
      supabase.from("vendors").select("*", { count: "exact", head: true }),
      supabase.from("transactions").select("*", { count: "exact", head: true }),
      supabase.from("invoices").select("*", { count: "exact", head: true }),
    ]);
    setStats({
      clients: clientCount || 0,
      vendors: vendorCount || 0,
      transactions: txnCount || 0,
      invoices: invCount || 0,
    });
  }

  async function loadNotificationLog() {
    const { data } = await supabase
      .from("notification_triggers")
      .select("*, invoice:invoices(invoice_number)")
      .order("created_at", { ascending: false })
      .limit(50);
    setNotificationLog(data || []);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);

    try {
      if (company?.id) {
        const { error } = await supabase.from("company_settings").update(form).eq("id", company.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("company_settings").insert(form);
        if (error) throw error;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      await loadData();
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Admin Panel</h1>
        <p className="text-sm text-slate-500">Manage company settings and view system data</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Clients" value={stats.clients} />
        <StatCard label="Total Vendors" value={stats.vendors} />
        <StatCard label="Transactions" value={stats.transactions} />
        <StatCard label="Invoices" value={stats.invoices} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-6">
          <Settings className="w-5 h-5 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">Company Settings</h2>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
            <input
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State Code</label>
              <input
                value={form.state_code}
                onChange={(e) => setForm({ ...form, state_code: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                maxLength={2}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              rows={2}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-slate-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50 flex items-center gap-2"
            >
              {saving ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : saved ? (
                <><CheckCircle className="w-4 h-4" /> Saved</>
              ) : (
                <><Save className="w-4 h-4" /> Save Settings</>
              )}
            </button>
            {saved && <span className="text-sm text-emerald-600 font-medium">Settings saved successfully!</span>}
          </div>
        </form>
      </div>

      {/* Notification Trigger Log */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Bell className="w-4 h-4 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">Automated Communication Trigger Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Time</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Invoice</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Trigger Type</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Channel</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Recipient</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Message Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {notificationLog.map((n) => (
                <tr key={n.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{new Date(n.sent_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-900">{n.invoice?.invoice_number || "—"}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{n.trigger_type.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs">
                      {n.channel === "email" ? <Mail className="w-3 h-3 text-slate-400" /> : <MessageSquare className="w-3 h-3 text-slate-400" />}
                      <span className="capitalize text-slate-600">{n.channel}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                      n.status === "sent" ? "bg-emerald-100 text-emerald-700" :
                      n.status === "failed" ? "bg-rose-100 text-rose-700" :
                      "bg-amber-100 text-amber-700"
                    }`}>
                      {n.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{n.recipient}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{n.message_preview}</td>
                </tr>
              ))}
              {notificationLog.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">No notifications sent yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}
