"use client";

import React, { useEffect, useState } from "react";
import {
  CheckSquare,
  DollarSign,
  Navigation,
  PenTool,
  Plus,
  QrCode,
  Square,
  Layers,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { PackingJob, Shipment } from "@/lib/types";
import { QrLabelSheet } from "@/components/QrLabelSheet";

const PACKING_STEPS = [
  { n: 1, ar: "قبول المهمة المسندة", en: "Accept assigned job" },
  { n: 2, ar: "فتح موقع العميل في الملاحة", en: "Open customer location in navigation" },
  { n: 3, ar: "تسجيل الوصول للموقع", en: "Check in at the property" },
  { n: 4, ar: "مراجعة عرض السعر والصور الأصلية", en: "Review original quotation & photos" },
  { n: 5, ar: "تصوير الأثاث قبل الفك والتغليف", en: "Photograph items before packing" },
  { n: 6, ar: "توثيق أي خدش أو ضرر سابق", en: "Record existing damage" },
  { n: 7, ar: "فك وتغليف الأثاث (ربط الأب بالابن)", en: "Dismantle & pack furniture (Parent-Child)" },
  { n: 8, ar: "طباعة وإلصاق ملصقات QR", en: "Generate & attach QR labels" },
  { n: 9, ar: "تأكيد العدد النهائي للطرود", en: "Confirm final package count" },
  { n: 10, ar: "توقيع العميل الرقمي", en: "Obtain customer signature" },
  { n: 11, ar: "تحويل الشحنة لمستودع الإمارات", en: "Transfer shipment to UAE warehouse" },
];

export default function PackingPortalPage() {
  const { t } = useLang();
  const [jobs, setJobs] = useState<PackingJob[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("PK-101");
  const [newPartAr, setNewPartAr] = useState("");
  const [newPartEn, setNewPartEn] = useState("");
  const [parentUnitId, setParentUnitId] = useState("PU-2481-BED");
  const [unverified, setUnverified] = useState(false);
  const [extraReason, setExtraReason] = useState("");
  const [extraAmount, setExtraAmount] = useState("200");
  const [showQrModal, setShowQrModal] = useState(false);

  const loadState = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setJobs(data.packingJobs || []);
    setShipments(data.shipments || []);
    if (data.packingJobs?.length && !data.packingJobs.find((j: PackingJob) => j.id === selectedJobId)) {
      setSelectedJobId(data.packingJobs[0].id);
    }
  };

  useEffect(() => {
    loadState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeJob = jobs.find((j) => j.id === selectedJobId) || jobs[0];
  const activeShipment = shipments.find((s) => s.ref === activeJob?.shipmentRef);

  const callPackingApi = async (jobId: string, payload: Record<string, unknown>) => {
    await fetch(`/api/packing/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await loadState();
  };

  const addChildPanel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment || (!newPartAr.trim() && !newPartEn.trim())) return;
    await fetch(`/api/shipments/${activeShipment.ref}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_child_package",
        descriptionAr: newPartAr || newPartEn,
        descriptionEn: newPartEn || newPartAr,
        roomAr: "غرفة النوم الرئيسية",
        roomEn: "Master Bedroom",
        parentUnitId: activeShipment.parentUnits.length ? parentUnitId : undefined,
        fragile: true,
        unverified,
      }),
    });
    setNewPartAr("");
    setNewPartEn("");
    setUnverified(false);
    await loadState();
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t("بوابة شركة التغليف وفريق الاستلام", "Packing Partner & Collection Portal")}
          </h1>
          <p className="page-subtitle">
            {t(
              "وصول مقيّد للمهام المسندة اليوم فقط — خطوات الاستلام الـ 11، ربط قطع الأثاث المفكوكة بصورتها الأصلية، وطباعة ملصقات QR.",
              "Restricted partner view for assigned daily jobs — 11-step workflow, parent-child furniture tagging, extra-charge approval & thermal QR printing."
            )}
          </p>
        </div>
      </div>

      {/* Today's Assigned Jobs Strip */}
      <div className="grid-3" style={{ marginBottom: 22 }}>
        {jobs.map((job) => (
          <button
            key={job.id}
            type="button"
            onClick={() => setSelectedJobId(job.id)}
            className="card"
            style={{
              textAlign: "start",
              cursor: "pointer",
              border:
                activeJob?.id === job.id
                  ? "2px solid var(--brand-copper)"
                  : "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span className="mono" style={{ fontWeight: 700, fontSize: "0.86rem" }}>
                {job.shipmentRef}
              </span>
              <span
                className={`badge ${
                  job.status === "transferred_to_warehouse"
                    ? "badge-success"
                    : job.status === "confirmed"
                    ? "badge-teal"
                    : "badge-warn"
                }`}
              >
                {job.status.replace(/_/g, " ")}
              </span>
            </div>
            <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>{job.locationArea}</div>
            <div style={{ fontSize: "0.85rem", color: "var(--ink-secondary)", marginTop: 4 }}>
              {job.customerName}
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 8 }}>
              {t("الخطوات المكتملة:", "Steps completed:")}{" "}
              <strong className="mono">{job.completedSteps.length}/11</strong>
            </div>
          </button>
        ))}
      </div>

      {activeJob && activeShipment && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          {/* Left: 11-Step Workflow + Extra Charge + Signature */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">{activeJob.locationArea}</h2>
                  <div style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
                    {activeJob.partnerName} • <span className="mono">{activeJob.customerPhone}</span>
                  </div>
                </div>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(activeJob.locationArea)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Navigation size={14} /> {t("الملاحة", "Navigate")}
                </a>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {PACKING_STEPS.map((st) => {
                  const done = activeJob.completedSteps.includes(st.n);
                  return (
                    <button
                      key={st.n}
                      type="button"
                      onClick={() => callPackingApi(activeJob.id, { action: "toggle_step", step: st.n })}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "10px 12px",
                        borderRadius: 10,
                        border: "1px solid var(--border-subtle)",
                        background: done ? "var(--status-success-bg)" : "var(--bg-surface)",
                        cursor: "pointer",
                        textAlign: "start",
                        fontWeight: done ? 700 : 500,
                      }}
                    >
                      {done ? (
                        <CheckSquare size={18} color="var(--status-success)" />
                      ) : (
                        <Square size={18} color="var(--ink-muted)" />
                      )}
                      <span className="mono" style={{ width: 22, color: "var(--ink-muted)" }}>
                        {st.n}.
                      </span>
                      <span>{t(st.ar, st.en)}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  id="packing-sign-transfer-btn"
                  className="btn btn-primary"
                  disabled={activeJob.customerSigned}
                  onClick={() => callPackingApi(activeJob.id, { action: "sign_and_transfer" })}
                >
                  <PenTool size={16} />
                  <span>
                    {activeJob.customerSigned
                      ? t("تم التوقيع والتحويل للمستودع ✓", "Signed & Transferred to Warehouse ✓")
                      : t("توقيع العميل وتحويل الشحنة للمستودع", "Capture Signature & Transfer to Warehouse")}
                  </span>
                </button>
                <button
                  type="button"
                  id="toggle-qr-labels-btn"
                  className="btn btn-dark"
                  onClick={() => setShowQrModal((v) => !v)}
                >
                  <QrCode size={16} />
                  <span>{t("عرض وطباعة ملصقات QR", "Show & Print QR Labels")}</span>
                </button>
              </div>
            </div>

            {/* Extra Furniture Price Adjustment */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <DollarSign size={18} color="var(--brand-copper)" />
                  {t("طلب تعديل سعر لقطع إضافية في الموقع", "On-Site Extra Item Price Adjustment")}
                </h3>
              </div>

              {activeJob.extraChargeRequest ? (
                <div className="card-subtle" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontWeight: 600 }}>{activeJob.extraChargeRequest.reason}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <span className="mono" style={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--brand-copper)" }}>
                      + AED {activeJob.extraChargeRequest.amountAed}
                    </span>
                    {activeJob.extraChargeRequest.approvedByCustomer ? (
                      <span className="badge badge-success">
                        {t("معتمد رقمياً من العميل ✓", "Digitally Approved by Customer ✓")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-teal btn-sm"
                        onClick={() => callPackingApi(activeJob.id, { action: "approve_extra_charge" })}
                      >
                        {t("محاكاة موافقة العميل الرقمية", "Approve Digitally as Customer")}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    className="input"
                    style={{ flex: "1 1 200px" }}
                    value={extraReason}
                    onChange={(e) => setExtraReason(e.target.value)}
                    placeholder={t("مثال: إضافة كرتونين + دراجة أطفال", "e.g. Added 2 cartons + kids bike")}
                  />
                  <input
                    className="input mono"
                    style={{ width: 110 }}
                    type="number"
                    value={extraAmount}
                    onChange={(e) => setExtraAmount(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      if (!extraReason.trim()) return;
                      callPackingApi(activeJob.id, {
                        action: "request_extra_charge",
                        reason: extraReason,
                        amountAed: Number(extraAmount || 150),
                      });
                      setExtraReason("");
                    }}
                  >
                    {t("إرسال للعميل", "Request Approval")}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Parent-Child Bedroom Furniture Tree + Live QR Labels */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Layers size={18} color="var(--brand-teal)" />
                  {t(
                    "ربط قطع الأثاث المفكوكة بصورتها قبل الفك (Parent-Child)",
                    "Parent-Child Dismantled Furniture Linker"
                  )}
                </h3>
              </div>

              {activeShipment.parentUnits.length > 0 && (
                <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
                  <img
                    src="/images/bedroom-predismantle.jpg"
                    alt="Pre-dismantle master bedroom"
                    style={{ width: 132, height: 92, objectFit: "cover", borderRadius: 10 }}
                  />
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>
                      {t("صورة غرفة النوم الأصلية قبل الفك", "Original Master Bedroom Pre-Dismantle Photo")}
                    </div>
                    <div style={{ fontSize: "0.84rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                      {t(
                        "عند ربط أي لوح خشبي أو صندوق مسامير بهذه القطعة، سيرى عامل الأردن هذه الصورة بمجرد مسح ملصق الـ QR.",
                        "Linking dismantled panels & screw bags to this parent unit lets Jordan staff see this exact photo on scan."
                      )}
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={addChildPanel} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {activeShipment.parentUnits.length > 0 && (
                  <select
                    className="select"
                    value={parentUnitId}
                    onChange={(e) => setParentUnitId(e.target.value)}
                  >
                    {activeShipment.parentUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {t(u.roomAr, u.roomEn)} → {t(u.nameAr, u.nameEn)}
                      </option>
                    ))}
                  </select>
                )}
                <div className="field-grid">
                  <input
                    className="input"
                    value={newPartAr}
                    onChange={(e) => setNewPartAr(e.target.value)}
                    placeholder={t("وصف القطعة بالعربية (مثال: لوح جانبي أيسر)", "Arabic desc (e.g. لوح جانبي للسرير)")}
                  />
                  <input
                    className="input"
                    value={newPartEn}
                    onChange={(e) => setNewPartEn(e.target.value)}
                    placeholder={t("الوصف بالإنجليزية (e.g. Bed Side Panel)", "English desc (e.g. Bed Side Panel)")}
                  />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={unverified}
                    onChange={(e) => setUnverified(e.target.checked)}
                  />
                  <span>
                    {t(
                      "تسجيل المحتوى كـ «غير متحقق» (Unverified) بدل التخمين",
                      "Mark contents as Unverified rather than guessing"
                    )}
                  </span>
                </label>
                <button type="submit" className="btn btn-teal">
                  <Plus size={16} />
                  <span>{t("إضافة طرد مفكوك وتوليد QR جديد", "Add Dismantled Package & Generate QR")}</span>
                </button>
              </form>
            </div>

            <div className="card">
              <QrLabelSheet
                shipmentRef={activeShipment.ref}
                destinationCity={activeShipment.destinationCity}
                packages={showQrModal ? activeShipment.packages : activeShipment.packages.slice(0, 4)}
              />
              {!showQrModal && activeShipment.packages.length > 4 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 12 }}
                  onClick={() => setShowQrModal(true)}
                >
                  {t(
                    `إظهار جميع الملصقات (${activeShipment.packages.length})`,
                    `Show all ${activeShipment.packages.length} labels`
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
