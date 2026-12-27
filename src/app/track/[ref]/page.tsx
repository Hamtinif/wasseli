"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { MilestoneKey, Shipment } from "@/lib/types";

const MILESTONES: { key: MilestoneKey; ar: string; en: string }[] = [
  { key: "quotation_accepted", ar: "اعتماد عرض السعر", en: "Quotation accepted" },
  { key: "collection_scheduled", ar: "جدولة موعد الاستلام", en: "Collection scheduled" },
  { key: "packed_and_collected", ar: "التغليف والاستلام من الموقع", en: "Packed and collected" },
  { key: "received_uae_warehouse", ar: "الاستلام في مستودع الإمارات", en: "Received at UAE warehouse" },
  { key: "loaded_onto_truck", ar: "التحميل على الشاحنة المجمّعة", en: "Loaded onto truck" },
  { key: "departed_uae", ar: "مغادرة الإمارات", en: "Departed UAE" },
  { key: "in_transit", ar: "في الطريق عبر الترانزيت", en: "In transit" },
  { key: "customs_clearance", ar: "التخليص الجمركي", en: "Customs clearance" },
  { key: "amman_warehouse", ar: "الوصول لمستودع عمّان", en: "Amman warehouse" },
  { key: "out_for_delivery", ar: "خرج للتسليم المحلي", en: "Out for delivery" },
  { key: "delivered", ar: "تم التسليم بنجاح", en: "Delivered" },
];

