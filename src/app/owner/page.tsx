"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calendar,
  MessageCircle,
  Send,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import {
  DriverReconciliation,
  InspectionBooking,
  PackingJob,
  Quotation,
  Shipment,
  TruckTrip,
  WhatsAppLog,
} from "@/lib/types";

interface OwnerKpis {
  monthlyRevenueAed: number;
  monthlyProfitAed: number;
  activeShipments: number;
  pendingQuotations: number;
  trucksInTransit: number;
  uaeWarehouseUtilizationPct: number;
  outstandingPaymentsAed: number;
  missingPackages: number;
  openComplaints: number;
  onTimeDeliveryPct: number;
}

interface AiReply {
  answerAr: string;
  answerEn: string;
  records: { label: string; href: string }[];
}

const SAMPLE_QUESTIONS = [
  "قديش في عنا شحنات جاهزة تطلع على الأردن؟",
  "مين من السواقين لسه ما سلّم التحصيل؟",
  "أي شاحنة حققت أعلى ربح الشهر الماضي؟",
  "شو الشحنات اللي صارلها أكثر من أسبوع بالمستودع؟",
  "قديش ضايل مساحة بالشاحنة الجاي؟",
];

export default function OwnerDashboardPage() {
  const { t } = useLang();
  const [kpis, setKpis] = useState<OwnerKpis | null>(null);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [quotes, setQuotes] = useState<Quotation[]>([]);
  const [trips, setTrips] = useState<TruckTrip[]>([]);
  const [recons, setRecons] = useState<DriverReconciliation[]>([]);
  const [packingJobs, setPackingJobs] = useState<PackingJob[]>([]);
  const [waLogs, setWaLogs] = useState<WhatsAppLog[]>([]);
  const [inspections, setInspections] = useState<InspectionBooking[]>([]);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSaved, setWebhookSaved] = useState(false);

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiReply, setAiReply] = useState<AiReply | null>(null);
  const [asking, setAsking] = useState(false);

  const loadState = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setKpis(data.kpis);
    setShipments(data.shipments || []);
    setQuotes(data.quotes || []);
    setTrips(data.trips || []);
    setRecons(data.driverReconciliations || []);
    setPackingJobs(data.packingJobs || []);
    setWaLogs(data.whatsappLogs || []);
    setInspections(data.inspections || []);
    setWebhookUrl(data.scheduleWebhookUrl || "");
  };

  const saveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_webhook", scheduleWebhookUrl: webhookUrl }),
    });
    setWebhookSaved(true);
    setTimeout(() => setWebhookSaved(false), 3000);
  };

  useEffect(() => {
    loadState();
  }, []);

  const askAi = async (promptText?: string) => {
    const q = (promptText ?? aiQuestion).trim();
    if (!q) return;
    setAiQuestion(q);
    setAsking(true);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      if (res.ok) setAiReply(await res.json());
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t("لوحة المالك، المالية، والمساعد الذكي", "Owner OS, Financial Ledger & Arabic AI Assistant")}
          </h1>
          <p className="page-subtitle">
            {t(
              "أدر كامل عملية الشحن الإمارات–الأردن من هاتفك: ربحية كل شحنة وشاحنة، عهدة السائقين، وذكاء اصطناعي يجيب من السجلات الفعلية.",
              "Run the entire UAE–Jordan operation from your phone: per-shipment margins, driver cash vs. customer receivables, and live AI queries."
            )}
          </p>
        </div>
      </div>

      {/* Executive KPI Grid */}
      {kpis && (
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("إيرادات الشهر (AED)", "Monthly Revenue")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, marginTop: 4 }}>
              AED {kpis.monthlyRevenueAed.toLocaleString()}
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("ربح المساهمة (AED)", "Contribution Profit")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--status-success)", marginTop: 4 }}>
              AED {kpis.monthlyProfitAed.toLocaleString()}
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("شحنات نشطة / عروض معلقة", "Active / Pending Quotes")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, marginTop: 4 }}>
              {kpis.activeShipments} <span style={{ fontSize: "0.95rem", color: "var(--brand-copper)" }}>/ {kpis.pendingQuotations}</span>
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("الالتزام بالمواعيد / إشغال دبي", "On-Time / UAE Hub")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--brand-teal)", marginTop: 4 }}>
              {kpis.onTimeDeliveryPct}% <span style={{ fontSize: "0.95rem", color: "var(--ink-muted)" }}>/ {kpis.uaeWarehouseUtilizationPct}%</span>
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("شاحنات بالطريق", "Trucks in Transit")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, marginTop: 4 }}>{kpis.trucksInTransit}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("ذمم عملاء قائمة", "Outstanding Payments")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--status-warn)", marginTop: 4 }}>
              AED {kpis.outstandingPaymentsAed.toLocaleString()}
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("طرود مفقودة قيد التحقيق", "Missing Packages")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--status-danger)", marginTop: 4 }}>
              {kpis.missingPackages}
            </div>
          </div>
          <div className="card">
            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("شكاوى وملاحظات مفتوحة", "Open Complaints")}</div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, marginTop: 4 }}>{kpis.openComplaints}</div>
          </div>
        </div>
      )}

      {/* Owner Arabic & English AI Assistant */}
      <div className="card-dark" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, color: "#f7b594" }}>
          <Sparkles size={20} />
          <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
            {t("المساعد الذكي للمالك — اسأل بالعربية مباشرة من السجلات الفعلية", "Owner AI Operations Assistant — Live Database Queries")}
          </h2>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askAi(q)}
              style={{
                background: "rgba(255,255,255,0.1)",
                color: "var(--ink-on-dark)",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: 999,
                padding: "6px 12px",
                fontSize: "0.82rem",
                cursor: "pointer",
              }}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAi();
          }}
          style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
        >
          <input
            id="owner-ai-input"
            className="input"
            style={{ flex: "1 1 260px", background: "rgba(255,255,255,0.95)", color: "#102030" }}
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder={t("اسأل مثلاً: مين من السواقين لسه ما سلّم التحصيل؟", "Ask e.g. Which drivers still hold cash?")}
          />
          <button type="submit" id="owner-ai-submit" className="btn btn-primary" disabled={asking}>
            <Send size={16} />
            <span>{asking ? t("جاري التحليل...", "Querying...") : t("اسأل", "Ask AI")}</span>
          </button>
        </form>

        {aiReply && (
          <div
            id="owner-ai-reply"
            style={{
              marginTop: 14,
              background: "rgba(255,255,255,0.08)",
              borderRadius: 12,
              padding: 14,
              borderInlineStart: "4px solid #C85A28",
            }}
          >
            <div style={{ fontWeight: 600, fontSize: "0.96rem", lineHeight: 1.6 }}>
              {t(aiReply.answerAr, aiReply.answerEn)}
            </div>
            {aiReply.records.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
                {aiReply.records.map((rec) => (
                  <Link
                    key={rec.label}
                    href={rec.href}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      fontSize: "0.84rem",
                      color: "#f7b594",
                      textDecoration: "underline",
                    }}
                  >
                    <span>→ {rec.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Per-Shipment Profitability Ledger */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h2 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <TrendingUp size={19} color="var(--status-success)" />
            {t("ربحية كل شحنة قبل المصاريف الإدارية (AED)", "Per-Shipment Profitability Ledger (AED)")}
          </h2>
          <span className="badge badge-teal">{t("سجل مالي لكل شحنة", "Unit Economics")}</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("الشحنة", "Shipment")}</th>
                <th>{t("الإيراد (عرض+إضافات)", "Revenue")}</th>
                <th>{t("التغليف + الاستلام", "Pack + Pickup")}</th>
                <th>{t("نصيب الشاحنة", "Truck Alloc.")}</th>
                <th>{t("تخليص + توصيل أردن", "Clear + JO Del")}</th>
                <th>{t("ربح المساهمة", "Contribution Profit")}</th>
                <th>{t("الهامش %", "Margin %")}</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => {
                const rev = s.financials.quoteRevenueAed + s.financials.extraServicesAed;
                const c = s.financials.costsAed;
                const totalCost =
                  c.packingContractor +
                  c.uaeCollection +
                  c.allocatedTruck +
                  c.clearanceHandling +
                  c.jordanDelivery;
                const profit = rev - totalCost;
                const margin = rev > 0 ? ((profit / rev) * 100).toFixed(1) : "0.0";
                return (
                  <tr key={s.ref}>
                    <td>
                      <Link href={`/track/${s.ref}`} className="mono" style={{ fontWeight: 700, color: "var(--brand-copper)" }}>
                        {s.ref}
                      </Link>
                      <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>{s.senderName}</div>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>{rev.toLocaleString()}</td>
                    <td className="mono">{(c.packingContractor + c.uaeCollection).toLocaleString()}</td>
                    <td className="mono">{c.allocatedTruck.toLocaleString()}</td>
                    <td className="mono">{(c.clearanceHandling + c.jordanDelivery).toLocaleString()}</td>
                    <td className="mono" style={{ fontWeight: 800, color: "var(--status-success)" }}>
                      AED {profit.toLocaleString()}
                    </td>
                    <td>
                      <span className="badge badge-success mono">{margin}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Driver Cash Reconciliation vs Customer Receivables + Truck Profitability */}
      <div className="grid-2" style={{ marginBottom: 24, alignItems: "start" }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Wallet size={18} color="var(--brand-copper)" />
              {t("مطابقة عهدة السائقين مقابل ذمم العملاء (JOD)", "Driver Cash Reconciliation (JOD)")}
            </h2>
          </div>
          <p style={{ margin: "0 0 12px", fontSize: "0.84rem", color: "var(--ink-secondary)" }}>
            {t(
              "فصل محاسبي صارم بين النقد الذي ما زال بحوزة السائق والذمة المتبقية على العميل.",
              "Strict financial separation between cash still held by a driver vs. uncollected customer receivables."
            )}
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("السائق", "Driver")}</th>
                  <th>{t("المتوقع", "Expected")}</th>
                  <th>{t("المحصّل", "Collected")}</th>
                  <th>{t("المسلّم", "Handed Over")}</th>
                  <th>{t("بحوزة السائق", "Driver Holds")}</th>
                  <th>{t("ذمة عميل", "Cust. Receivable")}</th>
                </tr>
              </thead>
              <tbody>
                {recons.map((r) => (
                  <tr key={r.driverName}>
                    <td style={{ fontWeight: 700 }}>{r.driverName}</td>
                    <td className="mono">{r.expectedJod}</td>
                    <td className="mono">{r.collectedJod}</td>
                    <td className="mono">{r.handedOverJod}</td>
                    <td>
                      <span className={`badge mono ${r.driverCashHeldJod > 0 ? "badge-danger" : "badge-success"}`}>
                        JOD {r.driverCashHeldJod}
                      </span>
                    </td>
                    <td>
                      <span className={`badge mono ${r.customerReceivableJod > 0 ? "badge-warn" : "badge-neutral"}`}>
                        JOD {r.customerReceivableJod}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <BarChart3 size={18} color="var(--brand-teal)" />
              {t("ربحية الشاحنات ومستحقات شركات التغليف", "Truck Profit & Contractor Payables")}
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {trips.map((tr) => {
              const profit = tr.totalRevenueAed - tr.truckCostAed;
              return (
                <div key={tr.id} className="card-subtle" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div>
                    <div className="mono" style={{ fontWeight: 700 }}>{tr.id}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                      {tr.driverName} • {Math.round((tr.allocatedM3 / tr.capacityM3) * 100)}% {t("امتلاء", "full")}
                    </div>
                  </div>
                  <div style={{ textAlign: "end" }}>
                    <div className="mono" style={{ fontWeight: 800, color: "var(--status-success)" }}>
                      + AED {profit.toLocaleString()}
                    </div>
                    <div className="mono" style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                      Rev {tr.totalRevenueAed.toLocaleString()} / Cost {tr.truckCostAed.toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 10, marginTop: 4 }}>
              <div style={{ fontSize: "0.84rem", fontWeight: 700, marginBottom: 6 }}>
                {t("مستحقات شركات التغليف النشطة", "Active Packing Partner Payables")}
              </div>
              {packingJobs.map((pj) => (
                <div key={pj.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", paddingBlock: 4 }}>
                  <span>{pj.partnerName} ({pj.shipmentRef})</span>
                  <strong className="mono">AED {pj.contractorRateAed}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Pending Quotations & WhatsApp Automation Audit Log */}
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t("عروض الأسعار الأخيرة", "Recent Quotations Pipeline")}</h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {quotes.map((q) => (
              <Link
                key={q.id}
                href={`/quote/${q.id}`}
                className="card-subtle"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>
                    <span className="mono">{q.id}</span> — {q.senderName}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                    {q.originEmirate} → {q.destinationCity} • {q.totalVolumeM3} m³
                  </div>
                </div>
                <div style={{ textAlign: "end" }}>
                  <div className="mono" style={{ fontWeight: 700 }}>AED {q.pricing.totalAed.toLocaleString()}</div>
                  <span className={`badge ${q.status === "accepted" ? "badge-success" : "badge-warn"}`}>{q.status}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <MessageCircle size={18} color="var(--status-success)" />
              {t("سجل رسائل واتساب التلقائية", "Automated WhatsApp Dispatch Log")}
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {waLogs.slice(0, 6).map((w) => (
              <div key={w.id} className="card-subtle">
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  <span>{w.recipientName} (<span className="mono">{w.recipientPhone}</span>)</span>
                  {w.shipmentRef && <span className="mono">{w.shipmentRef}</span>}
                </div>
                <div style={{ fontWeight: 700, fontSize: "0.86rem", marginTop: 3 }}>{t(w.eventAr, w.eventEn)}</div>
                <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)", marginTop: 2 }}>{w.messagePreview}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scheduled Video Surveys & Home Inspections + External Calendar API Webhook */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header" style={{ flexWrap: "wrap" }}>
          <h2 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={18} color="var(--brand-teal)" />
            {t("مواعيد المعاينة المحجوزة وربط API التقويم", "Booked Inspections & External Schedule API Webhook")}
          </h2>
          <span className="badge badge-teal mono">{inspections.length} {t("مواعيد", "booked")}</span>
        </div>

        <form onSubmit={saveWebhook} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          <input
            className="input mono"
            style={{ flex: "1 1 280px" }}
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://api.cal.com/... or https://hook.eu2.make.com/... (Optional Schedule API Webhook)"
          />
          <button type="submit" className="btn btn-dark btn-sm">
            {webhookSaved ? t("تم حفظ الربط ✓", "Webhook Saved ✓") : t("ربط جدول المواعيد بالـ API", "Save Schedule API URL")}
          </button>
        </form>

        {inspections.length === 0 ? (
          <div className="card-subtle" style={{ fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
            {t("لا توجد مواعيد معاينة محجوزة حتى الآن — أي موعد يحجزه العميل من صفحة عرض السعر يظهر هنا فوراً ويُرسل للـ API.", "No inspections booked yet — appointments booked from /quote appear here instantly and sync to your Schedule API.")}
          </div>
        ) : (
          <div className="grid-2" style={{ gap: 10 }}>
            {inspections.map((ins) => (
              <div key={ins.id} className="card-subtle">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="mono" style={{ fontWeight: 700 }}>{ins.id} • {ins.date} {ins.timeSlot}</span>
                  <span className={`badge ${ins.mode === "video_call" ? "badge-teal" : "badge-copper"}`}>
                    {ins.mode === "video_call" ? t("مكالمة فيديو", "Video Call") : t("زيارة منزلية", "Home Visit")}
                  </span>
                </div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{ins.customerName} — <span className="mono">{ins.customerPhone}</span></div>
                <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>{ins.emirate} {ins.area} {ins.notes ? `• ${ins.notes}` : ""}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
