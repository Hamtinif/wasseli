"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  CheckSquare,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Square,
  Truck,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { DriverRouteStop, Shipment } from "@/lib/types";

export default function DriverMobileAppPage() {
  const { t } = useLang();
  const [stops, setStops] = useState<DriverRouteStop[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [activeStopId, setActiveStopId] = useState<string>("DS-1");
  const [codInput, setCodInput] = useState<string>("193");
  const [pinInput, setPinInput] = useState<string>("");
  const [podNotes, setPodNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const loadState = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setStops(data.driverStops || []);
    setShipments(data.shipments || []);
  };

  useEffect(() => {
    loadState();
  }, []);

  const activeStop = stops.find((s) => s.id === activeStopId) || stops[0];
  const activeShipment = shipments.find((s) => s.ref === activeStop?.shipmentRef);

  useEffect(() => {
    if (activeStop) {
      setCodInput(String(activeStop.codExpectedJod));
      setPinInput(activeStop.verificationPin);
      setPodNotes(activeStop.podNotes || "");
    }
  }, [activeStop?.id, activeStop?.codExpectedJod, activeStop?.verificationPin, activeStop?.podNotes]);

  const totalPkgs = stops.reduce((s, st) => s + st.packageIds.length, 0);
  const totalCod = stops.reduce((s, st) => s + st.codExpectedJod, 0);
  const completedCount = stops.filter((s) => s.status === "completed").length;

  const scanPackage = async (pkgId: string) => {
    if (!activeStop) return;
    await fetch(`/api/driver/${activeStop.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "scan_package", packageId: pkgId }),
    });
    await loadState();
  };

  const completeDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStop) return;
    setSaving(true);
    try {
      await fetch(`/api/driver/${activeStop.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_delivery",
          codCollectedJod: Number(codInput || 0),
          podNotes,
        }),
      });
      await loadState();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t("تطبيق سائق التوزيع المحلي — الأردن", "Jordan Last-Mile Driver App")}
          </h1>
          <p className="page-subtitle">
            {t(
              "واجهة بسيطة للسائق: خط سير اليوم، مسح الطرود عند التسليم، صور الأثاث الأصلية، التحصيل النقدي، وإثبات التسليم بالرمز أو التوقيع.",
              "Simple mobile route view: today's stops, package scan handover, original furniture photos, JOD collection & PIN/signature POD."
            )}
          </p>
        </div>
      </div>

      {/* Today's Route KPI Strip */}
      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("توصيلات اليوم", "Today's Deliveries")}</div>
          <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 800, marginTop: 4 }}>{stops.length}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("إجمالي الطرود", "Total Packages")}</div>
          <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 800, marginTop: 4 }}>{totalPkgs}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("المطلوب تحصيله (JOD)", "JOD to Collect")}</div>
          <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--brand-copper)", marginTop: 4 }}>
            JOD {totalCod}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("مكتمل / متبقي", "Completed / Left")}</div>
          <div className="mono" style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--status-success)", marginTop: 4 }}>
            {completedCount} / {stops.length - completedCount}
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* Left: Route Stops List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="card-subtle" style={{ fontWeight: 700, fontSize: "0.9rem" }}>
            {t("جدول توزيع مناطق عمّان والزرقاء (Pickup 01–04)", "Amman & Zarqa Dispatch Zones (Pickup 01–04)")}
          </div>
          {stops.map((stop) => (
            <button
              key={stop.id}
              type="button"
              onClick={() => setActiveStopId(stop.id)}
              className="card"
              style={{
                textAlign: "start",
                cursor: "pointer",
                border:
                  activeStop?.id === stop.id
                    ? "2px solid var(--brand-copper)"
                    : "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span className="badge badge-teal">{stop.vehicleCode} • {stop.zone}</span>
                <span
                  className={`badge ${
                    stop.status === "completed"
                      ? "badge-success"
                      : stop.status === "en_route"
                      ? "badge-copper"
                      : "badge-neutral"
                  }`}
                >
                  {stop.status.replace(/_/g, " ")}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: "1.02rem" }}>{stop.customerName}</div>
              <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginTop: 2 }}>{stop.address}</div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: "0.82rem" }}>
                <span className="mono">
                  {stop.shipmentRef} • {stop.scannedPackageIds.length}/{stop.packageIds.length} {t("طرد", "pkgs")}
                </span>
                <strong className="mono" style={{ color: "var(--brand-copper)" }}>
                  COD: JOD {stop.codExpectedJod}
                </strong>
              </div>
            </button>
          ))}
        </div>

        {/* Right: Active Delivery Execution & POD */}
        {activeStop && (
          <div className="card">
            <div className="card-header">
              <div>
                <div className="mono" style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                  {activeStop.shipmentRef} • {activeStop.driverName}
                </div>
                <h2 className="card-title" style={{ marginTop: 2 }}>{activeStop.customerName}</h2>
                <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)" }}>{activeStop.address}</div>
              </div>
            </div>

            {/* Quick Call / WhatsApp / Navigate Bar */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              <a href={`tel:${activeStop.customerPhone}`} className="btn btn-outline btn-sm">
                <Phone size={14} /> {t("اتصال", "Call")}
              </a>
              <a
                href={`https://wa.me/${activeStop.customerPhone.replace(/\+/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-teal btn-sm"
              >
                <MessageCircle size={14} /> {t("واتساب", "WhatsApp")}
              </a>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(activeStop.address + ", Jordan")}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-dark btn-sm"
              >
                <Navigation size={14} /> {t("الملاحة", "Navigate")}
              </a>
            </div>

            {/* Original Furniture Photo Preview for Driver */}
            {activeShipment && activeShipment.parentUnits.length > 0 && (
              <div className="card-subtle" style={{ marginBottom: 16, display: "flex", gap: 12, alignItems: "center" }}>
                <img
                  src={activeShipment.parentUnits[0].preDismantlePhoto}
                  alt="Original furniture reference"
                  style={{ width: 96, height: 68, objectFit: "cover", borderRadius: 8 }}
                />
                <div style={{ fontSize: "0.84rem" }}>
                  <strong>{t("صور الأثاث الأصلية قبل الفك", "Original Pre-Dismantle Furniture Photos")}</strong>
                  <div style={{ color: "var(--ink-secondary)" }}>
                    {t(
                      "متاحة للسائق لتسليم كل لوح خشبي في الغرفة الصحيحة داخل منزل العميل.",
                      "Available to place every dismantled wooden panel in the right room."
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Scan Handover Packages */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: 8 }}>
                {t("1. امسح كل طرد يتم تسليمه للعميل", "1. Scan Each Package Handed Over")}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {activeStop.packageIds.map((pkgId) => {
                  const scanned = activeStop.scannedPackageIds.includes(pkgId);
                  const pkgObj = activeShipment?.packages.find((p) => p.id === pkgId);
                  return (
                    <button
                      key={pkgId}
                      type="button"
                      onClick={() => scanPackage(pkgId)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "9px 12px",
                        borderRadius: 10,
                        border: "1px solid var(--border-subtle)",
                        background: scanned ? "var(--status-success-bg)" : "var(--bg-surface)",
                        cursor: "pointer",
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        {scanned ? (
                          <CheckSquare size={18} color="var(--status-success)" />
                        ) : (
                          <Square size={18} color="var(--ink-muted)" />
                        )}
                        <strong className="mono">{pkgId}</strong>
                        <span style={{ fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
                          {pkgObj ? t(pkgObj.descriptionAr, pkgObj.descriptionEn) : ""}
                        </span>
                      </span>
                      <span className={`badge ${scanned ? "badge-success" : "badge-neutral"}`}>
                        {scanned ? t("ممسوح", "Scanned") : t("امسح", "Tap Scan")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* POD Payment + PIN + Complete */}
            <form onSubmit={completeDelivery} style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 14 }}>
              <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: 10 }}>
                {t("2. التحصيل وإثبات التسليم (POD)", "2. Payment Collection & Proof of Delivery")}
              </div>
              <div className="field-grid">
                <div className="field">
                  <label className="label">{t("المبلغ المحصّل (دينار أردني)", "Collected Amount (JOD)")}</label>
                  <input
                    className="input mono"
                    type="number"
                    value={codInput}
                    onChange={(e) => setCodInput(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="label">{t("رمز التحقق من العميل (PIN)", "Customer Verification PIN")}</label>
                  <input
                    className="input mono"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                  />
                </div>
                <div className="field field-full">
                  <label className="label">{t("ملاحظات التسليم أو الأضرار", "Delivery / Damage Notes")}</label>
                  <input
                    className="input"
                    value={podNotes}
                    onChange={(e) => setPodNotes(e.target.value)}
                    placeholder={t("تم التسليم بحالة ممتازة وتوقيع العميل", "Delivered intact with customer signature")}
                  />
                </div>
              </div>

              <button
                type="submit"
                id="driver-complete-pod-btn"
                className="btn btn-primary btn-lg"
                disabled={saving || activeStop.status === "completed"}
                style={{ marginTop: 14, width: "100%" }}
              >
                {activeStop.status === "completed" ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>{t("تم إغلاق التسليم وإصدار الإيصال الرقمي ✓", "Delivery Closed & Digital Receipt Issued ✓")}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    <span>{t("تأكيد التسليم + التوقيع وإغلاق المهمة", "Confirm POD, Capture Signature & Close Delivery")}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
