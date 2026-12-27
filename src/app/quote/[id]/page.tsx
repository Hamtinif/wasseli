"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  RefreshCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Quotation } from "@/lib/types";

export default function DigitalQuotationPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLang();
  const [quote, setQuote] = useState<Quotation | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const loadQuote = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/quotes/${id}`);
      if (res.ok) setQuote(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAction = async (action: "accept" | "reject" | "request_changes") => {
    setActing(true);
    try {
      const res = await fetch(`/api/quotes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const data = await res.json();
        setQuote(data.quote);
      }
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card">{t("جاري تحميل عرض السعر...", "Loading quotation...")}</div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="container page-section">
        <div className="card">
          <h2>{t("لم يتم العثور على عرض السعر", "Quotation not found")}</h2>
          <Link href="/quote" className="btn btn-primary" style={{ marginTop: 12 }}>
            {t("إنشاء عرض سعر جديد", "Create New Quote")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
            <span className="badge badge-teal mono">{quote.id}</span>
            <span
              className={`badge ${
                quote.status === "accepted"
                  ? "badge-success"
                  : quote.status === "rejected"
                  ? "badge-danger"
                  : "badge-warn"
              }`}
            >
              {quote.status === "accepted"
                ? t("معتمد — تم إنشاء الشحنة", "Accepted — Shipment Created")
                : quote.status === "rejected"
                ? t("مرفوض", "Rejected")
                : quote.status === "revision_requested"
                ? t("طلب تعديل", "Changes Requested")
                : t("عرض سعر جاهز للاعتماد", "Ready for Approval")}
            </span>
          </div>
          <h1 className="page-title">
            {t("عرض السعر الرقمي — وصلّي من أربيلا", "Digital Quotation — Wasseli by Arabella")}
          </h1>
          <p className="page-subtitle">
            {quote.originEmirate} → {quote.destinationCity} • {quote.senderName} •{" "}
            <span className="mono">{quote.totalVolumeM3} m³</span>
          </p>
        </div>

        {quote.shipmentRef && (
          <Link href={`/track/${quote.shipmentRef}`} className="btn btn-dark btn-lg">
            <span>{t("تتبع الشحنة", "Track Shipment")} {quote.shipmentRef}</span>
          </Link>
        )}
      </div>

      {quote.shipmentRef && (
        <div
          className="card"
          style={{
            marginBottom: 20,
            background: "var(--status-success-bg)",
            borderColor: "var(--status-success)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, color: "var(--status-success)" }}>
              {t(
                `تم اعتماد العرض وإنشاء الشحنة ${quote.shipmentRef} وجدولة فريق التغليف تلقائياً!`,
                `Quotation accepted! Shipment ${quote.shipmentRef}, QR packages, and packing job were created automatically.`
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href={`/track/${quote.shipmentRef}`} className="btn btn-teal btn-sm">
              {t("بوابة تتبع العميل", "Customer Tracking")}
            </Link>
            <Link href="/packing" className="btn btn-dark btn-sm">
              {t("فتح بوابة التغليف والـ QR", "Open Packing & QR Portal")}
            </Link>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ gridTemplateColumns: "1.2fr 0.8fr", alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              {t("قائمة المحتويات المفصّلة", "Itemized Inventory")}
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("القطعة", "Item")}</th>
                    <th>{t("الغرفة", "Room")}</th>
                    <th>{t("الكمية", "Qty")}</th>
                    <th>{t("الحجم التقديري", "Est. Volume")}</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{t(item.nameAr, item.nameEn)}</td>
                      <td>{item.room}</td>
                      <td className="mono">{item.quantity}</td>
                      <td className="mono">{(item.volumeM3 * item.quantity).toFixed(2)} m³</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 10 }}>
              {t("الخدمات المشمولة والشروط الجمركية", "Inclusions, Transit Window & Customs Treatment")}
            </h3>
            <div className="grid-2" style={{ gap: 12, fontSize: "0.9rem" }}>
              <div className="card-subtle">
                <div style={{ fontWeight: 700, marginBottom: 6, color: "var(--status-success)" }}>
                  {t("مشمول في العرض", "Included Services")}
                </div>
                <ul style={{ margin: 0, paddingInlineStart: 18, color: "var(--ink-secondary)" }}>
                  <li>{t("تغليف احترافي وملصقات QR لكل قطعة", "Protective packing & QR labels per package")}</li>
                  <li>{t("استلام من الموقع وتخزين بمستودع دبي", "UAE pickup & Dubai hub consolidation")}</li>
                  <li>{t("توثيق صور الأثاث قبل الفك", "Pre-dismantle photo documentation")}</li>
                  <li>{t("توصيل وتنزيل في الأردن", "Last-mile delivery in Jordan")}</li>
                </ul>
              </div>
              <div className="card-subtle">
                <div style={{ fontWeight: 700, marginBottom: 6, color: "var(--brand-teal)" }}>
                  {t("الجمارك ونافذة الوصول", "Customs & Transit Window")}
                </div>
                <div style={{ color: "var(--ink-secondary)", display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Clock size={15} /> {quote.estimatedWindow}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <ShieldCheck size={15} />
                    {t(
                      "الأثاث المستعمل للأردنيين العائدين يخضع لإعفاءات الجمارك الأردنية عند توفر الوثائق.",
                      "Used household goods qualify for Jordan returning-resident customs exemptions where eligible."
                    )}
                  </span>
                  <span>
                    {t("صلاحية عرض السعر حتى:", "Quotation valid until:")}{" "}
                    <strong className="mono">{quote.validUntil}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              {t("تفصيل التكلفة", "Price Breakdown")}
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.94rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("الشحن والنقل البري", "Transportation")}</span>
                <strong className="mono">AED {quote.pricing.transportationAed.toLocaleString()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("التغليف", "Packing")}</span>
                <strong className="mono">AED {quote.pricing.packingAed.toLocaleString()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("الفك والتركيب", "Dismantling")}</span>
                <strong className="mono">AED {quote.pricing.dismantlingAed.toLocaleString()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("التوصيل داخل الأردن", "Delivery in Jordan")}</span>
                <strong className="mono">AED {quote.pricing.jordanDeliveryAed.toLocaleString()}</strong>
              </div>
              <div
                style={{
                  borderTop: "2px solid var(--ink-primary)",
                  paddingTop: 12,
                  marginTop: 6,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontWeight: 800, fontSize: "1rem" }}>{t("الإجمالي", "Total")}</span>
                <div style={{ textAlign: "end" }}>
                  <div className="mono" style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--brand-copper)" }}>
                    AED {quote.pricing.totalAed.toLocaleString()}
                  </div>
                  <div className="mono" style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                    ≈ JOD {quote.pricing.totalJod.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {quote.status !== "accepted" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  id="accept-quote-btn"
                  className="btn btn-primary btn-lg"
                  disabled={acting}
                  onClick={() => handleAction("accept")}
                >
                  <CheckCircle2 size={18} />
                  <span>{t("اعتماد عرض السعر وبدء الشحنة", "Accept Quotation & Start Shipment")}</span>
                </button>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={acting}
                    onClick={() => handleAction("request_changes")}
                  >
                    <RefreshCcw size={15} />
                    <span>{t("طلب تعديل", "Request Changes")}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={acting}
                    onClick={() => handleAction("reject")}
                  >
                    <XCircle size={15} />
                    <span>{t("رفض", "Reject")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* WhatsApp Shareable Preview */}
          <div className="card-dark">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, color: "#6ee7b7" }}>
              <MessageCircle size={18} />
              <strong>{t("معاينة رسالة واتساب التلقائية للعميل", "Automated WhatsApp Quote Message")}</strong>
            </div>
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--ink-on-dark-muted)", lineHeight: 1.6 }}>
              {t(
                `مرحباً ${quote.senderName} 👋 عرض السعر رقم ${quote.id} لشحنتك من ${quote.originEmirate} إلى ${quote.destinationCity} جاهز بقيمة ${quote.pricing.totalAed} درهم (≈ ${quote.pricing.totalJod} دينار). يمكنك المراجعة والاعتماد مباشرة عبر الرابط.`,
                `Hello ${quote.senderName} 👋 Your quotation ${quote.id} (${quote.originEmirate} → ${quote.destinationCity}) is ready for AED ${quote.pricing.totalAed} (≈ JOD ${quote.pricing.totalJod}). Review & accept online.`
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
