"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Package,
  PackageCheck,
  QrCode,
  Search,
  ShieldCheck,
  Store,
  Truck,
  Warehouse,
} from "lucide-react";
import { useLang } from "@/lib/i18n";

export default function HomePage() {
  const { lang, t } = useLang();
  const router = useRouter();
  const [trackInput, setTrackInput] = useState("");
  const DirArrow = lang === "ar" ? ArrowLeft : ArrowRight;

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackInput.trim() || "AE-JO-0002481";
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-wrap">
        <div className="container">
          <div className="hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker">
                <Truck size={17} />
                <span>
                  {t(
                    "وصلّي من أربيلا • شحن مجمّع رقمي من الإمارات إلى الأردن",
                    "Wasseli powered by Arabella • UAE to Jordan Consolidated Freight"
                  )}
                </span>
              </div>

              <h1 className="hero-h1">
                {t(
                  "شحن أثاثك وأغراضك من الإمارات إلى الأردن بكل وضوح، طرداً بطرد.",
                  "Ship your home, furniture, or parcels from the UAE to Jordan — tracked package by package."
                )}
              </h1>

              <p className="hero-lead">
                {t(
                  "من أول عرض سعر ذكي وحتى التسليم وتحصيل الدفعات في عمّان والزرقاء وإربد — كل قطعة موثّقة بالصورة والـ QR بدون تحميل تطبيق.",
                  "From AI-assisted instant quotes to QR-labeled packing, cross-border customs, and doorstep delivery in Jordan — mobile-first, bilingual, with zero app download."
                )}
              </p>

              {/* Quick Track Bar */}
              <form
                onSubmit={handleQuickTrack}
                style={{
                  display: "flex",
                  gap: 8,
                  maxWidth: 520,
                  marginTop: 4,
                  flexWrap: "wrap",
                }}
              >
                <input
                  id="home-quick-track-input"
                  className="input"
                  style={{ flex: "1 1 240px" }}
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder={t(
                    "أدخل رقم الشحنة مثل 2481 أو AE-JO-0002481",
                    "Enter shipment ref e.g. 2481 or AE-JO-0002481"
                  )}
                />
                <button type="submit" id="home-quick-track-btn" className="btn btn-dark">
                  <Search size={16} />
                  <span>{t("تتبع الآن", "Track Now")}</span>
                </button>
              </form>

              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle2 size={15} color="var(--status-success)" />
                  {t("ابدأ بدون تسجيل حساب", "Start without registering")}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <QrCode size={15} color="var(--brand-teal)" />
                  {t("ملصق QR لكل قطعة مفكوكة", "Individual QR label per item")}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <ShieldCheck size={15} color="var(--brand-copper)" />
                  {t("تحديثات فورية عبر واتساب", "Automated WhatsApp updates")}
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <img
                src="/images/hero-freight.jpg"
                alt={t(
                  "مركز الشحن المجمّع وصلّي من أربيلا بين دبي وعمّان",
                  "Wasseli powered by Arabella Dubai to Amman consolidated freight hub"
                )}
              />
              <div className="hero-visual-overlay">
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--ink-on-dark-muted)" }}>
                    {t("الرحلة النشطة الآن", "Active Consolidated Linehaul")}
                  </div>
                  <div className="mono" style={{ fontWeight: 700, fontSize: "1rem" }}>
                    Trip DXB-AMM-0087 • 85% Full
                  </div>
                </div>
                <Link href="/track/AE-JO-0002481" className="btn btn-primary btn-sm">
                  <span>{t("مثال تتبع #2481", "Live Demo #2481")}</span>
                  <DirArrow size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* Four Primary Careem-Style Actions */}
          <div className="action-tiles" aria-label={t("الإجراءات الرئيسية", "Primary Actions")}>
            <Link href="/quote" id="action-get-quote" className="action-tile primary">
              <div className="action-tile-icon">
                <Calculator size={22} />
              </div>
              <div>
                <h3>{t("احصل على عرض سعر", "Get a shipping quotation")}</h3>
                <p>
                  {t(
                    "صوّر أثاثك أو اختر غرف المنزل ليحسب المساعد الذكي الحجم والسعر فوراً",
                    "Upload photos, voice notes, or walk through rooms for an AI-assisted quote"
                  )}
                </p>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 700, color: "#f7b594" }}>
                <span>{t("ابدأ التسعير", "Start quote")}</span>
                <DirArrow size={15} />
              </div>
            </Link>

            <Link href="/track" id="action-track-shipment" className="action-tile">
              <div className="action-tile-icon">
                <Search size={22} />
              </div>
              <div>
                <h3>{t("تتبع شحنتي", "Track my shipment")}</h3>
                <p>
                  {t(
                    "تابع المراحل الـ 11، صور التغليف، وأكّد موقع التسليم في الأردن",
                    "View 11 milestones, packing photos, and confirm your Jordan drop-off pin"
                  )}
                </p>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 700, color: "var(--brand-copper)" }}>
                <span>{t("افتح التتبع", "Open tracker")}</span>
                <DirArrow size={15} />
              </div>
            </Link>

            <Link href="/quote?mode=pickup" id="action-schedule-pickup" className="action-tile">
              <div className="action-tile-icon">
                <CalendarClock size={22} />
              </div>
              <div>
                <h3>{t("احجز موعد استلام", "Schedule a pickup")}</h3>
                <p>
                  {t(
                    "استلام من المنزل في دبي، أبوظبي، الشارقة وجميع الإمارات مع فك وتغليف",
                    "Doorstep collection across Dubai, Abu Dhabi & Sharjah with dismantling"
                  )}
                </p>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 700, color: "var(--brand-copper)" }}>
                <span>{t("حدد الموعد", "Book pickup")}</span>
                <DirArrow size={15} />
              </div>
            </Link>

            <Link href="/intake?tab=retailer" id="action-send-warehouse" className="action-tile">
              <div className="action-tile-icon">
                <Store size={22} />
              </div>
              <div>
                <h3>{t("أرسل إلى مستودعنا", "Send directly to our warehouse")}</h3>
                <p>
                  {t(
                    "اشتريت أثاثاً من هوم سنتر أو 2XL؟ احصل على رقم مرجعي لتسليم المتجر ومطابقته",
                    "Bought from Home Centre or 2XL? Get a warehouse delivery reference & intake check"
                  )}
                </p>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 700, color: "var(--brand-copper)" }}>
                <span>{t("إنشاء مرجع تسليم", "Create delivery ref")}</span>
                <DirArrow size={15} />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Three Intake Channels Section */}
      <section className="page-section" style={{ background: "var(--bg-surface)", borderBlock: "1px solid var(--border-subtle)" }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center", gap: 32 }}>
            <div>
              <div className="hero-kicker" style={{ marginBottom: 8 }}>
                <Package size={16} />
                <span>{t("ثلاث طرق مرنة لاستلام شحنتك", "Three Seamless Intake Channels")}</span>
              </div>
              <h2 className="page-title" style={{ marginBottom: 14 }}>
                {t(
                  "سواء من باب بيتك، مكتبنا بدبي، أو مباشرة من متجر الأثاث",
                  "From your home, our Dubai hub, or straight from the furniture retailer"
                )}
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="card-subtle">
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    {t("1. الاستلام والتغليف من المنزل", "1. Home Collection & Professional Packing")}
                  </div>
                  <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
                    {t(
                      "تصوير الأثاث قبل الفك وربط كل لوح خشبي وصندوق براغي بملصق QR يعرض صورته الأصلية عند وصوله للأردن.",
                      "Pre-dismantle photo hierarchy links every wooden panel and hardware kit to its original room & furniture piece."
                    )}
                  </div>
                </div>
                <div className="card-subtle">
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    {t("2. التسليم السريع بالمكتب (أقل من دقيقتين)", "2. Walk-in Office Drop-Off (< 2 Minutes)")}
                  </div>
                  <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
                    {t(
                      "أحضر حقائبك أو كراتينك لمستودع القوز: وزن، تسعير فوري، طباعة ملصقات QR، وإيصال واتساب في دقيقتين.",
                      "Drop suitcases or cartons at our Al Quoz hub: instant weighing, QR printing, and digital WhatsApp receipt."
                    )}
                  </div>
                </div>
                <div className="card-subtle">
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    {t("3. تسليم المتاجر (هوم سنتر، 2XL، ايكيا)", "3. Direct Retailer Delivery (Home Centre, 2XL, IKEA)")}
                  </div>
                  <div style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
                    {t(
                      "مطابقة آلية بين فاتورة المتجر وما وصل فعلياً، مع تقرير نقص فوري للعميل إذا نقص كرسي أو قطعة.",
                      "Automatic expected-vs-received audit at the dock with instant discrepancy alerts if a retailer misses an item."
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderRadius: "var(--radius-xl)", overflow: "hidden", boxShadow: "var(--shadow-md)" }}>
              <img
                src="/images/packing-furniture.jpg"
                alt={t("تغليف الأثاث المنزلي باحترافية", "Professional home furniture packing")}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Complete 7-Role Digital Logistics Ecosystem */}
      <section className="page-section">
        <div className="container">
          <div className="page-header">
            <div>
              <h2 className="page-title">
                {t(
                  "منصة واحدة — سبع تجارب متكاملة تعمل على نفس سجل الشحنة",
                  "One Centralized OS — Seven Role-Tailored Portals"
                )}
              </h2>
              <p className="page-subtitle">
                {t(
                  "جرّب أي بوابة الآن: كل عرض سعر تقبله أو طرد تمسحه يتحدث فوراً في جميع البوابات.",
                  "Explore every role live below: any quotation accepted or package scanned updates across every portal in real time."
                )}
              </p>
            </div>
          </div>

          <div className="grid-3">
            {[
              {
                href: "/quote",
                icon: Calculator,
                tagAr: "العملاء",
                tagEn: "Customers",
                titleAr: "مساعد التسعير الذكي والعرض الرقمي",
                titleEn: "AI Quotation Assistant & WhatsApp Quote",
                descAr: "جولة غرفة بغرفة، تحليل الصور، أسئلة ذكية، وعرض سعر شفاف بالدرهم والدينار.",
                descEn: "Room-by-room inventory, photo AI analysis, contextual questions, and instant AED/JOD digital quotes.",
              },
              {
                href: "/track/AE-JO-0002481",
                icon: Search,
                tagAr: "المرسل والمستلم",
                tagEn: "Sender & Recipient",
                titleAr: "التتبع الفوري وتأكيد موقع الأردن",
                titleEn: "Live Tracking & Jordan Pin Confirmation",
                descAr: "11 مرحلة تتبع، شجرة الأثاث المفكوك بالصور، وتأكيد موقع ووقت التسليم بدون مكالمات.",
                descEn: "11-stage timeline, parent-child furniture photos, and automated Jordan GPS & time-window confirmation.",
              },
              {
                href: "/packing",
                icon: PackageCheck,
                tagAr: "شركات التغليف",
                tagEn: "Packing Partners",
                titleAr: "بوابة فرق التغليف وطباعة ملصقات QR",
                titleEn: "Packing Crew Portal & Thermal QR Labels",
                descAr: "قائمة مهام اليوم، خطوات الاستلام الـ 11، ربط الألواح الخشبية بصورتها الأصلية، وتوقيع العميل.",
                descEn: "Daily jobs, 11-step checklist, pre-dismantle parent-child linking, extra-charge approval, and printable QR labels.",
              },
              {
                href: "/intake",
                icon: Building2,
                tagAr: "المكتب والمتاجر",
                tagEn: "Walk-in & Retailers",
                titleAr: "الشحن السريع واستلام متاجر الأثاث",
                titleEn: "2-Min Walk-in Intake & Retailer Audit",
                descAr: "تسجيل شحنات المكتب بدقيقتين + مطابقة تسليمات هوم سنتر و2XL وتقارير النواقص.",
                descEn: "Rapid counter intake plus expected-vs-received auditing for furniture retailer deliveries.",
              },
              {
                href: "/warehouse",
                icon: Warehouse,
                tagAr: "المستودع والجمارك",
                tagEn: "Warehouse & Customs",
                titleAr: "مستودع الإمارات والأردن وتجميع الشاحنات",
                titleEn: "UAE/Jordan WMS, Truck Loading & Customs",
                descAr: "6 أزرار مسح كبيرة، مواقع التخزين، فحص الشاحنة الخطأ والتعليق الجمركي، ومانيفست تلقائي.",
                descEn: "6-button mobile scanner, QR storage zones, wrong-truck & customs-hold guards, and auto manifests.",
              },
              {
                href: "/driver",
                icon: Truck,
                tagAr: "السائقون",
                tagEn: "Last-Mile Drivers",
                titleAr: "تطبيق سائق التوزيع في الأردن",
                titleEn: "Jordan Driver Route & Proof of Delivery",
                descAr: "توزيع حسب مناطق عمّان والزرقاء، مسح التسليم، صور الأثاث الأصلية، وتحصيل الدفع عند الاستلام.",
                descEn: "Zone-grouped Jordan routes, package scan handover, original furniture photos, PIN/signature & COD.",
              },
              {
                href: "/owner",
                icon: BarChart3,
                tagAr: "المالك والمالية",
                tagEn: "Owner & Finance",
                titleAr: "لوحة المالك، ربحية الشحنة، والمساعد الذكي",
                titleEn: "Owner OS, Profitability & Arabic AI Assistant",
                descAr: "ربحية كل شحنة وشاحنة، مطابقة عهدة السائقين مقابل ذمم العملاء، وسؤال المساعد الذكي بالعربي.",
                descEn: "Per-shipment margins, driver cash vs. customer receivable ledger, and live Arabic AI queries.",
              },
            ].map((portal) => {
              const Icon = portal.icon;
              return (
                <Link
                  key={portal.href}
                  href={portal.href}
                  className="card"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 14,
                    transition: "transform 0.15s ease, border-color 0.15s ease",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                      <span className="badge badge-teal">{t(portal.tagAr, portal.tagEn)}</span>
                      <Icon size={20} color="var(--brand-copper)" />
                    </div>
                    <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem" }}>
                      {t(portal.titleAr, portal.titleEn)}
                    </h3>
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
                      {t(portal.descAr, portal.descEn)}
                    </p>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem", fontWeight: 700, color: "var(--ink-primary)" }}>
                    <span>{t("فتح البوابة", "Open portal")}</span>
                    <DirArrow size={14} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
