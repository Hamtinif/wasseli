"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  FileText,
  Mic,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { InventoryItem, ShipmentCategory } from "@/lib/types";

const CATEGORIES: { id: ShipmentCategory; emoji: string; ar: string; en: string }[] = [
  { id: "boxes", emoji: "📦", ar: "كراتين وصناديق", en: "Boxes & cartons" },
  { id: "suitcases", emoji: "🧳", ar: "حقائب وأغراض شخصية", en: "Suitcases & personal belongings" },
  { id: "individual_furniture", emoji: "🛋️", ar: "قطع أثاث مفردة", en: "Individual furniture" },
  { id: "entire_household", emoji: "🏠", ar: "أثاث منزل كامل", en: "Entire household" },
  { id: "appliances", emoji: "📺", ar: "أجهزة كهربائية", en: "Electrical appliances" },
  { id: "retail_purchases", emoji: "🛒", ar: "مشتريات جديدة من المتاجر", en: "New retail purchases" },
  { id: "commercial", emoji: "🚚", ar: "شحنات تجارية", en: "Commercial shipments" },
  { id: "other", emoji: "➕", ar: "أخرى", en: "Other" },
];

const ROOM_PRESETS: Record<
  string,
  { ar: string; en: string; items: { nameAr: string; nameEn: string; volumeM3: number; dismantleRequired?: boolean; fragile?: boolean }[] }
> = {
  "Living room": {
    ar: "غرفة المعيشة",
    en: "Living room",
    items: [
      { nameAr: "كنبة ثلاثية", nameEn: "Three-seater sofa", volumeM3: 2.1 },
      { nameAr: "كرسي مفرد", nameEn: "Armchair", volumeM3: 0.7 },
      { nameAr: "تلفزيون 65 بوصة", nameEn: "Television 65\"", volumeM3: 0.25, fragile: true },
      { nameAr: "طاولة قهوة", nameEn: "Coffee table", volumeM3: 0.45, fragile: true },
    ],
  },
  "Dining room": {
    ar: "غرفة السفرة",
    en: "Dining room",
    items: [
      { nameAr: "طاولة سفرة", nameEn: "Dining table", volumeM3: 0.85, dismantleRequired: true },
      { nameAr: "كراسي سفرة", nameEn: "Dining chairs", volumeM3: 0.2 },
      { nameAr: "بوفيه سفرة", nameEn: "Sideboard cabinet", volumeM3: 1.1 },
    ],
  },
  "Master bedroom": {
    ar: "غرفة النوم الرئيسية",
    en: "Master bedroom",
    items: [
      { nameAr: "سرير كينج مع فرشة", nameEn: "King bed & mattress", volumeM3: 1.8, dismantleRequired: true },
      { nameAr: "خزانة 3 أبواب", nameEn: "3-door wardrobe", volumeM3: 2.0, dismantleRequired: true },
      { nameAr: "تسريحة ومرآة", nameEn: "Dresser & mirror", volumeM3: 0.8, fragile: true },
    ],
  },
  "Children's bedrooms": {
    ar: "غرف الأطفال",
    en: "Children's bedrooms",
    items: [
      { nameAr: "سرير مفرد", nameEn: "Single bed", volumeM3: 1.0, dismantleRequired: true },
      { nameAr: "مكتب دراسة", nameEn: "Study desk", volumeM3: 0.6 },
    ],
  },
  Kitchen: {
    ar: "المطبخ",
    en: "Kitchen",
    items: [
      { nameAr: "ثلاجة", nameEn: "Refrigerator", volumeM3: 1.1, fragile: true },
      { nameAr: "غسالة ملابس", nameEn: "Washing machine", volumeM3: 0.65 },
      { nameAr: "كراتين أدوات مطبخ", nameEn: "Kitchen glassware cartons", volumeM3: 0.15, fragile: true },
    ],
  },
  "Balcony and garden": {
    ar: "البلكونة والحديقة",
    en: "Balcony & garden",
    items: [
      { nameAr: "طقم جلسة خارجية", nameEn: "Outdoor seating set", volumeM3: 1.5 },
      { nameAr: "شواية غاز", nameEn: "BBQ Grill", volumeM3: 0.5 },
    ],
  },
  "Storage room": {
    ar: "غرفة التخزين",
    en: "Storage room",
    items: [
      { nameAr: "دراجة هوائية", nameEn: "Bicycle", volumeM3: 0.4 },
      { nameAr: "كراتين تخزين كبيرة", nameEn: "Large storage cartons", volumeM3: 0.2 },
    ],
  },
  Miscellaneous: {
    ar: "أغراض متنوعة",
    en: "Miscellaneous belongings",
    items: [
      { nameAr: "حقيبة سفر كبيرة", nameEn: "Large suitcase", volumeM3: 0.2 },
      { nameAr: "كرتون ملابس وكتب", nameEn: "Books & clothing carton", volumeM3: 0.15 },
    ],
  },
};

