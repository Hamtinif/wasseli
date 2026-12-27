"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, PackagePlus, Store } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { RetailerIncoming, Shipment } from "@/lib/types";
import { QrLabelSheet } from "@/components/QrLabelSheet";

export default function IntakeAndRetailerPage() {
  const { t } = useLang();
  const [tab, setTab] = useState<"walkin" | "retailer">("walkin");
  const [retailers, setRetailers] = useState<RetailerIncoming[]>([]);
  const [createdWalkin, setCreatedWalkin] = useState<Shipment | null>(null);

  // Walk-in 2-minute quick shipment form
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("+97150");
  const [destinationCity, setDestinationCity] = useState("Amman");
  const [packageCount, setPackageCount] = useState("2");
  const [weightKg, setWeightKg] = useState("42");
  const [description, setDescription] = useState("حقائب سفر شخصية / Personal Suitcases");
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "due">("paid");
  const [submitting, setSubmitting] = useState(false);

  // New retailer delivery form
  const [retailerName, setRetailerName] = useState("Home Centre UAE");
  const [retCustomerName, setRetCustomerName] = useState("");
  const [retCustomerPhone, setRetCustomerPhone] = useState("+96279");
  const [retDest, setRetDest] = useState("Amman");

  const loadState = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setRetailers(data.retailerDeliveries || []);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "retailer") setTab("retailer");
    }
    loadState();
  }, []);

  const computedPrice = Math.max(250, Math.round(Number(weightKg || 20) * 8 + Number(packageCount || 1) * 75));

  const submitWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "office_dropoff",
          senderName: senderName || t("عميل مكتب القوز", "Dubai Walk-in Customer"),
          senderPhone,
          destinationCity,
          packageCount: Number(packageCount),
          weightKg: Number(weightKg),
          description,
          priceAed: computedPrice,
          paymentStatus,
        }),
      });
      const data = await res.json();
      setCreatedWalkin(data.shipment);
      await loadState();
    } finally {
      setSubmitting(false);
    }
  };

  const createRetailerRef = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/shipments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "retailer_delivery",
        retailerName,
        customerName: retCustomerName || t("عميل متجر أثاث", "Retailer Customer"),
        customerPhone: retCustomerPhone,
        destinationCity: retDest,
        items: [
          { nameAr: "كنبة 3 مقاعد", nameEn: "3-Seater Sofa", expectedQty: 1 },
          { nameAr: "كراسي سفرة", nameEn: "Dining Chairs", expectedQty: 6 },
          { nameAr: "طاولة قهوة", nameEn: "Coffee Table", expectedQty: 1 },
        ],
      }),
    });
    setRetCustomerName("");
    await loadState();
  };

  const updateRetailerQty = async (rec: RetailerIncoming, itemId: string, receivedQty: number) => {
    const items = rec.items.map((it) => (it.id === itemId ? { ...it, receivedQty } : it));
    await fetch(`/api/retailer/${rec.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    await loadState();
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t("الاستلام المكتبي السريع وبوابة متاجر الأثاث", "Walk-In Quick Shipment & Retailer Portal")}
          </h1>
          <p className="page-subtitle">
            {t(
              "إتمام شحنات المكتب خلال أقل من دقيقتين + مطابقة تسليمات هوم سنتر و2XL وإصدار تقارير النواقص تلقائياً.",
              "Complete counter drop-offs in under 2 minutes, and audit incoming furniture from Home Centre or 2XL against packing lists."
            )}
          </p>
        </div>

        <div className="tabs">
          <button type="button" className={`tab-btn ${tab === "walkin" ? "active" : ""}`} onClick={() => setTab("walkin")}>
            <Clock size={15} /> {t("شحنة مكتب سريعة (< دقيقتين)", "2-Min Quick Shipment")}
          </button>
          <button type="button" id="tab-retailer-btn" className={`tab-btn ${tab === "retailer" ? "active" : ""}`} onClick={() => setTab("retailer")}>
            <Store size={15} /> {t("استلام المتاجر (هوم سنتر / 2XL)", "Retailer Deliveries")}
          </button>
        </div>
      </div>

      {tab === "walkin" && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          <form className="card" onSubmit={submitWalkin}>
            <div className="card-header">
              <h2 className="card-title">{t("نموذج الاستقبال السريع — دبي القوز", "Quick Shipment Counter Form")}</h2>
              <span className="badge badge-teal">{t("الهدف: < 120 ثانية", "Target: < 2 min")}</span>
            </div>

            <div className="field-grid">
              <div className="field">
                <label className="label">{t("اسم العميل", "Customer Name")}</label>
                <input
                  className="input"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={t("مثال: سامر حداد", "e.g. Samer Haddad")}
                  required
                />
              </div>
              <div className="field">
                <label className="label">{t("رقم الجوال (واتساب)", "Mobile Number")}</label>
                <input className="input mono" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label">{t("الوجهة بالأردن", "Destination in Jordan")}</label>
                <select className="select" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)}>
                  <option value="Amman">{t("عمّان — Amman", "Amman")}</option>
                  <option value="Zarqa">{t("الزرقاء — Zarqa", "Zarqa")}</option>
                  <option value="Irbid">{t("إربد — Irbid", "Irbid")}</option>
                  <option value="Aqaba">{t("العقبة — Aqaba", "Aqaba")}</option>
                </select>
              </div>
              <div className="field">
                <label className="label">{t("عدد الطرود / الحقائب", "Package Count")}</label>
                <input className="input mono" type="number" min={1} max={30} value={packageCount} onChange={(e) => setPackageCount(e.target.value)} />
              </div>
              <div className="field">
                <label className="label">{t("الوزن الإجمالي (كغم)", "Total Weight (kg)")}</label>
                <input className="input mono" type="number" min={1} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
              </div>
              <div className="field">
                <label className="label">{t("حالة الدفع", "Payment Status")}</label>
                <select className="select" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as "paid" | "due")}>
                  <option value="paid">{t("مدفوع بالمكتب (كاش / بطاقة)", "Paid at Counter")}</option>
                  <option value="due">{t("دفع عند الاستلام بالأردن (COD)", "Payment Due on Delivery")}</option>
                </select>
              </div>
              <div className="field field-full">
                <label className="label">{t("وصف المحتويات", "Contents Description")}</label>
                <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </div>

            <div className="card-subtle" style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>{t("السعر المحسوب فوراً:", "Instant Calculated Price:")}</span>
              <div style={{ textAlign: "end" }}>
                <strong className="mono" style={{ fontSize: "1.2rem", color: "var(--brand-copper)" }}>
                  AED {computedPrice}
                </strong>
                <div className="mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  ≈ JOD {Math.round(computedPrice * 0.193)}
                </div>
              </div>
            </div>

            <button type="submit" id="create-walkin-btn" className="btn btn-primary btn-lg" disabled={submitting} style={{ marginTop: 16, width: "100%" }}>
              <PackagePlus size={18} />
              <span>{t("إصدار الشحنة + ملصقات QR + إيصال واتساب", "Create Shipment, Print QR & Send WhatsApp Receipt")}</span>
            </button>
          </form>

          <div className="card">
            {createdWalkin ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="badge badge-success">
                    <CheckCircle2 size={14} /> {t("تم التسجيل وإرسال رابط التتبع!", "Registered & WhatsApp Sent!")}
                  </span>
                  <Link href={`/track/${createdWalkin.ref}`} className="btn btn-outline btn-sm">
                    {t("فتح التتبع", "Open Tracking")}
                  </Link>
                </div>
                <QrLabelSheet
                  shipmentRef={createdWalkin.ref}
                  destinationCity={createdWalkin.destinationCity}
                  packages={createdWalkin.packages}
                />
              </div>
            ) : (
              <div style={{ padding: "32px 12px", textAlign: "center", color: "var(--ink-secondary)" }}>
                <PackagePlus size={36} color="var(--brand-copper)" style={{ margin: "0 auto 12px" }} />
                <h3 style={{ margin: "0 0 6px" }}>{t("معاينة ملصقات QR والإيصال الرقمي", "QR Labels & Digital Receipt Preview")}</h3>
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  {t(
                    "بمجرد تسجيل طرود العميل ستظهر هنا ملصقات الـ QR الجاهزة للطابعة الحرارية ورابط التتبع الفوري.",
                    "Submit a walk-in shipment on the left to immediately print thermal QR labels and send the tracking link."
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "retailer" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Create New Incoming Retailer Reference */}
          <form className="card" onSubmit={createRetailerRef}>
            <div className="card-header">
              <h2 className="card-title">{t("إنشاء مرجع تسليم متجر إلى مستودع وصلّي", "Create Incoming Retailer Delivery Reference")}</h2>
            </div>
            <div className="field-grid">
              <div className="field">
                <label className="label">{t("المتجر", "Furniture Retailer")}</label>
                <select className="select" value={retailerName} onChange={(e) => setRetailerName(e.target.value)}>
                  <option value="Home Centre UAE">Home Centre UAE</option>
                  <option value="2XL Home Furniture">2XL Home Furniture</option>
                  <option value="IKEA Dubai">IKEA Dubai</option>
                  <option value="Pan Home">Pan Home</option>
                </select>
              </div>
              <div className="field">
                <label className="label">{t("اسم العميل", "Customer Name")}</label>
                <input className="input" value={retCustomerName} onChange={(e) => setRetCustomerName(e.target.value)} placeholder={t("مثال: ريم المجالي", "e.g. Reem Al-Majali")} required />
              </div>
              <div className="field">
                <label className="label">{t("جوال العميل", "Customer Mobile")}</label>
                <input className="input mono" value={retCustomerPhone} onChange={(e) => setRetCustomerPhone(e.target.value)} />
              </div>
              <div className="field">
                <label className="label">{t("الوجهة بالأردن", "Destination")}</label>
                <select className="select" value={retDest} onChange={(e) => setRetDest(e.target.value)}>
                  <option value="Amman">Amman</option>
                  <option value="Zarqa">Zarqa</option>
                  <option value="Irbid">Irbid</option>
                </select>
              </div>
            </div>
            <div className="card-subtle" style={{ marginTop: 12, fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
              <strong>{t("عنوان مستودع الاستلام:", "Warehouse Receiving Dock:")}</strong> Wasseli Hub — Al Quoz Industrial 3, Gate 4, Dubai • Sat–Thu 8:00 AM – 6:00 PM
            </div>
            <button type="submit" className="btn btn-teal" style={{ marginTop: 14 }}>
              <Store size={16} />
              <span>{t("إنشاء رقم مرجعي للمتجر", "Generate Retailer Delivery Reference")}</span>
            </button>
          </form>

          {/* Expected vs Received Retailer Reconciliation Cards */}
          {retailers.map((rec) => (
            <div key={rec.id} className="card">
              <div className="card-header" style={{ flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span className="badge badge-copper mono">{rec.deliveryRef}</span>
                    <span className="mono" style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>{rec.shipmentRef}</span>
                    <span
                      className={`badge ${
                        rec.status === "received_complete"
                          ? "badge-success"
                          : rec.status === "discrepancy_reported"
                          ? "badge-danger"
                          : "badge-warn"
                      }`}
                    >
                      {rec.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h3 className="card-title" style={{ marginTop: 6 }}>
                    {rec.retailerName} — {rec.customerName}
                  </h3>
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>{rec.receivingHours}</div>
              </div>

              {rec.discrepancyNote && (
                <div
                  className="card-subtle"
                  style={{
                    background: "var(--status-danger-bg)",
                    borderColor: "var(--status-danger)",
                    color: "var(--status-danger)",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 14,
                    fontWeight: 600,
                  }}
                >
                  <AlertTriangle size={17} />
                  <span>{rec.discrepancyNote}</span>
                </div>
              )}

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t("الصنف", "Item")}</th>
                      <th>{t("المتوقع بالفاتورة", "Expected")}</th>
                      <th>{t("المستلم فعلياً", "Received")}</th>
                      <th>{t("الحالة", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rec.items.map((item) => {
                      const missing = item.expectedQty - item.receivedQty;
                      return (
                        <tr key={item.id}>
                          <td style={{ fontWeight: 600 }}>{t(item.nameAr, item.nameEn)}</td>
                          <td className="mono">{item.expectedQty}</td>
                          <td>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: "2px 8px" }}
                                onClick={() => updateRetailerQty(rec, item.id, Math.max(0, item.receivedQty - 1))}
                              >
                                −
                              </button>
                              <span className="mono" style={{ fontWeight: 700, minWidth: 20, textAlign: "center" }}>
                                {item.receivedQty}
                              </span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: "2px 8px" }}
                                onClick={() => updateRetailerQty(rec, item.id, item.receivedQty + 1)}
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td>
                            {missing <= 0 ? (
                              <span className="badge badge-success">{t("مكتمل", "Complete")}</span>
                            ) : (
                              <span className="badge badge-danger">
                                {t(`ناقص ${missing}`, `Missing ${missing}`)}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
