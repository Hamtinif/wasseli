"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Box,
  Calculator,
  Globe,
  Home,
  Menu,
  PackageCheck,
  Search,
  Store,
  Truck,
  Warehouse,
  X,
} from "lucide-react";
import { useLang } from "@/lib/i18n";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { lang, toggleLang, t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { href: "/", ar: "الرئيسية", en: "Home", icon: Home },
    { href: "/quote", ar: "عرض سعر", en: "Quote", icon: Calculator },
    { href: "/track", ar: "تتبع", en: "Track", icon: Search },
    { href: "/packing", ar: "التغليف", en: "Packing", icon: PackageCheck },
    { href: "/intake", ar: "المكتب والمتاجر", en: "Intake", icon: Store },
    { href: "/warehouse", ar: "المستودع", en: "WMS", icon: Warehouse },
    { href: "/driver", ar: "السائق", en: "Driver", icon: Truck },
    { href: "/owner", ar: "الإدارة", en: "Owner", icon: BarChart3 },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand-lockup" id="brand-home-link">
            <span className="brand-mark" aria-hidden="true">
              <Box size={20} color="#C85A28" strokeWidth={2.3} />
            </span>
            <span className="brand-text">
              <span className="brand-name">
                {t("وصلّي من أربيلا", "Wasseli")}
              </span>
              <span className="brand-powered">
                {t("Powered by Arabella", "Powered by Arabella")}
              </span>
            </span>
          </Link>

          <nav className="nav-links" aria-label={t("بوابات المنصة", "Platform Portals")}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${isActive(item.href) ? "active" : ""}`}
                >
                  <Icon size={15} />
                  <span>{t(item.ar, item.en)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              id="lang-toggle-btn"
              className="lang-btn"
              onClick={toggleLang}
              aria-label="Toggle language"
            >
              <Globe size={15} />
              <span>{lang === "ar" ? "EN" : "العربية"}</span>
            </button>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${menuOpen ? "open" : ""}`}>
          <div className="mobile-drawer-grid">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${isActive(item.href) ? "active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon size={15} />
                  <span>{t(item.ar, item.en)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <div style={{ fontWeight: 700, fontSize: "1.08rem" }}>
              {t("وصلّي من أربيلا — Wasseli", "Wasseli — وصلّي من أربيلا")}
            </div>
            <div style={{ color: "var(--ink-on-dark-muted)", fontSize: "0.86rem", marginTop: 4 }}>
              {t(
                "نظام التشغيل اللوجستي الرقمي المتكامل للشحن المجمّع بين الإمارات والأردن — Powered by Arabella",
                "Complete Digital Logistics Operating System for UAE–Jordan Consolidated Freight — Powered by Arabella"
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: "0.85rem", color: "var(--ink-on-dark-muted)" }}>
            <Link href="/quote">{t("عرض سعر", "Get Quote")}</Link>
            <Link href="/track">{t("تتبع الشحنة", "Track")}</Link>
            <Link href="/packing">{t("بوابة التغليف", "Packing Portal")}</Link>
            <Link href="/warehouse">{t("المستودعات والجمارك", "Warehouse & Customs")}</Link>
            <Link href="/owner">{t("لوحة الإدارة", "Owner Dashboard")}</Link>
          </div>
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        {[
          { href: "/", ar: "الرئيسية", en: "Home", icon: Home },
          { href: "/quote", ar: "تسعير", en: "Quote", icon: Calculator },
          { href: "/track", ar: "تتبع", en: "Track", icon: Search },
          { href: "/warehouse", ar: "المستودع", en: "WMS", icon: Warehouse },
          { href: "/owner", ar: "الإدارة", en: "Owner", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`mobile-bottom-link ${isActive(item.href) ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{t(item.ar, item.en)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