export default function QuoteWizardPage() {
  const { t } = useLang();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<ShipmentCategory>("entire_household");
  const [originEmirate, setOriginEmirate] = useState("Dubai");
  const [pickupAddress, setPickupAddress] = useState("Dubai Marina, Marina Gate");
  const [destinationCity, setDestinationCity] = useState("Amman");
  const [preferredDate, setPreferredDate] = useState("2027-01-03");
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("+97150");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("+96279");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [activeRoom, setActiveRoom] = useState<string>("Living room");
  const [submissionMethods, setSubmissionMethods] = useState<string[]>(["photos", "room_walkthrough"]);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [aiScanned, setAiScanned] = useState(false);
  const [includePacking, setIncludePacking] = useState(true);
  const [hasElevator, setHasElevator] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [items, setItems] = useState<InventoryItem[]>([
    { id: "s1", room: "Living room", nameAr: "كنبة ثلاثية", nameEn: "Three-seater sofa", quantity: 1, volumeM3: 2.1 },
    { id: "s2", room: "Living room", nameAr: "كرسي مفرد", nameEn: "Armchairs", quantity: 2, volumeM3: 0.7 },
    { id: "s3", room: "Dining room", nameAr: "طاولة سفرة", nameEn: "Dining table", quantity: 1, volumeM3: 0.85, dismantleRequired: true },
    { id: "s4", room: "Dining room", nameAr: "كراسي سفرة", nameEn: "Dining chairs", quantity: 6, volumeM3: 0.2 },
    { id: "s5", room: "Living room", nameAr: "تلفزيون 65 بوصة", nameEn: "Television 65\"", quantity: 1, volumeM3: 0.25, fragile: true },
    { id: "s6", room: "Kitchen", nameAr: "ثلاجة", nameEn: "Refrigerator", quantity: 1, volumeM3: 1.1, fragile: true },
  ]);

  const estimate = useMemo(() => {
    const totalVolumeM3 = Number(
      items.reduce((sum, i) => sum + i.volumeM3 * i.quantity, 0).toFixed(2)
    );
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const needsDismantle = items.some((i) => i.dismantleRequired);
    const transportationAed = Math.max(450, Math.round(totalVolumeM3 * 265));
    const packingAed = includePacking ? Math.max(150, Math.round(totalVolumeM3 * 60)) : 0;
    const dismantlingAed = needsDismantle ? 200 : 0;
    const jordanDeliveryAed = destinationCity === "Amman" ? 300 : 380;
    const totalAed = transportationAed + packingAed + dismantlingAed + jordanDeliveryAed;
    const totalJod = Math.round(totalAed * 0.193);
    return {
      totalVolumeM3,
      totalCount,
      transportationAed,
      packingAed,
      dismantlingAed,
      jordanDeliveryAed,
      totalAed,
      totalJod,
    };
  }, [items, includePacking, destinationCity]);

  const addItem = (room: string, preset: { nameAr: string; nameEn: string; volumeM3: number; dismantleRequired?: boolean; fragile?: boolean }) => {
    setItems((prev) => {
      const existing = prev.find((p) => p.nameEn === preset.nameEn && p.room === room);
      if (existing) {
        return prev.map((p) => (p.id === existing.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          room,
          nameAr: preset.nameAr,
          nameEn: preset.nameEn,
          quantity: 1,
          volumeM3: preset.volumeM3,
          dismantleRequired: preset.dismantleRequired,
          fragile: preset.fragile,
        },
      ];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const runAiPhotoScan = () => {
    setAiScanned(true);
    if (!submissionMethods.includes("photos")) {
      setSubmissionMethods((m) => [...m, "photos"]);
    }
    // Adds master bedroom wardrobe & bed detected from uploaded apartment walkthrough photo
    addItem("Master bedroom", {
      nameAr: "خزانة 3 أبواب (رصد AI)",
      nameEn: "3-door wardrobe (AI detected)",
      volumeM3: 2.0,
      dismantleRequired: true,
    });
  };

  const simulateVoiceNote = () => {
    if (isRecording) {
      setIsRecording(false);
      setVoiceTranscript(
        t(
          "مرحباً، عندي أثاث شقة غرفتين في دبي مارينا بدي أشحنه على عبدون بعمّان مع فك غرفة النوم وتغليف المطبخ.",
          "Hi, I have a 2-bedroom apartment in Dubai Marina going to Abdoun, Amman with bedroom dismantling and kitchen packing."
        )
      );
      if (!submissionMethods.includes("voice_note")) {
        setSubmissionMethods((m) => [...m, "voice_note"]);
      }
    } else {
      setIsRecording(true);
    }
  };

  const submitQuote = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          originEmirate,
          pickupAddress,
          destinationCity,
          preferredDate,
          senderName: senderName || t("رامي النسور / Rami Al-Nsour", "Rami Al-Nsour"),
          senderPhone,
          recipientName: recipientName || senderName || t("رامي النسور / Rami Al-Nsour", "Rami Al-Nsour"),
          recipientPhone,
          deliveryAddress,
          submissionMethods,
          items,
          includePacking,
          notes: voiceTranscript,
        }),
      });
      const data = await res.json();
      if (data.id) {
        router.push(`/quote/${data.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t("احصل على عرض سعر ذكي فوري", "Get an Instant AI-Assisted Quote")}
          </h1>
          <p className="page-subtitle">
            {t(
              "ابدأ بدون تسجيل حساب — أخبرنا ماذا تشحن وإلى أين وسنجهز لك عرض سعر مفصّل ورابط واتساب فوراً.",
              "No registration required — tell us what you're shipping and receive a transparent AED/JOD quotation link."
            )}
          </p>
        </div>
        <div className="tabs">
          {[
            { n: 1 as const, ar: "1. ماذا تشحن؟", en: "1. What?" },
            { n: 2 as const, ar: "2. المسار والتواصل", en: "2. Route" },
            { n: 3 as const, ar: "3. المحتويات والـ AI", en: "3. Inventory & AI" },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              className={`tab-btn ${step === s.n ? "active" : ""}`}
              onClick={() => setStep(s.n)}
            >
              {t(s.ar, s.en)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: "1.35fr 0.65fr", alignItems: "start" }}>
        {/* Left Main Wizard */}
        <div className="card">
          {step === 1 && (
            <div>
              <h2 className="card-title" style={{ marginBottom: 14 }}>
                {t("الخطوة 1 — ماذا تريد أن تشحن؟", "Step 1 — What are you shipping?")}
              </h2>
              <div className="grid-2" style={{ gap: 10 }}>
                {CATEGORIES.map((c) => {
                  const selected = category === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "14px 16px",
                        borderRadius: 12,
                        border: selected
                          ? "2px solid var(--brand-copper)"
                          : "1px solid var(--border-subtle)",
                        background: selected ? "var(--brand-copper-soft)" : "var(--bg-surface)",
                        cursor: "pointer",
                        textAlign: "start",
                        fontWeight: 600,
                      }}
                    >
                      <span style={{ fontSize: "1.4rem" }}>{c.emoji}</span>
                      <span>{t(c.ar, c.en)}</span>
                    </button>
                  );
                })}
              </div>
              <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  id="quote-next-step-1"
                  className="btn btn-primary btn-lg"
                  onClick={() => setStep(2)}
                >
                  {t("المتابعة إلى المسار", "Continue to Route")}
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="card-title" style={{ marginBottom: 14 }}>
                {t("الخطوة 2 — من أين وإلى أين؟", "Step 2 — Where is it going?")}
              </h2>
              <div className="field-grid">
                <div className="field">
                  <label className="label">{t("الإمارة (الاستلام في الإمارات)", "Origin Emirate (UAE)")}</label>
                  <select className="select" value={originEmirate} onChange={(e) => setOriginEmirate(e.target.value)}>
                    <option value="Dubai">{t("دبي — Dubai", "Dubai")}</option>
                    <option value="Abu Dhabi">{t("أبوظبي — Abu Dhabi", "Abu Dhabi")}</option>
                    <option value="Sharjah">{t("الشارقة — Sharjah", "Sharjah")}</option>
                    <option value="Ajman">{t("عجمان — Ajman", "Ajman")}</option>
                    <option value="Al Ain">{t("العين — Al Ain", "Al Ain")}</option>
                    <option value="Ras Al Khaimah">{t("رأس الخيمة — RAK", "Ras Al Khaimah")}</option>
                  </select>
                </div>

                <div className="field">
                  <label className="label">{t("المدينة في الأردن", "Destination City (Jordan)")}</label>
                  <select className="select" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)}>
                    <option value="Amman">{t("عمّان — Amman", "Amman")}</option>
                    <option value="Zarqa">{t("الزرقاء — Zarqa", "Zarqa")}</option>
                    <option value="Irbid">{t("إربد — Irbid", "Irbid")}</option>
                    <option value="Salt">{t("السلط — Salt", "Salt")}</option>
                    <option value="Madaba">{t("مادبا — Madaba", "Madaba")}</option>
                    <option value="Aqaba">{t("العقبة — Aqaba", "Aqaba")}</option>
                  </select>
                </div>

                <div className="field field-full">
                  <label className="label">{t("موقع الاستلام التفصيلي", "Pickup Location")}</label>
                  <input
                    className="input"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder={t("الحي، البرج أو الفيلا", "Community, tower or villa")}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("اسم المرسل", "Sender Name")}</label>
                  <input
                    className="input"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder={t("مثال: رامي النسور", "e.g. Rami Al-Nsour")}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("جوال المرسل (واتساب)", "Sender Mobile (WhatsApp)")}</label>
                  <input
                    className="input mono"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("اسم المستلم في الأردن (إن كان مختلفاً)", "Recipient Name in Jordan")}</label>
                  <input
                    className="input"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={t("يمكن أن يكون شخصاً آخر", "Can be a different person")}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("جوال المستلم في الأردن", "Recipient Mobile (Jordan)")}</label>
                  <input
                    className="input mono"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("تاريخ الشحن المفضّل", "Preferred Shipping Date")}</label>
                  <input
                    type="date"
                    className="input"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("عنوان التسليم بالأردن (اختياري الآن)", "Jordan Delivery Address (Optional)")}</label>
                  <input
                    className="input"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={t("عبدون، خلدا، دابوق...", "Abdoun, Khalda, Dabouq...")}
                  />
                </div>
              </div>

              <div style={{ marginTop: 22, display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                  {t("السابق", "Back")}
                </button>
                <button
                  type="button"
                  id="quote-next-step-2"
                  className="btn btn-primary btn-lg"
                  onClick={() => setStep(3)}
                >
                  {t("المتابعة إلى المحتويات والـ AI", "Continue to Inventory & AI")}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <h2 className="card-title">
                  {t("الخطوة 3 — أرِنا شحنتك (صور، فيديو، صوت، أو غرفة بغرفة)", "Step 3 — Show Us Your Shipment")}
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
                  {t(
                    "المرور على الغرف يمنع نسيان الأغراض قبل يوم الاستلام ويضمن تسعيراً دقيقاً.",
                    "Walking through each room prevents forgotten belongings and keeps your final price accurate."
                  )}
                </p>
              </div>

              {/* AI Multi-modal intake actions */}
              <div className="grid-2" style={{ gap: 10 }}>
                <button
                  type="button"
                  id="ai-photo-analyze-btn"
                  className="btn btn-teal"
                  onClick={runAiPhotoScan}
                  style={{ justifyContent: "flex-start" }}
                >
                  <Camera size={17} />
                  <span>
                    {aiScanned
                      ? t("تم تحليل صور الغرف بالذكاء الاصطناعي ✓", "AI Photo Inventory Analyzed ✓")
                      : t("تحليل صور الأثاث بالذكاء الاصطناعي (AI)", "Analyze Apartment Photos with AI")}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={simulateVoiceNote}
                  style={{ justifyContent: "flex-start" }}
                >
                  <Mic size={17} color={isRecording ? "var(--status-danger)" : "currentColor"} />
                  <span>
                    {isRecording
                      ? t("إيقاف التسجيل وتفريغ الصوت...", "Stop & Transcribe Arabic/EN Voice...")
                      : t("تسجيل ملاحظة صوتية (عربي / إنجليزي)", "Record Voice Note (AR / EN)")}
                  </span>
                </button>

                <label className="btn btn-outline" style={{ justifyContent: "flex-start" }}>
                  <FileText size={17} />
                  <span>{t("رفع فاتورة متجر أو قائمة تعبئة", "Upload Retailer Invoice / Packing List")}</span>
                  <input type="file" hidden />
                </label>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() =>
                    setSubmissionMethods((m) =>
                      m.includes("video_survey") ? m : [...m, "video_survey"]
                    )
                  }
                  style={{ justifyContent: "flex-start" }}
                >
                  <Video size={17} />
                  <span>
                    {submissionMethods.includes("video_survey")
                      ? t("تم طلب معاينة فيديو عن بُعد ✓", "Remote Video Survey Requested ✓")
                      : t("حجز معاينة فيديو عن بُعد", "Book Remote Video Inspection")}
                  </span>
                </button>
              </div>

              {voiceTranscript && (
                <div className="card-subtle" style={{ borderInlineStart: "4px solid var(--brand-teal)" }}>
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--brand-teal)" }}>
                    {t("تفريغ الملاحظة الصوتية بالذكاء الاصطناعي", "AI Voice Note Transcript")}
                  </div>
                  <div style={{ fontSize: "0.9rem", marginTop: 4 }}>{voiceTranscript}</div>
                </div>
              )}

              {/* Room-by-room selector */}
              <div>
                <div style={{ fontSize: "0.86rem", fontWeight: 700, marginBottom: 8 }}>
                  {t("اختر الغرفة لإضافة قطعها (8 غرف)", "Room-by-Room Household Guide (8 Rooms)")}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                  {Object.entries(ROOM_PRESETS).map(([roomKey, roomData]) => (
                    <button
                      key={roomKey}
                      type="button"
                      className={`btn btn-sm ${activeRoom === roomKey ? "btn-dark" : "btn-outline"}`}
                      onClick={() => setActiveRoom(roomKey)}
                    >
                      {t(roomData.ar, roomData.en)}
                    </button>
                  ))}
                </div>

                <div className="grid-2" style={{ gap: 8 }}>
                  {ROOM_PRESETS[activeRoom].items.map((preset) => (
                    <button
                      key={preset.nameEn}
                      type="button"
                      onClick={() => addItem(activeRoom, preset)}
                      className="card-subtle"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        cursor: "pointer",
                        padding: "10px 12px",
                        textAlign: "start",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                          {t(preset.nameAr, preset.nameEn)}
                        </div>
                        <div className="mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          {preset.volumeM3} m³
                          {preset.dismantleRequired ? ` • ${t("فك", "Dismantle")}` : ""}
                          {preset.fragile ? ` • ${t("قابل للكسر", "Fragile")}` : ""}
                        </div>
                      </div>
                      <Plus size={16} color="var(--brand-copper)" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Contextual AI Follow-up Questions */}
              <div className="card-subtle" style={{ background: "var(--brand-teal-soft)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, color: "var(--brand-teal)", marginBottom: 10 }}>
                  <Sparkles size={17} />
                  <span>{t("أسئلة مساعد التسعير الذكي للتأكد من الدقة", "AI Quotation Assistant Follow-Up Checks")}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.9rem" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={includePacking}
                      onChange={(e) => setIncludePacking(e.target.checked)}
                    />
                    <span>
                      {t(
                        "تضمين خدمة التغليف الاحترافي الكامل وفك الخزائن والأسرة",
                        "Include professional full packing & wardrobe/bed dismantling"
                      )}
                    </span>
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={hasElevator}
                      onChange={(e) => setHasElevator(e.target.checked)}
                    />
                    <span>
                      {t(
                        "يتوفر مصعد خدمة في موقع الاستلام بالإمارات",
                        "Service elevator is available at the UAE pickup location"
                      )}
                    </span>
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                  {t("السابق", "Back")}
                </button>
                <button
                  type="button"
                  id="submit-quote-btn"
                  className="btn btn-primary btn-lg"
                  disabled={submitting || items.length === 0}
                  onClick={submitQuote}
                >
                  <Check size={18} />
                  <span>
                    {submitting
                      ? t("جاري إنشاء عرض السعر...", "Generating Digital Quotation...")
                      : t("إصدار عرض السعر الرقمي ورابط واتساب", "Generate Digital Quotation & WhatsApp Link")}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Live AI Inventory & Pricing Summary */}
        <aside className="card" style={{ position: "sticky", top: 88 }}>
          <div className="card-header">
            <h3 className="card-title">{t("ملخص القائمة والتسعير الذكي", "Live AI Inventory & Quote")}</h3>
            <span className="badge badge-copper mono">{estimate.totalVolumeM3} m³</span>
          </div>

          <div style={{ maxHeight: 260, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "8px 10px",
                  borderRadius: 10,
                  background: "var(--bg-subtle)",
                  fontSize: "0.86rem",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{t(item.nameAr, item.nameEn)}</div>
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                    {(item.volumeM3 * item.quantity).toFixed(2)} m³
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ padding: "2px 8px" }}
                    onClick={() => updateQty(item.id, -1)}
                  >
                    −
                  </button>
                  <span className="mono" style={{ minWidth: 18, textAlign: "center", fontWeight: 700 }}>
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ padding: "2px 8px" }}
                    onClick={() => updateQty(item.id, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: 4 }}
                    onClick={() => updateQty(item.id, -item.quantity)}
                    aria-label="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("النقل البري (الإمارات ← الأردن)", "Cross-Border Transport")}</span>
              <span className="mono">AED {estimate.transportationAed.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("التغليف الاحترافي", "Packing")}</span>
              <span className="mono">AED {estimate.packingAed.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("فك الأثاث", "Dismantling")}</span>
              <span className="mono">AED {estimate.dismantlingAed.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("التوصيل داخل الأردن", "Delivery in Jordan")}</span>
              <span className="mono">AED {estimate.jordanDeliveryAed.toLocaleString()}</span>
            </div>

            <div
              style={{
                borderTop: "2px solid var(--ink-primary)",
                paddingTop: 10,
                marginTop: 4,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span style={{ fontWeight: 700 }}>{t("الإجمالي التقديري", "Estimated Total")}</span>
              <div style={{ textAlign: "end" }}>
                <div className="mono" style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--brand-copper)" }}>
                  AED {estimate.totalAed.toLocaleString()}
                </div>
                <div className="mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  ≈ JOD {estimate.totalJod.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
