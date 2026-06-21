import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { ArrowLeft, Download, Send, CheckCircle, FileText } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const pdfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    setLoading(true);
    const [{ data: inv }, { data: comp }] = await Promise.all([
      supabase
        .from("invoices")
        .select("*, client:clients(*), items:invoice_items(*)")
        .eq("id", id)
        .single(),
      supabase.from("company_settings").select("*").limit(1).single(),
    ]);
    setInvoice(inv);
    setCompany(comp);
    setLoading(false);
  }

  async function updateStatus(status: string) {
    await supabase.from("invoices").update({ status }).eq("id", id);
    loadData();
  }

  function generatePDF() {
    if (!invoice || !company) return;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text(company.company_name, 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`GSTIN: ${company.gstin || "N/A"}`, 14, 26);
    doc.text(company.address || "", 14, 30);
    doc.text(`Email: ${company.email || ""} | Phone: ${company.phone || ""}`, 14, 34);

    // Invoice title
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text("TAX INVOICE", pageWidth - 14, 20, { align: "right" });
    doc.setFontSize(10);
    doc.text(`Invoice #: ${invoice.invoice_number}`, pageWidth - 14, 26, { align: "right" });
    doc.text(`Date: ${invoice.invoice_date}`, pageWidth - 14, 30, { align: "right" });
    doc.text(`Due: ${invoice.due_date || "N/A"}`, pageWidth - 14, 34, { align: "right" });

    // Bill To
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Bill To:", 14, 45);
    doc.setFontSize(10);
    doc.text(invoice.client?.name || "", 14, 50);
    doc.text(`GSTIN: ${invoice.client?.gstin || "N/A"}`, 14, 54);
    doc.text(invoice.client?.billing_address || "", 14, 58);

    // Line items table
    const tableData = invoice.items?.map((item: any) => [
      item.description,
      item.hsn_sac_code || "—",
      item.quantity,
      `Rs.${Number(item.unit_price).toLocaleString("en-IN")}`,
      `${item.gst_rate}%`,
      `Rs.${Number(item.amount).toLocaleString("en-IN")}`,
    ]);

    autoTable(doc, {
      startY: 65,
      head: [["Description", "HSN/SAC", "Qty", "Unit Price", "GST", "Amount"]],
      body: tableData,
      theme: "grid",
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      styles: { fontSize: 9 },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;

    // Totals
    doc.setFontSize(10);
    doc.text(`Subtotal: Rs.${Number(invoice.subtotal).toLocaleString("en-IN")}`, pageWidth - 14, finalY + 10, { align: "right" });
    if (invoice.cgst_amount > 0) doc.text(`CGST: Rs.${Number(invoice.cgst_amount).toLocaleString("en-IN")}`, pageWidth - 14, finalY + 16, { align: "right" });
    if (invoice.sgst_amount > 0) doc.text(`SGST: Rs.${Number(invoice.sgst_amount).toLocaleString("en-IN")}`, pageWidth - 14, finalY + 22, { align: "right" });
    if (invoice.igst_amount > 0) doc.text(`IGST: Rs.${Number(invoice.igst_amount).toLocaleString("en-IN")}`, pageWidth - 14, finalY + 16, { align: "right" });
    doc.setFontSize(12);
    doc.setFont(undefined, "bold");
    doc.text(`Total: Rs.${Number(invoice.total_amount).toLocaleString("en-IN")}`, pageWidth - 14, finalY + 30, { align: "right" });

    // Footer
    doc.setFontSize(8);
    doc.setFont(undefined, "normal");
    doc.setTextColor(100, 116, 139);
    doc.text("This is a computer generated invoice.", pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: "center" });

    doc.save(`${invoice.invoice_number}.pdf`);
  }

  const formatCurrency = (n: number) => "Rs." + n.toLocaleString("en-IN");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!invoice) return <div>Invoice not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/invoices")} className="p-2 hover:bg-slate-100 rounded-lg">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{invoice.invoice_number}</h1>
            <p className="text-sm text-slate-500">GST Invoice</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {invoice.status === "draft" && (
            <button onClick={() => updateStatus("sent")} className="bg-sky-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-sky-700 flex items-center gap-2">
              <Send className="w-4 h-4" /> Mark Sent
            </button>
          )}
          {invoice.status === "sent" && (
            <button onClick={() => updateStatus("paid")} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> Mark Paid
            </button>
          )}
          <button onClick={generatePDF} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 flex items-center gap-2">
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>

      <div ref={pdfRef} className="bg-white rounded-xl border border-slate-200 p-8 max-w-3xl mx-auto">
        {/* Invoice Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{company?.company_name || "Vriddhi Tech Solutions"}</h2>
            <p className="text-xs text-slate-500 mt-1">GSTIN: {company?.gstin || "27AABCU9603R1ZX"}</p>
            <p className="text-xs text-slate-500">{company?.address || "402, Tower B, Cyber City, Gurgaon, Haryana - 122002"}</p>
            <p className="text-xs text-slate-500">{company?.email || "accounts@vriddhi.tech"} | {company?.phone || "+91-9876543210"}</p>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 mb-2">
              <FileText className="w-3 h-3" />
              {invoice.status.toUpperCase()}
            </div>
            <p className="text-sm font-semibold text-slate-900">TAX INVOICE</p>
            <p className="text-xs text-slate-500 mt-1">{invoice.invoice_number}</p>
            <p className="text-xs text-slate-500">Date: {invoice.invoice_date}</p>
            <p className="text-xs text-slate-500">Due: {invoice.due_date || "N/A"}</p>
          </div>
        </div>

        {/* Bill To */}
        <div className="mb-8">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Bill To</h3>
          <div className="bg-slate-50 rounded-lg p-4">
            <p className="font-semibold text-slate-900">{invoice.client?.name}</p>
            <p className="text-xs text-slate-600 mt-1">GSTIN: {invoice.client?.gstin || "N/A"}</p>
            <p className="text-xs text-slate-600">{invoice.client?.billing_address || ""}</p>
          </div>
        </div>

        {/* Items Table */}
        <table className="w-full text-sm mb-6">
          <thead className="bg-slate-900 text-white">
            <tr>
              <th className="text-left px-3 py-2 rounded-tl-lg">Description</th>
              <th className="text-left px-3 py-2">HSN/SAC</th>
              <th className="text-right px-3 py-2">Qty</th>
              <th className="text-right px-3 py-2">Unit Price</th>
              <th className="text-right px-3 py-2">GST</th>
              <th className="text-right px-3 py-2 rounded-tr-lg">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.items?.map((item: any) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 text-slate-900">{item.description}</td>
                <td className="px-3 py-2 text-slate-600">{item.hsn_sac_code || "—"}</td>
                <td className="px-3 py-2 text-right text-slate-600">{item.quantity}</td>
                <td className="px-3 py-2 text-right text-slate-600">{formatCurrency(Number(item.unit_price))}</td>
                <td className="px-3 py-2 text-right text-slate-600">{item.gst_rate}%</td>
                <td className="px-3 py-2 text-right font-medium text-slate-900">{formatCurrency(Number(item.amount))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-medium text-slate-900">{formatCurrency(Number(invoice.subtotal))}</span>
            </div>
            {invoice.cgst_amount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">CGST (9%)</span>
                <span className="font-medium text-slate-900">{formatCurrency(Number(invoice.cgst_amount))}</span>
              </div>
            )}
            {invoice.sgst_amount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">SGST (9%)</span>
                <span className="font-medium text-slate-900">{formatCurrency(Number(invoice.sgst_amount))}</span>
              </div>
            )}
            {invoice.igst_amount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">IGST (18%)</span>
                <span className="font-medium text-slate-900">{formatCurrency(Number(invoice.igst_amount))}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-200">
              <span className="text-slate-900">Total</span>
              <span className="text-slate-900">{formatCurrency(Number(invoice.total_amount))}</span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500">Notes: {invoice.notes}</p>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400">This is a computer generated invoice. No signature required.</p>
        </div>
      </div>
    </div>
  );
}
