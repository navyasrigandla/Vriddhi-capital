import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Plus, Search, FileText, Eye, Send, CheckCircle, AlertCircle, X, Trash2, Bell, MessageSquare } from "lucide-react";

export default function Invoices() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [items, setItems] = useState<any[]>([{ description: "", hsn_sac_code: "", quantity: 1, unit_price: 0, gst_rate: 18 }]);
  const [overdueInvoices, setOverdueInvoices] = useState<any[]>([]);
  const [notificationLog, setNotificationLog] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    client_id: "",
    invoice_date: new Date().toISOString().split("T")[0],
    due_date: "",
    notes: "",
    is_recurring: false,
    recurring_frequency: "monthly" as "monthly" | "quarterly" | "yearly",
  });

  useEffect(() => {
    loadData();
    loadNotificationLog();
  }, []);

  async function loadData() {
    const { data: invs } = await supabase
      .from("invoices")
      .select("*, client:clients(*)")
      .order("created_at", { ascending: false });
    setInvoices(invs || []);
    const { data: cl } = await supabase.from("clients").select("*");
    setClients(cl || []);

    // Find overdue invoices — any invoice with due_date past today
    const today = new Date().toISOString().split("T")[0];
    const overdue = (invs || []).filter((inv: any) =>
      inv.due_date && inv.due_date < today && inv.status !== "paid"
    );
    setOverdueInvoices(overdue);
  }

  async function loadNotificationLog() {
    const { data } = await supabase
      .from("notification_triggers")
      .select("*, invoice:invoices(invoice_number)")
      .order("created_at", { ascending: false })
      .limit(20);
    setNotificationLog(data || []);
  }

  async function sendOverdueReminder(invoice: any, channel: "email" | "telegram") {
    setSending(true);
    const client = invoice.client;
    const recipient = channel === "email" ? (client?.email || "client@example.com") : (client?.phone || "+91-0000000000");
    const messagePreview = `Payment Reminder: Invoice ${invoice.invoice_number} for Rs.${Number(invoice.total_amount).toLocaleString("en-IN")} is overdue (Due: ${invoice.due_date}). Please settle at the earliest.`;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`;
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          trigger_type: "overdue_reminder",
          invoice_id: invoice.id,
          channel,
          recipient,
          message_preview: messagePreview,
          client_name: client?.name,
          invoice_number: invoice.invoice_number,
          total_amount: invoice.total_amount,
          due_date: invoice.due_date,
        }),
      });

      if (!response.ok) throw new Error("Failed to send notification");
      const result = await response.json();

      // Log to database
      await supabase.from("notification_triggers").insert({
        invoice_id: invoice.id,
        trigger_type: "overdue_reminder",
        channel,
        status: result.simulated ? "simulated" : "sent",
        recipient,
        message_preview: messagePreview,
      });

      loadNotificationLog();
    } catch (err) {
      // Log failed attempt
      await supabase.from("notification_triggers").insert({
        invoice_id: invoice.id,
        trigger_type: "overdue_reminder",
        channel,
        status: "failed",
        recipient,
        message_preview: messagePreview,
      });
      loadNotificationLog();
    } finally {
      setSending(false);
    }
  }

  async function sendAllOverdueReminders(channel: "email" | "telegram") {
    for (const inv of overdueInvoices) {
      await sendOverdueReminder(inv, channel);
    }
  }

  function calculateTotals() {
    let subtotal = 0;
    items.forEach((item) => {
      const amt = Number(item.quantity) * Number(item.unit_price);
      subtotal += amt;
    });
    const selectedClient = clients.find((c) => c.id === form.client_id);
    const companyState = "07";
    const clientState = selectedClient?.state_code || companyState;
    const gstAmount = subtotal * 0.18;
    let cgst = 0, sgst = 0, igst = 0;
    if (clientState === companyState) {
      cgst = gstAmount / 2;
      sgst = gstAmount / 2;
    } else {
      igst = gstAmount;
    }
    return { subtotal, cgst, sgst, igst, total: subtotal + cgst + sgst + igst };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { subtotal, cgst, sgst, igst, total } = calculateTotals();
    const invNum = `INV-2025-${String(invoices.length + 1).padStart(4, "0")}`;
    const { data: inv, error } = await supabase.from("invoices").insert({
      invoice_number: invNum,
      client_id: form.client_id,
      invoice_date: form.invoice_date,
      due_date: form.due_date || null,
      subtotal,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      total_amount: total,
      status: "draft",
      is_recurring: form.is_recurring,
      recurring_frequency: form.is_recurring ? form.recurring_frequency : null,
      notes: form.notes,
    }).select().single();

    if (!error && inv) {
      const itemPayload = items.map((it) => ({
        invoice_id: inv.id,
        description: it.description,
        hsn_sac_code: it.hsn_sac_code || null,
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
        gst_rate: Number(it.gst_rate),
        amount: Number(it.quantity) * Number(it.unit_price),
      }));
      await supabase.from("invoice_items").insert(itemPayload);

      // Auto-trigger invoice delivery notification
      await sendInvoiceDeliveryNotification(inv);

      setShowForm(false);
      setItems([{ description: "", hsn_sac_code: "", quantity: 1, unit_price: 0, gst_rate: 18 }]);
      loadData();
    }
  }

  async function sendInvoiceDeliveryNotification(invoice: any) {
    const client = clients.find((c) => c.id === invoice.client_id);
    const recipient = client?.email || "client@example.com";
    const messagePreview = `Your invoice ${invoice.invoice_number} for Rs.${Number(invoice.total_amount).toLocaleString("en-IN")} has been generated. Due date: ${invoice.due_date || "N/A"}.`;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-notification`;
      await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          trigger_type: "invoice_generated",
          invoice_id: invoice.id,
          channel: "email",
          recipient,
          message_preview: messagePreview,
          client_name: client?.name,
          invoice_number: invoice.invoice_number,
          total_amount: invoice.total_amount,
          due_date: invoice.due_date,
        }),
      });

      await supabase.from("notification_triggers").insert({
        invoice_id: invoice.id,
        trigger_type: "invoice_generated",
        channel: "email",
        status: "simulated",
        recipient,
        message_preview: messagePreview,
      });
      loadNotificationLog();
    } catch {
      // silently fail for auto-trigger
    }
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from("invoices").update({ status }).eq("id", id);
    if (status === "paid") {
      // Log payment received notification
      const inv = invoices.find((i) => i.id === id);
      if (inv) {
        await supabase.from("notification_triggers").insert({
          invoice_id: id,
          trigger_type: "payment_received",
          channel: "email",
          status: "simulated",
          recipient: inv.client?.email || "client@example.com",
          message_preview: `Payment received for invoice ${inv.invoice_number}. Thank you!`,
        });
        loadNotificationLog();
      }
    }
    loadData();
  }

  async function deleteInvoice(id: string) {
    await supabase.from("invoices").delete().eq("id", id);
    loadData();
  }

  const filtered = invoices.filter((inv) => {
    if (statusFilter !== "all" && inv.status !== statusFilter) return false;
    if (search) {
      return (
        inv.invoice_number?.toLowerCase().includes(search.toLowerCase()) ||
        inv.client?.name?.toLowerCase().includes(search.toLowerCase())
      );
    }
    return true;
  });

  const formatCurrency = (n: number) => "Rs." + n.toLocaleString("en-IN");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-500">GST-compliant invoice management</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 flex items-center gap-2"
          >
            <Bell className="w-4 h-4" />
            Notifications
            {overdueInvoices.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {overdueInvoices.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> New Invoice
          </button>
        </div>
      </div>

      {/* Overdue Alert Banner */}
      {overdueInvoices.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500" />
              <span className="text-sm font-medium text-rose-700">
                {overdueInvoices.length} overdue invoice{overdueInvoices.length > 1 ? "s" : ""} pending payment
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => sendAllOverdueReminders("email")}
                disabled={sending}
                className="bg-rose-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-rose-700 disabled:opacity-50 flex items-center gap-1"
              >
                <Send className="w-3 h-3" /> Email All
              </button>
              <button
                onClick={() => sendAllOverdueReminders("telegram")}
                disabled={sending}
                className="bg-sky-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-sky-700 disabled:opacity-50 flex items-center gap-1"
              >
                <MessageSquare className="w-3 h-3" /> Telegram All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Log Panel */}
      {showNotifications && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Notification Trigger Log</h2>
            <button onClick={() => setShowNotifications(false)} className="text-xs text-slate-500 hover:text-slate-700">Close</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 font-medium text-slate-600">Time</th>
                  <th className="text-left px-4 py-2 font-medium text-slate-600">Invoice</th>
                  <th className="text-left px-4 py-2 font-medium text-slate-600">Type</th>
                  <th className="text-left px-4 py-2 font-medium text-slate-600">Channel</th>
                  <th className="text-left px-4 py-2 font-medium text-slate-600">Status</th>
                  <th className="text-left px-4 py-2 font-medium text-slate-600">Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notificationLog.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 text-xs text-slate-500 whitespace-nowrap">{new Date(n.sent_at).toLocaleString()}</td>
                    <td className="px-4 py-2 text-xs font-medium text-slate-900">{n.invoice?.invoice_number}</td>
                    <td className="px-4 py-2 text-xs text-slate-600">{n.trigger_type.replace("_", " ")}</td>
                    <td className="px-4 py-2 text-xs text-slate-600 capitalize">{n.channel}</td>
                    <td className="px-4 py-2">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        n.status === "sent" ? "bg-emerald-100 text-emerald-700" :
                        n.status === "failed" ? "bg-rose-100 text-rose-700" :
                        "bg-amber-100 text-amber-700"
                      }`}>
                        {n.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-xs text-slate-500 max-w-xs truncate">{n.message_preview}</td>
                  </tr>
                ))}
                {notificationLog.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-400">No notifications sent yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoices..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
        >
          <option value="all">All Status</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Invoice #</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Client</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Due</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Amount</th>
                <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((inv) => {
                const today = new Date().toISOString().split("T")[0];
                const isOverdue = inv.due_date && inv.due_date < today && inv.status !== "paid";
                return (
                  <tr key={inv.id} className={`hover:bg-slate-50 ${isOverdue ? "bg-rose-50/30" : ""}`}>
                    <td className="px-4 py-3 font-medium text-slate-900">{inv.invoice_number}</td>
                    <td className="px-4 py-3 text-slate-600">{inv.client?.name}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{inv.invoice_date}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {inv.due_date || "—"}
                      {isOverdue && <span className="ml-1 text-[10px] text-rose-500 font-medium">OVERDUE</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{formatCurrency(Number(inv.total_amount))}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                        inv.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                        inv.status === 'overdue' || isOverdue ? 'bg-rose-100 text-rose-700' :
                        inv.status === 'sent' ? 'bg-sky-100 text-sky-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {inv.status === 'paid' && <CheckCircle className="w-3 h-3" />}
                        {(inv.status === 'overdue' || isOverdue) && <AlertCircle className="w-3 h-3" />}
                        {inv.status === 'sent' && <Send className="w-3 h-3" />}
                        {inv.status === 'draft' && <FileText className="w-3 h-3" />}
                        {isOverdue ? "Overdue" : inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/invoices/${inv.id}`} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600">
                          <Eye className="w-4 h-4" />
                        </Link>
                        {inv.status === "draft" && (
                          <button onClick={() => updateStatus(inv.id, "sent")} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600" title="Mark as Sent">
                            <Send className="w-4 h-4" />
                          </button>
                        )}
                        {inv.status === "sent" && (
                          <button onClick={() => updateStatus(inv.id, "paid")} className="p-1.5 hover:bg-slate-100 rounded-lg text-emerald-600" title="Mark as Paid">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {isOverdue && (
                          <>
                            <button onClick={() => sendOverdueReminder(inv, "email")} disabled={sending} className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-500" title="Send Email Reminder">
                              <Send className="w-4 h-4" />
                            </button>
                            <button onClick={() => sendOverdueReminder(inv, "telegram")} disabled={sending} className="p-1.5 hover:bg-sky-50 rounded-lg text-sky-500" title="Send Telegram Reminder">
                              <MessageSquare className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button onClick={() => deleteInvoice(inv.id)} className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">Create Invoice</h2>
              <button onClick={() => setShowForm(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Client</label>
                  <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" required>
                    <option value="">Select client</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Invoice Date</label>
                  <input type="date" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                  <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                  <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes..." className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="recurring" checked={form.is_recurring} onChange={(e) => setForm({ ...form, is_recurring: e.target.checked })} className="rounded" />
                <label htmlFor="recurring" className="text-sm text-slate-700">Recurring Invoice</label>
                {form.is_recurring && (
                  <select value={form.recurring_frequency} onChange={(e) => setForm({ ...form, recurring_frequency: e.target.value as any })} className="ml-2 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-sm">
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-700 mb-3">Line Items</h3>
                {items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 mb-2 items-end">
                    <div className="col-span-4">
                      <input value={item.description} onChange={(e) => {
                        const next = [...items]; next[idx].description = e.target.value; setItems(next);
                      }} placeholder="Description" className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm" required />
                    </div>
                    <div className="col-span-2">
                      <input value={item.hsn_sac_code} onChange={(e) => {
                        const next = [...items]; next[idx].hsn_sac_code = e.target.value; setItems(next);
                      }} placeholder="HSN/SAC" className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm" />
                    </div>
                    <div className="col-span-2">
                      <input type="number" value={item.quantity} onChange={(e) => {
                        const next = [...items]; next[idx].quantity = e.target.value; setItems(next);
                      }} placeholder="Qty" className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm" min="1" />
                    </div>
                    <div className="col-span-2">
                      <input type="number" value={item.unit_price} onChange={(e) => {
                        const next = [...items]; next[idx].unit_price = e.target.value; setItems(next);
                      }} placeholder="Price" className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm" min="0" />
                    </div>
                    <div className="col-span-2">
                      <input type="number" value={item.gst_rate} onChange={(e) => {
                        const next = [...items]; next[idx].gst_rate = e.target.value; setItems(next);
                      }} placeholder="GST%" className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded text-sm" min="0" />
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => setItems([...items, { description: "", hsn_sac_code: "", quantity: 1, unit_price: 0, gst_rate: 18 }])} className="text-xs text-slate-600 hover:text-slate-900 font-medium">
                  + Add another item
                </button>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 space-y-1 text-sm">
                {(() => {
                  const t = calculateTotals();
                  return (
                    <>
                      <div className="flex justify-between"><span className="text-slate-600">Subtotal</span><span className="font-medium">{formatCurrency(t.subtotal)}</span></div>
                      {t.cgst > 0 && <div className="flex justify-between"><span className="text-slate-600">CGST (9%)</span><span className="font-medium">{formatCurrency(t.cgst)}</span></div>}
                      {t.sgst > 0 && <div className="flex justify-between"><span className="text-slate-600">SGST (9%)</span><span className="font-medium">{formatCurrency(t.sgst)}</span></div>}
                      {t.igst > 0 && <div className="flex justify-between"><span className="text-slate-600">IGST (18%)</span><span className="font-medium">{formatCurrency(t.igst)}</span></div>}
                      <div className="flex justify-between pt-2 border-t border-slate-200"><span className="font-semibold text-slate-900">Total</span><span className="font-bold text-slate-900">{formatCurrency(t.total)}</span></div>
                    </>
                  );
                })()}
              </div>

              <button type="submit" className="w-full bg-slate-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800">
                Create Invoice
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