export default function ShipmentDetailTrackPage() {
  const { ref } = useParams<{ ref: string }>();
  const { t } = useLang();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"timeline" | "packages" | "location" | "finance">("timeline");

  // Jordan location confirmation form state
  const [area, setArea] = useState("Abdoun");
  const [buildingDetails, setBuildingDetails] = useState("");
  const [floor, setFloor] = useState("3rd Floor");
  const [hasElevator, setHasElevator] = useState(true);
  const [preferredWindow, setPreferredWindow] = useState("2:00 PM – 5:00 PM");
  const [alternateRecipient, setAlternateRecipient] = useState("");
  const [savingLoc, setSavingLoc] = useState(false);

  const loadShipment = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/shipments/${encodeURIComponent(ref)}`);
      if (res.ok) {
        const data: Shipment = await res.json();
        setShipment(data);
        setArea(data.jordanLocation.area || data.destinationCity);
        setBuildingDetails(data.jordanLocation.buildingDetails || "");
        setFloor(data.jordanLocation.floor || "3rd Floor");
        setHasElevator(data.jordanLocation.hasElevator);
        setPreferredWindow(data.jordanLocation.preferredWindow || "2:00 PM – 5:00 PM");
        setAlternateRecipient(data.jordanLocation.alternateRecipient || "");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShipment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  const confirmJordanLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipment) return;
    setSavingLoc(true);
    try {
      const res = await fetch(`/api/shipments/${shipment.ref}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_jordan_location",
          area,
          buildingDetails,
          floor,
          hasElevator,
          preferredWindow,
          alternateRecipient,
          gpsLat: 31.9462,
          gpsLng: 35.8886,
        }),
      });
      if (res.ok) setShipment(await res.json());
    } finally {
      setSavingLoc(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card">{t("جاري تحميل بيانات الشحنة...", "Loading shipment details...")}</div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="container page-section">
        <div className="card">
          <h2>{t("لم يتم العثور على شحنة بهذا الرقم", "Shipment not found")}</h2>
          <Link href="/track" className="btn btn-primary" style={{ marginTop: 12 }}>
            {t("العودة للبحث", "Back to Tracker")}
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = MILESTONES.findIndex((m) => m.key === shipment.currentMilestone);
  const scannedUae = shipment.packages.filter((p) => p.scannedAtUaeWarehouse).length;
  const loadedCount = shipment.packages.filter((p) => Boolean(p.loadedOnTripId)).length;
  const missingCount = shipment.packages.filter((p) => p.condition === "missing").length;

  return (
    <div className="container page-section">
      {/* Header Banner */}
      <div className="card-dark" style={{ marginBottom: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div>
            <div style={{ fontSize: "0.84rem", color: "var(--ink-on-dark-muted)", marginBottom: 4 }}>
              {shipment.originEmirate} → {shipment.destinationCity} • {shipment.estimatedDeliveryWindow}
            </div>
            <h1 className="mono" style={{ margin: 0, fontSize: "clamp(1.5rem, 3vw, 2.1rem)" }}>
              {shipment.ref}
            </h1>
            <div style={{ marginTop: 8, fontSize: "0.92rem", color: "var(--ink-on-dark-muted)" }}>
              {t("المرسل:", "Sender:")} {shipment.senderName} • {t("المستلم:", "Recipient:")} {shipment.recipientName}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ background: "rgba(255,255,255,0.08)", padding: "10px 14px", borderRadius: 12 }}>
              <div style={{ fontSize: "0.74rem", color: "var(--ink-on-dark-muted)" }}>{t("الطرود", "Packages")}</div>
              <div className="mono" style={{ fontSize: "1.15rem", fontWeight: 800 }}>
                {shipment.packages.length} {t("طرد", "pcs")}
              </div>
            </div>
            <div style={{ background: "rgba(255,255,255,0.08)", padding: "10px 14px", borderRadius: 12 }}>
              <div style={{ fontSize: "0.74rem", color: "var(--ink-on-dark-muted)" }}>{t("المتبقي عند الاستلام", "COD Due")}</div>
              <div className="mono" style={{ fontSize: "1.15rem", fontWeight: 800, color: "#f7b594" }}>
                JOD {shipment.financials.codRemainingJod}
              </div>
            </div>
          </div>
        </div>
      </div>

      {missingCount > 0 && (
        <div
          className="card"
          style={{
            marginBottom: 18,
            background: "var(--status-danger-bg)",
            borderColor: "var(--status-danger)",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <AlertTriangle size={22} color="var(--status-danger)" />
          <div>
            <strong style={{ color: "var(--status-danger)" }}>
              {t(
                `تنبيه: يوجد ${missingCount} طرد قيد التحقيق التلقائي`,
                `Alert: ${missingCount} package under automatic missing-item investigation`
              )}
            </strong>
            <div style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
              {t(
                "تم ربط الطرد بآخر نقطة مسح مؤكدة وإبلاغ مشرف مستودع عمّان.",
                "Linked to its last confirmed scan point and escalated to the Amman warehouse supervisor."
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 20 }}>
        <button type="button" className={`tab-btn ${activeTab === "timeline" ? "active" : ""}`} onClick={() => setActiveTab("timeline")}>
          <Truck size={15} /> {t("المراحل الـ 11", "11-Step Progress")}
        </button>
        <button type="button" className={`tab-btn ${activeTab === "packages" ? "active" : ""}`} onClick={() => setActiveTab("packages")}>
          <Package size={15} /> {t("الطرود وشجرة الأثاث بالصور", "Packages & Furniture Photos")}
        </button>
        <button type="button" id="tab-jordan-location" className={`tab-btn ${activeTab === "location" ? "active" : ""}`} onClick={() => setActiveTab("location")}>
          <MapPin size={15} /> {t("تأكيد موقع التسليم بالأردن", "Confirm Jordan Delivery Pin")}
          {!shipment.jordanLocation.confirmed && (
            <span className="badge badge-copper">{t("مطلوب", "Action")}</span>
          )}
        </button>
        <button type="button" className={`tab-btn ${activeTab === "finance" ? "active" : ""}`} onClick={() => setActiveTab("finance")}>
          <ShieldCheck size={15} /> {t("المدفوعات والوثائق", "Payments & Customs Docs")}
        </button>
      </div>

      {/* Tab 1: 11-Milestone Timeline */}
      {activeTab === "timeline" && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 16 }}>
              {t("مسار الشحنة", "Shipment Milestones")}
            </h2>
            <div className="timeline">
              {MILESTONES.map((m, idx) => {
                const state = idx < currentIdx ? "done" : idx === currentIdx ? "current" : "pending";
                let detail = "";
                if (m.key === "received_uae_warehouse") detail = `${scannedUae}/${shipment.packages.length}`;
                if (m.key === "loaded_onto_truck") detail = `${loadedCount}/${shipment.packages.length}`;
                return (
                  <div key={m.key} className={`timeline-step ${state}`}>
                    <div className="timeline-dot">
                      {state === "done" ? (
                        <CheckCircle2 size={16} />
                      ) : state === "current" ? (
                        <Truck size={15} />
                      ) : (
                        <Circle size={12} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: state === "pending" ? 500 : 700 }}>
                        {t(m.ar, m.en)}
                      </div>
                      {state === "current" && (
                        <div style={{ fontSize: "0.82rem", color: "var(--brand-copper)", fontWeight: 600 }}>
                          {t("المرحلة الحالية", "Current stage")}
                          {shipment.tripId ? ` • ${shipment.tripId}` : ""}
                        </div>
                      )}
                    </div>
                    <div>
                      {detail ? (
                        <span className="badge badge-neutral mono">{detail}</span>
                      ) : (
                        <span
                          className={`badge ${
                            state === "done"
                              ? "badge-success"
                              : state === "current"
                              ? "badge-copper"
                              : "badge-neutral"
                          }`}
                        >
                          {state === "done"
                            ? t("مكتمل", "Completed")
                            : state === "current"
                            ? t("جاري", "Current")
                            : t("قادم", "Pending")}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 16 }}>
              {t("سجل العهدة والمسح غير القابل للتعديل", "Immutable Custody & Scan History")}
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {shipment.custodyHistory.map((ev) => (
                <div key={ev.id} className="card-subtle">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    <span>{ev.actor} ({ev.role})</span>
                    <span className="mono">{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                  <div style={{ fontWeight: 600, marginTop: 4 }}>{t(ev.actionAr, ev.actionEn)}</div>
                  <div style={{ fontSize: "0.82rem", color: "var(--brand-teal)", marginTop: 2 }}>{ev.location}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Packages & Parent-Child Bedroom Furniture Tree */}
      {activeTab === "packages" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {shipment.parentUnits.length > 0 && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: 6 }}>
                {t(
                  "شجرة الأثاث المفكوك (صور ما قبل الفك — حل مشكلة الألواح الخشبية)",
                  "Parent-Child Furniture Hierarchy (Pre-Dismantle Photos)"
                )}
              </h2>
              <p style={{ margin: "0 0 16px", fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
                {t(
                  "عند مسح أي لوح خشبي أو صندوق براغي في مستودع عمّان يظهر فوراً الأصل الذي يتبع له مع صورته قبل الفك.",
                  "Scanning any dismantled panel or screw kit in Jordan immediately reveals its original assembled photo and room."
                )}
              </p>
              <div className="grid-3">
                {shipment.parentUnits.map((unit) => {
                  const children = shipment.packages.filter((p) => p.parentUnitId === unit.id);
                  return (
                    <div key={unit.id} className="card-subtle" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <img
                        src={unit.preDismantlePhoto}
                        alt={unit.nameEn}
                        style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 10 }}
                      />
                      <div>
                        <span className="badge badge-teal">{t(unit.roomAr, unit.roomEn)}</span>
                        <div style={{ fontWeight: 700, marginTop: 6 }}>{t(unit.nameAr, unit.nameEn)}</div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {children.map((child) => (
                          <div
                            key={child.id}
                            style={{
                              background: "var(--bg-surface)",
                              padding: "7px 10px",
                              borderRadius: 8,
                              border: "1px solid var(--border-subtle)",
                              fontSize: "0.83rem",
                            }}
                          >
                            <span className="mono" style={{ fontWeight: 700, color: "var(--brand-copper)" }}>
                              {child.id}
                            </span>{" "}
                            — {t(child.descriptionAr, child.descriptionEn)}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              {t("جميع الطرود الفردية", "Individual Package Inventory")}
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("رقم الطرد", "Package ID")}</th>
                    <th>{t("الوصف", "Description")}</th>
                    <th>{t("الغرفة", "Room")}</th>
                    <th>{t("آخر موقع تخزين", "Last Zone")}</th>
                    <th>{t("الحالة", "Condition")}</th>
                  </tr>
                </thead>
                <tbody>
                  {shipment.packages.map((p) => (
                    <tr key={p.id}>
                      <td className="mono" style={{ fontWeight: 700 }}>{p.id}</td>
                      <td>
                        <div>{t(p.descriptionAr, p.descriptionEn)}</div>
                        {p.fragile && <span className="badge badge-warn">{t("قابل للكسر", "Fragile")}</span>}
                      </td>
                      <td>{t(p.roomAr, p.roomEn)}</td>
                      <td className="mono">{p.warehouseLocation}</td>
                      <td>
                        <span
                          className={`badge ${
                            p.condition === "ok"
                              ? "badge-success"
                              : p.condition === "missing"
                              ? "badge-danger"
                              : "badge-warn"
                          }`}
                        >
                          {p.condition}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Automated Jordan Delivery Location Confirmation */}
      {activeTab === "location" && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          <form className="card" onSubmit={confirmJordanLocation}>
            <div className="card-header">
              <h2 className="card-title">{t("تأكيد موقع التسليم في الأردن", "Confirm Jordan Delivery Location")}</h2>
              {shipment.jordanLocation.confirmed && (
                <span className="badge badge-success">{t("تم التأكيد ✓", "Confirmed ✓")}</span>
              )}
            </div>

            <div className="field-grid">
              <div className="field">
                <label className="label">{t("المنطقة", "Area / Neighborhood")}</label>
                <select className="select" value={area} onChange={(e) => setArea(e.target.value)}>
                  <option value="Abdoun">{t("عبدون — Abdoun", "Abdoun")}</option>
                  <option value="Deir Ghbar">{t("دير غبار — Deir Ghbar", "Deir Ghbar")}</option>
                  <option value="Khalda">{t("خلدا — Khalda", "Khalda")}</option>
                  <option value="Dabouq">{t("دابوق — Dabouq", "Dabouq")}</option>
                  <option value="Sweileh">{t("صويلح — Sweileh", "Sweileh")}</option>
                  <option value="Jubaiha">{t("الجبيهة — Jubaiha", "Jubaiha")}</option>
                  <option value="New Zarqa">{t("الزرقاء الجديدة — New Zarqa", "New Zarqa")}</option>
                  <option value="Irbid">{t("إربد — Irbid", "Irbid")}</option>
                </select>
              </div>

              <div className="field">
                <label className="label">{t("الوقت المناسب للاستلام", "Preferred Delivery Window")}</label>
                <select className="select" value={preferredWindow} onChange={(e) => setPreferredWindow(e.target.value)}>
                  <option value="10:00 AM – 1:00 PM">10:00 AM – 1:00 PM</option>
                  <option value="2:00 PM – 5:00 PM">2:00 PM – 5:00 PM</option>
                  <option value="5:00 PM – 8:00 PM">5:00 PM – 8:00 PM</option>
                </select>
              </div>

              <div className="field field-full">
                <label className="label">{t("اسم الشارع، رقم العمارة والشقة", "Street, Building & Apartment")}</label>
                <input
                  className="input"
                  value={buildingDetails}
                  onChange={(e) => setBuildingDetails(e.target.value)}
                  placeholder={t("شارع الأردن، عمارة 14، شقة 6", "Al-Urdon St, Bldg 14, Apt 6")}
                  required
                />
              </div>

              <div className="field">
                <label className="label">{t("الطابق", "Floor")}</label>
                <input className="input" value={floor} onChange={(e) => setFloor(e.target.value)} />
              </div>

              <div className="field">
                <label className="label">{t("تفويض مستلم بديل (اختياري)", "Authorize Alternate Recipient")}</label>
                <input
                  className="input"
                  value={alternateRecipient}
                  onChange={(e) => setAlternateRecipient(e.target.value)}
                  placeholder={t("الاسم ورقم الجوال", "Name & mobile")}
                />
              </div>

              <div className="field field-full">
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={hasElevator}
                    onChange={(e) => setHasElevator(e.target.checked)}
                  />
                  <span>{t("يتوفر مصعد في العمارة لتسهيل تنزيل الأثاث", "Building has a working elevator for furniture unloading")}</span>
                </label>
              </div>
            </div>

            <div className="card-subtle" style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>{t("المبلغ المتبقي عند الاستلام:", "Amount due on delivery:")}</span>
              <strong className="mono" style={{ fontSize: "1.1rem", color: "var(--brand-copper)" }}>
                JOD {shipment.financials.codRemainingJod}
              </strong>
            </div>

            <button
              type="submit"
              id="confirm-jordan-location-btn"
              className="btn btn-primary btn-lg"
              disabled={savingLoc}
              style={{ marginTop: 16, width: "100%" }}
            >
              <MapPin size={18} />
              <span>
                {savingLoc
                  ? t("جاري حفظ الموقع...", "Saving Location...")
                  : t("تأكيد موقع التسليم والـ GPS وإرساله للسائق", "Confirm GPS Pin & Notify Amman Dispatcher")}
              </span>
            </button>
          </form>

          <div className="card-dark">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, color: "#6ee7b7" }}>
              <MessageCircle size={18} />
              <strong>{t("رسالة واتساب التلقائية قبل الوصول للأردن", "Automated Pre-Arrival WhatsApp Message")}</strong>
            </div>
            <div
              style={{
                background: "rgba(255,255,255,0.08)",
                padding: 16,
                borderRadius: 12,
                lineHeight: 1.7,
                fontSize: "0.94rem",
                whiteSpace: "pre-line",
              }}
            >
              {`مرحباً ${shipment.recipientName.split("/")[0].trim()} 👋

شحنتك رقم ${shipment.shortNo} في طريقها إلى الأردن.

يرجى تأكيد موقع التسليم واختيار الوقت المناسب من خلال الرابط أدناه.

المبلغ المتبقي عند الاستلام ${shipment.financials.codRemainingJod} دينار أردني.

[تأكيد موقع التسليم]`}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Finance & Customs Docs */}
      {activeTab === "finance" && (
        <div className="grid-2">
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              {t("ملخص الدفعات", "Payment Summary")}
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("قيمة العرض الأساسي", "Base Quotation")}</span>
                <strong className="mono">AED {shipment.financials.quoteRevenueAed.toLocaleString()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{t("خدمات إضافية معتمدة", "Approved Extras")}</span>
                <strong className="mono">AED {shipment.financials.extraServicesAed.toLocaleString()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--status-success)" }}>
                <span>{t("المدفوع حتى الآن", "Paid to Date")}</span>
                <strong className="mono">AED {shipment.financials.paidAed.toLocaleString()}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border-subtle)", paddingTop: 10 }}>
                <span>{t("المتبقي عند التسليم بالأردن", "Remaining COD in Jordan")}</span>
                <strong className="mono" style={{ color: "var(--brand-copper)" }}>
                  JOD {shipment.financials.codRemainingJod}
                </strong>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              {t("الوثائق الجمركية", "Customs Document Vault")}
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {shipment.customsDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="card-subtle"
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{t(doc.typeAr, doc.typeEn)}</div>
                    {doc.referenceNo && (
                      <div className="mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                        {doc.referenceNo}
                      </div>
                    )}
                  </div>
                  <span
                    className={`badge ${
                      doc.status === "verified"
                        ? "badge-success"
                        : doc.status === "missing"
                        ? "badge-danger"
                        : "badge-warn"
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
