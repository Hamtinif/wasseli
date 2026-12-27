"use client";

import React, { useEffect, useState } from "react";
import {
  AlertOctagon,
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  FileCheck2,
  Printer,
  QrCode,
  ScanLine,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { PackageItem, ParentFurnitureUnit, Shipment, TruckTrip, WarehouseZone } from "@/lib/types";

type ScanMode = "receive" | "scan" | "store" | "load" | "unload" | "report_issue";

interface ScanOutcome {
  status: "accepted" | "warning" | "blocked";
  code: string;
  messageAr: string;
  messageEn: string;
  shipmentRef?: string;
  pkg?: PackageItem;
  parentUnit?: ParentFurnitureUnit;
}

export default function WarehouseAndTrucksPage() {
  const { t } = useLang();
  const [section, setSection] = useState<"scanner" | "trucks" | "customs">("scanner");
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [trips, setTrips] = useState<TruckTrip[]>([]);
  const [zones, setZones] = useState<WarehouseZone[]>([]);

  const [scanMode, setScanMode] = useState<ScanMode>("load");
  const [scanInput, setScanInput] = useState("2481-003");
  const [targetZone, setTargetZone] = useState("DXB-B01");
  const [targetTrip, setTargetTrip] = useState("DXB-AMM-0088");
  const [issueType, setIssueType] = useState<"damaged" | "missing" | "unverified">("damaged");
  const [lastOutcome, setLastOutcome] = useState<ScanOutcome | null>(null);
  const [selectedManifestTrip, setSelectedManifestTrip] = useState<string>("DXB-AMM-0087");

  const loadState = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setShipments(data.shipments || []);
    setTrips(data.trips || []);
    setZones(data.warehouseZones || []);
  };

  useEffect(() => {
    loadState();
  }, []);

  const executeScan = async (pkgCode?: string) => {
    const code = (pkgCode ?? scanInput).trim();
    if (!code) return;
    setScanInput(code);
    const res = await fetch("/api/warehouse/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageId: code,
        mode: scanMode,
        zoneCode: targetZone,
        tripId: targetTrip,
        issueType,
      }),
    });
    const outcome: ScanOutcome = await res.json();
    setLastOutcome(outcome);
    await loadState();
  };

  const updateCustoms = async (
    shipmentRef: string,
    payload: { customsHold?: boolean; customsStatus?: string; verifyDocId?: string }
  ) => {
    await fetch(`/api/shipments/${shipmentRef}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_customs", ...payload }),
    });
    await loadState();
  };

  const allPackages = shipments.flatMap((s) => s.packages);
  const manifestTrip = trips.find((tr) => tr.id === selectedManifestTrip) || trips[0];
  const manifestShipments = shipments.filter((s) => s.tripId === manifestTrip?.id || manifestTrip?.shipmentRefs.includes(s.ref));

  return (
    <div className="container page-section">
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">
            {t("إدارة المستودعات، تجميع الشاحنات، والجمارك", "UAE & Jordan WMS, Truck Consolidation & Customs")}
          </h1>
          <p className="page-subtitle">
            {t(
              "مستودعا دبي وعمّان على نظام واحد — مسح QR، مواقع تخزين، منع تحميل الشاحنة الخطأ أو الشحنات المعلقة جمركياً، ومانيفست تلقائي.",
              "Both UAE and Jordan hubs on one unified platform — touch-first QR scanner, zone bins, truck loading guards, and instant manifests."
            )}
          </p>
        </div>

        <div className="tabs">
          <button type="button" className={`tab-btn ${section === "scanner" ? "active" : ""}`} onClick={() => setSection("scanner")}>
            <ScanLine size={15} /> {t("ماسح المستودع (6 أزرار)", "WMS Scanner")}
          </button>
          <button type="button" id="tab-trucks-btn" className={`tab-btn ${section === "trucks" ? "active" : ""}`} onClick={() => setSection("trucks")}>
            <Truck size={15} /> {t("الشاحنات والمانيفست", "Trucks & Manifest")}
          </button>
          <button type="button" id="tab-customs-btn" className={`tab-btn ${section === "customs" ? "active" : ""}`} onClick={() => setSection("customs")}>
            <FileCheck2 size={15} /> {t("بوابة الجمارك والوثائق", "Customs & Broker")}
          </button>
        </div>
      </div>

      {/* SECTION 1: 6-BUTTON MOBILE WAREHOUSE SCANNER */}
      {section === "scanner" && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">{t("واجهة عامل المستودع — 6 إجراءات رئيسية", "Warehouse Worker Mobile Interface")}</h2>
                <span className="badge badge-teal">{t("أزرار لمس كبيرة", "Large Touch Targets")}</span>
              </div>

              <div className="warehouse-big-grid">
                {[
                  { id: "receive" as const, ar: "استلام", en: "Receive", icon: ArrowDownToLine },
                  { id: "scan" as const, ar: "مسح / فحص", en: "Scan", icon: QrCode },
                  { id: "store" as const, ar: "تخزين", en: "Store", icon: Archive },
                  { id: "load" as const, ar: "تحميل شاحنة", en: "Load", icon: ArrowUpFromLine },
                  { id: "unload" as const, ar: "تنزيل عمّان", en: "Unload", icon: Truck },
                  { id: "report_issue" as const, ar: "تسجيل مشكلة", en: "Report issue", icon: AlertOctagon },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      id={`wms-mode-${btn.id}`}
                      className={`warehouse-big-btn ${scanMode === btn.id ? "active" : ""}`}
                      onClick={() => setScanMode(btn.id)}
                    >
                      <Icon size={24} color={scanMode === btn.id ? "#f7b594" : "var(--brand-copper)"} />
                      <span>{t(btn.ar, btn.en)}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                {scanMode === "store" && (
                  <div className="field">
                    <label className="label">{t("امسح رمز منطقة التخزين (Zone QR)", "Target Storage Zone QR")}</label>
                    <select className="select mono" value={targetZone} onChange={(e) => setTargetZone(e.target.value)}>
                      {zones.map((z) => (
                        <option key={z.code} value={z.code}>
                          {z.code} — {t(z.purposeAr, z.purposeEn)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {scanMode === "load" && (
                  <div className="field">
                    <label className="label">{t("الشاحنة المخصصة للتحميل", "Assigned Truck Trip")}</label>
                    <select className="select mono" value={targetTrip} onChange={(e) => setTargetTrip(e.target.value)}>
                      {trips.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.id} ({tr.allocatedM3}/{tr.capacityM3} m³ • {tr.status})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {scanMode === "report_issue" && (
                  <div className="field">
                    <label className="label">{t("نوع الملاحظة", "Exception Type")}</label>
                    <select className="select" value={issueType} onChange={(e) => setIssueType(e.target.value as "damaged" | "missing" | "unverified")}>
                      <option value="damaged">{t("تالف / كسر", "Damaged")}</option>
                      <option value="missing">{t("طرد مفقود", "Missing")}</option>
                      <option value="unverified">{t("محتويات غير متحققة", "Unverified contents")}</option>
                    </select>
                  </div>
                )}

                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    id="wms-scan-input"
                    className="input mono"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    placeholder="2481-003"
                  />
                  <button
                    type="button"
                    id="wms-execute-scan-btn"
                    className="btn btn-primary"
                    onClick={() => executeScan()}
                  >
                    <ScanLine size={17} />
                    <span>{t("مسح الآن", "Scan")}</span>
                  </button>
                </div>

                {/* Quick Demo Scan Pills */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    {t("تجربة سريعة:", "Quick test scans:")}
                  </span>
                  {[
                    { code: "2481-003", hint: t("لوح سرير بصورة", "Bed panel w/ photo") },
                    { code: "2484-001", hint: t("جاهز للتحميل", "Ready to load") },
                    { code: "2485-001", hint: t("تعليق جمركي", "Customs hold") },
                    { code: "2483-001", hint: t("وثيقة ناقصة", "Missing doc") },
                    { code: "9999-001", hint: t("طرد مجهول", "Unknown pkg") },
                  ].map((sample) => (
                    <button
                      key={sample.code}
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => executeScan(sample.code)}
                    >
                      <span className="mono">{sample.code}</span> · {sample.hint}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Scan Result Banner & Parent Photo Reveal */}
            {lastOutcome && (
              <div
                id="wms-scan-result"
                className="card"
                style={{
                  borderWidth: 2,
                  borderColor:
                    lastOutcome.status === "accepted"
                      ? "var(--status-success)"
                      : lastOutcome.status === "blocked"
                      ? "var(--status-danger)"
                      : "var(--status-warn)",
                  background:
                    lastOutcome.status === "accepted"
                      ? "var(--status-success-bg)"
                      : lastOutcome.status === "blocked"
                      ? "var(--status-danger-bg)"
                      : "var(--status-warn-bg)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 800, fontSize: "1rem" }}>
                  {lastOutcome.status === "accepted" ? (
                    <CheckCircle2 size={22} color="var(--status-success)" />
                  ) : (
                    <ShieldAlert
                      size={22}
                      color={lastOutcome.status === "blocked" ? "var(--status-danger)" : "var(--status-warn)"}
                    />
                  )}
                  <span>{t(lastOutcome.messageAr, lastOutcome.messageEn)}</span>
                </div>

                {lastOutcome.parentUnit && (
                  <div
                    style={{
                      marginTop: 14,
                      background: "var(--bg-surface)",
                      borderRadius: 12,
                      padding: 12,
                      display: "flex",
                      gap: 12,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <img
                      src={lastOutcome.parentUnit.preDismantlePhoto}
                      alt={lastOutcome.parentUnit.nameEn}
                      style={{ width: 124, height: 88, objectFit: "cover", borderRadius: 8 }}
                    />
                    <div>
                      <span className="badge badge-teal">
                        {t("الأصل قبل الفك", "Original Pre-Dismantle Furniture")}
                      </span>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>
                        {t(lastOutcome.parentUnit.roomAr, lastOutcome.parentUnit.roomEn)} →{" "}
                        {t(lastOutcome.parentUnit.nameAr, lastOutcome.parentUnit.nameEn)}
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                        {t(
                          "يعرف عامل الأردن فوراً أن هذا اللوح الخشبي يتبع لهذه القطعة بالضبط.",
                          "Jordan warehouse & driver immediately see which furniture unit this wooden panel belongs to."
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Storage Zones QR Grid */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">{t("خريطة مناطق التخزين (QR Zones)", "Warehouse Storage Zone Map")}</h2>
              <span className="badge badge-neutral mono">{allPackages.length} {t("طرد", "pkgs")}</span>
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              {zones.map((z) => {
                const count = allPackages.filter((p) => p.warehouseLocation === z.code).length;
                return (
                  <div key={z.code} className="card-subtle" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="mono" style={{ fontWeight: 800 }}>{z.code}</span>
                      <span className={`badge ${z.hub === "UAE" ? "badge-teal" : "badge-copper"}`}>
                        {z.hub}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{t(z.purposeAr, z.purposeEn)}</div>
                    <div className="mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                      {count} {t("طرود حالياً", "packages")}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: TRUCK CONSOLIDATION & AUTO MANIFEST */}
      {section === "trucks" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="grid-3 no-print">
            {trips.map((tr) => {
              const util = Math.round((tr.allocatedM3 / tr.capacityM3) * 100);
              const remaining = Number((tr.capacityM3 - tr.allocatedM3).toFixed(1));
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setSelectedManifestTrip(tr.id)}
                  className="card"
                  style={{
                    textAlign: "start",
                    cursor: "pointer",
                    border:
                      selectedManifestTrip === tr.id
                        ? "2px solid var(--brand-copper)"
                        : "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span className="mono" style={{ fontWeight: 800 }}>{tr.id}</span>
                    <span className={`badge ${tr.status === "in_transit" ? "badge-teal" : tr.status === "arrived_amman" ? "badge-success" : "badge-warn"}`}>
                      {tr.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginBottom: 10 }}>
                    {tr.driverName} • {tr.departureDate}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: 5 }}>
                    <span>{t("استغلال السعة", "Capacity Utilization")}</span>
                    <strong className="mono">{util}% ({tr.allocatedM3}/{tr.capacityM3} m³)</strong>
                  </div>
                  <div className="progress-track">
                    <div className={`progress-fill ${util >= 85 ? "warn" : ""}`} style={{ width: `${Math.min(100, util)}%` }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                    <span>{tr.shipmentCount} {t("شحنة", "shipments")} • {tr.packageCount} {t("طرد", "pkgs")}</span>
                    <span className="mono">{remaining} m³ {t("متاح", "free")}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {manifestTrip && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">
                    {t("المانيفست الرقمي التلقائي للشاحنة", "Auto-Generated Cross-Border Truck Manifest")} —{" "}
                    <span className="mono">{manifestTrip.id}</span>
                  </h2>
                  <div style={{ fontSize: "0.85rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                    {manifestTrip.driverName} • {manifestTrip.truckPlate} • {t("رقم الرصاصة الجمركية:", "Seal:")}{" "}
                    <span className="mono">{manifestTrip.sealNumber}</span>
                  </div>
                </div>
                <button type="button" className="btn btn-dark btn-sm no-print" onClick={() => window.print()}>
                  <Printer size={15} /> {t("طباعة المانيفست", "Print Manifest")}
                </button>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t("رقم الشحنة", "Shipment Ref")}</th>
                      <th>{t("المرسل ← المستلم", "Sender → Recipient")}</th>
                      <th>{t("الوجهة", "Destination")}</th>
                      <th>{t("الطرود (مغادر/واصل)", "Packages (Dep/Arr)")}</th>
                      <th>{t("الحجم / الوزن", "Vol / Weight")}</th>
                      <th>{t("تحصيل COD", "COD (JOD)")}</th>
                      <th>{t("الحالة", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {manifestShipments.map((s) => {
                      const missing = s.packages.filter((p) => p.condition === "missing").length;
                      const arrived = s.packages.filter((p) => p.scannedAtAmmanWarehouse).length;
                      return (
                        <tr key={s.ref}>
                          <td className="mono" style={{ fontWeight: 700 }}>{s.ref}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{s.senderName}</div>
                            <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{s.recipientName}</div>
                          </td>
                          <td>{s.destinationCity}</td>
                          <td className="mono">
                            {s.packages.length} / {manifestTrip.status === "arrived_amman" ? arrived : "—"}
                          </td>
                          <td className="mono">{s.volumeM3} m³ / {s.weightKg} kg</td>
                          <td className="mono" style={{ fontWeight: 700 }}>JOD {s.financials.codRemainingJod}</td>
                          <td>
                            {missing > 0 ? (
                              <span className="badge badge-danger">{t(`ناقص ${missing}`, `Missing ${missing}`)}</span>
                            ) : (
                              <span className="badge badge-success">{t("مكتمل", "Complete")}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: CUSTOMS & BROKER PORTAL */}
      {section === "customs" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="card-dark">
            <div style={{ fontWeight: 700, marginBottom: 10 }}>
              {t("مسار التخليص العابر للحدود (الإمارات ← السعودية ← الأردن)", "Cross-Border Customs Pipeline (UAE → KSA Transit → Jordan)")}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: "0.86rem" }}>
              {[
                t("1. مستودع دبي", "1. UAE Hub"),
                t("2. تصدير جمارك دبي", "2. Dubai Export"),
                t("3. ترانزيت السعودية", "3. Saudi Transit"),
                t("4. حدود العمري — الأردن", "4. Jordan Border"),
                t("5. مراجعة المخلّص / الإعفاءات", "5. Broker & Exemptions"),
                t("6. مستودع عمّان", "6. Amman Hub"),
              ].map((st) => (
                <span key={st} style={{ background: "rgba(255,255,255,0.1)", padding: "6px 12px", borderRadius: 999 }}>
                  {st}
                </span>
              ))}
            </div>
          </div>

          {shipments.map((s) => (
            <div key={s.ref} className="card">
              <div className="card-header" style={{ flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span className="mono" style={{ fontWeight: 800 }}>{s.ref}</span>
                    <span className="badge badge-neutral">{s.classification.replace(/_/g, " ")}</span>
                    {s.exemptionEligible && (
                      <span className="badge badge-teal">
                        {t("مؤهل لإعفاء العودة النهائية (الأردن)", "Jordan Returning-Resident Exemption Eligible")}
                      </span>
                    )}
                    {s.customsHold && (
                      <span className="badge badge-danger">{t("تعليق جمركي نشط", "CUSTOMS HOLD")}</span>
                    )}
                  </div>
                  <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                    {s.senderName} → {s.destinationCity}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  {s.customsHold ? (
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      onClick={() => updateCustoms(s.ref, { customsHold: false, customsStatus: "cleared" })}
                    >
                      {t("فك التعليق وتخليص الشحنة", "Release Hold & Mark Cleared")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => updateCustoms(s.ref, { customsHold: true, customsStatus: "broker_hold" })}
                    >
                      {t("وضع تعليق مراجعة مخلّص", "Place Broker Hold")}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                {s.customsDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="card-subtle"
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{t(doc.typeAr, doc.typeEn)}</div>
                      {doc.referenceNo && <div className="mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>{doc.referenceNo}</div>}
                    </div>
                    {doc.status === "verified" ? (
                      <span className="badge badge-success">{t("معتمد", "Verified")}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => updateCustoms(s.ref, { verifyDocId: doc.id, customsHold: false })}
                      >
                        {t("اعتماد الوثيقة", "Verify Doc")}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
