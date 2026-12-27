"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AlertTriangle, Box, Printer } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { PackageItem } from "@/lib/types";

interface QrLabelSheetProps {
  shipmentRef: string;
  destinationCity: string;
  packages: PackageItem[];
}

export function QrLabelSheet({ shipmentRef, destinationCity, packages }: QrLabelSheetProps) {
  const { t } = useLang();
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    async function generateAll() {
      const next: Record<string, string> = {};
      for (const pkg of packages) {
        const payload = JSON.stringify({
          sys: "WASSELI-ARABELLA",
          pkg: pkg.id,
          ref: shipmentRef,
          dst: destinationCity,
        });
        next[pkg.id] = await QRCode.toDataURL(payload, {
          width: 140,
          margin: 1,
          color: { dark: "#102030", light: "#FFFFFF" },
        });
      }
      if (!cancelled) setQrMap(next);
    }
    generateAll();
    return () => {
      cancelled = true;
    };
  }, [packages, shipmentRef, destinationCity]);

  return (
    <div>
      <div className="card-header no-print">
        <div>
          <h3 className="card-title">
            {t("ملصقات QR الحرارية الجاهزة للطباعة", "Thermal-Ready QR Package Labels")}
          </h3>
          <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
            {t(
              "بدون بيانات شخصية للعميل — تحتوي على الشعار، رمز QR، التسلسل، المدينة، الغرفة، وتعليمات المناولة.",
              "Privacy-safe (zero customer PII) — logo, scannable QR, sequence, destination city, room & handling badges."
            )}
          </div>
        </div>
        <button type="button" className="btn btn-dark btn-sm" onClick={() => window.print()}>
          <Printer size={15} />
          <span>{t("طباعة الملصقات", "Print Labels")}</span>
        </button>
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        {packages.map((pkg) => (
          <div key={pkg.id} className="qr-label-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #102030", paddingBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: "0.9rem" }}>
                <Box size={16} />
                <span>WASSELI • وصلّي</span>
              </div>
              <span className="mono" style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                {String(pkg.sequence).padStart(2, "0")}/{String(pkg.totalInShipment).padStart(2, "0")}
              </span>
            </div>

            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {qrMap[pkg.id] ? (
                <img
                  src={qrMap[pkg.id]}
                  alt={`QR ${pkg.id}`}
                  style={{ width: 94, height: 94, flexShrink: 0, border: "1px solid #ddd", borderRadius: 6 }}
                />
              ) : (
                <div style={{ width: 94, height: 94, background: "#eee", borderRadius: 6 }} />
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="mono" style={{ fontSize: "1.2rem", fontWeight: 800 }}>
                  {pkg.id}
                </div>
                <div className="mono" style={{ fontSize: "0.78rem", color: "#435465" }}>
                  {shipmentRef}
                </div>
                <div style={{ fontWeight: 700, fontSize: "0.86rem", marginTop: 4 }}>
                  {t(pkg.descriptionAr, pkg.descriptionEn)}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  <span className="badge badge-neutral">{destinationCity.toUpperCase()}</span>
                  <span className="badge badge-teal">{t(pkg.roomAr, pkg.roomEn)}</span>
                  {pkg.fragile && (
                    <span className="badge badge-danger">
                      <AlertTriangle size={12} /> {t("قابل للكسر", "FRAGILE")}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {(pkg.handlingNoteAr || pkg.handlingNoteEn) && (
              <div style={{ fontSize: "0.76rem", borderTop: "1px dashed #999", paddingTop: 5, color: "#435465" }}>
                {t(pkg.handlingNoteAr || "", pkg.handlingNoteEn || "")}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
