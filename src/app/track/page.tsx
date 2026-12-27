"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Truck } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Shipment } from "@/lib/types";

export default function TrackLandingPage() {
  const { t } = useLang();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [shipments, setShipments] = useState<Shipment[]>([]);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((d) => setShipments(d.shipments || []));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/track/${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("تتبع شحنتك لحظة بلحظة", "Track Your Shipment")}</h1>
          <p className="page-subtitle">
            {t(
              "ابحث برقم الشحنة الموحد (مثل AE-JO-0002481 أو 2481) أو رقم الجوال لمعرفة مكان كل طرد وتأكيد موقع التسليم بالأردن.",
              "Search by shipment reference (e.g. AE-JO-0002481 or 2481) or mobile number for live milestone & package tracking."
            )}
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 680, marginBottom: 28 }}>
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            id="track-search-input"
            className="input"
            style={{ flex: "1 1 260px" }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("مثال: 2481 أو AE-JO-0002481 أو +962795541200", "e.g. 2481, AE-JO-0002481, or mobile number")}
          />
          <button type="submit" id="track-search-btn" className="btn btn-primary btn-lg">
            <Search size={17} />
            <span>{t("بحث وتتبع", "Track")}</span>
          </button>
        </form>
      </div>

      <h2 className="card-title" style={{ marginBottom: 14 }}>
        {t("شحنات نشطة للتجربة الفورية", "Active Live Shipments")}
      </h2>
      <div className="grid-2">
        {shipments.map((s) => (
          <Link key={s.ref} href={`/track/${s.ref}`} className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span className="mono" style={{ fontWeight: 800, fontSize: "1.02rem" }}>{s.ref}</span>
              <span className={`badge ${s.customsHold ? "badge-danger" : "badge-teal"}`}>
                {s.customsHold ? t("مراجعة جمركية", "Customs Hold") : s.currentMilestone.replace(/_/g, " ")}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
              <Truck size={16} color="var(--brand-copper)" />
              <span>{s.originEmirate} → {s.destinationCity}</span>
              <span style={{ color: "var(--ink-muted)", fontSize: "0.86rem" }}>• {s.packages.length} {t("طرود", "pkgs")}</span>
            </div>
            <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
              {s.senderName}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
