"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  FileText,
  Mic,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Video,
  X,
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

const SIZE_PRESETS = [
  { id: "small", ar: "صغير (كرتون / حقيبة • 0.15 م³)", en: "Small (Box / Bag • 0.15 m³)", volumeM3: 0.15 },
  { id: "medium", ar: "متوسط (طاولة / كرسي / شاشة • 0.45 م³)", en: "Medium (Table / Chair / TV • 0.45 m³)", volumeM3: 0.45 },
  { id: "large", ar: "كبير (ثلاجة / غسالة / سرير • 1.2 م³)", en: "Large (Fridge / Bed • 1.2 m³)", volumeM3: 1.2 },
  { id: "xl", ar: "كبير جداً (كنبة ثلاثية / خزانة • 2.1 م³)", en: "Extra Large (3-Seat Sofa / Wardrobe • 2.1 m³)", volumeM3: 2.1 },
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
    en: "Miscellaneous",
    items: [
      { nameAr: "حقيبة سفر كبيرة", nameEn: "Large suitcase", volumeM3: 0.2 },
      { nameAr: "كرتون ملابس وكتب", nameEn: "Books & clothing carton", volumeM3: 0.15 },
    ],
  },
};

interface UploadedPhoto {
  id: string;
  name: string;
  dataUrl: string;
  mimeType: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function QuoteWizardPage() {
  const { lang, t } = useLang();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Start EMPTY — zero preselected items so the user builds their own shipment!
  const [items, setItems] = useState<InventoryItem[]>([]);

  // Step 1 & Step 2 fields
  const [category, setCategory] = useState<ShipmentCategory>("individual_furniture");
  const [originEmirate, setOriginEmirate] = useState("Dubai");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destinationCity, setDestinationCity] = useState("Amman");
  const [preferredDate, setPreferredDate] = useState("2027-01-03");
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("+97150");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("+96279");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  // Custom item input state (usable both in main panel and quick-add inside estimate card)
  const [customName, setCustomName] = useState("");
  const [customQty, setCustomQty] = useState("1");
  const [customSizeId, setCustomSizeId] = useState("medium");
  const [customRoom, setCustomRoom] = useState("Living room");
  const [customFragile, setCustomFragile] = useState(false);
  const [customDismantle, setCustomDismantle] = useState(false);

  // Quick-add directly inside Price Estimate card
  const [quickItemName, setQuickItemName] = useState("");
  const [quickItemQty, setQuickItemQty] = useState("1");
  const [quickItemSize, setQuickItemSize] = useState("0.45");

  // Real Voice, Free-Text Description, Photo, Video, and Document states
  const [descriptionText, setDescriptionText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [videoPreview, setVideoPreview] = useState<{ name: string; url: string } | null>(null);
  const [docs, setDocs] = useState<string[]>([]);
  const [videoSurveyBooked, setVideoSurveyBooked] = useState(false);

  // AI Analyzer state
  const [analyzing, setAnalyzing] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);
  const [aiFollowUps, setAiFollowUps] = useState<{ questionAr: string; questionEn: string }[]>([]);

  // Options
  const [activeRoom, setActiveRoom] = useState<string>("Living room");
  const [includePacking, setIncludePacking] = useState(true);
  const [hasElevator, setHasElevator] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // HONEST ZERO-BASED PRICING: 0 items = AED 0 across every single line!
  const estimate = useMemo(() => {
    const totalVolumeM3 = Number(
      items.reduce((sum, i) => sum + i.volumeM3 * i.quantity, 0).toFixed(2)
    );
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

    if (items.length === 0 || totalVolumeM3 <= 0) {
      return {
        totalVolumeM3: 0,
        totalCount: 0,
        transportationAed: 0,
        packingAed: 0,
        dismantlingAed: 0,
        jordanDeliveryAed: 0,
        totalAed: 0,
        totalJod: 0,
      };
    }

    const needsDismantle = items.some((i) => i.dismantleRequired);
    const transportationAed = Math.max(250, Math.round(totalVolumeM3 * 265));
    const packingAed = includePacking ? Math.max(100, Math.round(totalVolumeM3 * 60)) : 0;
    const dismantlingAed = needsDismantle ? 200 : 0;
    const jordanDeliveryAed = destinationCity === "Amman" ? 250 : 320;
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

  const mergeItemsIntoList = (incoming: InventoryItem[]) => {
    setItems((prev) => {
      const next = [...prev];
      for (const inc of incoming) {
        const idx = next.findIndex(
          (p) => p.nameEn.toLowerCase() === inc.nameEn.toLowerCase() && p.room === inc.room
        );
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + inc.quantity };
        } else {
          next.push(inc);
        }
      }
      return next;
    });
  };

  const addPresetItem = (
    room: string,
    preset: { nameAr: string; nameEn: string; volumeM3: number; dismantleRequired?: boolean; fragile?: boolean }
  ) => {
    mergeItemsIntoList([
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
    ]);
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = customName.trim();
    if (!label) return;
    const sizePreset = SIZE_PRESETS.find((s) => s.id === customSizeId) || SIZE_PRESETS[1];
    mergeItemsIntoList([
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        room: customRoom,
        nameAr: label,
        nameEn: label,
        quantity: Math.max(1, Number(customQty) || 1),
        volumeM3: sizePreset.volumeM3,
        fragile: customFragile,
        dismantleRequired: customDismantle,
      },
    ]);
    setCustomName("");
    setCustomQty("1");
    setCustomFragile(false);
    setCustomDismantle(false);
  };

  const handleQuickAddFromSidebar = (e: React.FormEvent) => {
    e.preventDefault();
    const label = quickItemName.trim();
    if (!label) return;
    mergeItemsIntoList([
      {
        id: `quick-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        room: "Miscellaneous",
        nameAr: label,
        nameEn: label,
        quantity: Math.max(1, Number(quickItemQty) || 1),
        volumeM3: Number(quickItemSize) || 0.45,
      },
    ]);
    setQuickItemName("");
    setQuickItemQty("1");
  };

  const updateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  // Real Photo File Upload -> Data URL thumbnails
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const loaded: UploadedPhoto[] = [];
    for (const file of files.slice(0, 6)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(file);
      });
      loaded.push({
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        dataUrl,
        mimeType: file.type || "image/jpeg",
      });
    }
    setPhotos((prev) => [...prev, ...loaded]);
    e.target.value = "";
  };

  // Real Video Walkthrough Upload
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVideoPreview({ name: file.name, url });
    e.target.value = "";
  };

  // Real Document Upload
  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setDocs((prev) => [...prev, ...files.map((f) => f.name)]);
    e.target.value = "";
  };

  // Real Microphone Voice Recording + Live Arabic/English Speech Recognition
  const toggleVoiceRecording = async () => {
    setMicError(null);

    if (isRecording) {
      mediaRecorderRef.current?.stop();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsRecording(false);
      return;
    }

    try {
      // 1. Start real audio recording if supported
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
          setAudioUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((tr) => tr.stop());
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      }

      // 2. Start live browser Speech-to-Text (Arabic / English) if available
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechCtor) {
        const rec = new SpeechCtor();
        rec.lang = lang === "ar" ? "ar-JO" : "en-US";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          const spoken = Array.from({ length: event.results.length }, (_, idx) => event.results[idx][0].transcript).join(" ");
          setDescriptionText(spoken);
        };
        rec.onerror = () => {};
        recognitionRef.current = rec;
        rec.start();
      }

      setIsRecording(true);
    } catch {
      setMicError(
        t(
          "تعذر الوصول للميكروفون على هذا المتصفح — يمكنك كتابة وصف أغراضك أدناه مباشرة.",
          "Microphone permission unavailable — you can type what you're shipping in the box below."
        )
      );
    }
  };

  // Call real /api/ai/analyze with user's voice/text description AND uploaded photos
  const runAiExtraction = async () => {
    if (!descriptionText.trim() && photos.length === 0) {
      setAiStatusMsg(
        t(
          "اكتب أو سجّل وصف أغراضك أو ارفع صورة أولاً ليتم تحليلها.",
          "Describe your items by voice/text or upload a photo first to analyze."
        )
      );
      return;
    }

    setAnalyzing(true);
    setAiStatusMsg(null);
    try {
      const encodedImages = photos.slice(0, 4).map((ph) => ({
        name: ph.name,
        mimeType: ph.mimeType,
        data: ph.dataUrl.includes(",") ? ph.dataUrl.split(",")[1] : ph.dataUrl,
      }));

      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: descriptionText,
          images: encodedImages,
          lang,
        }),
      });
      if (!res.ok) throw new Error("Analyze failed");
      const data = await res.json();
      const extracted: InventoryItem[] = data.items || [];
      if (extracted.length > 0) {
        mergeItemsIntoList(extracted);
        setAiFollowUps(data.questions || []);
        setAiStatusMsg(
          t(
            `تم استخراج ${extracted.length} أصناف وإضافتها فوراً إلى ملخص التسعير ✓`,
            `Extracted ${extracted.length} item(s) and added them to your live estimate ✓`
          )
        );
      } else {
        setAiStatusMsg(
          t(
            "لم يتم التعرف على قطع محددة — أضفها يدوياً من نموذج إضافة الأغراض.",
            "No specific items matched — add them directly using the custom item form."
          )
        );
      }
    } catch {
      setAiStatusMsg(t("حدث خطأ أثناء التحليل، حاول مرة أخرى.", "Analysis failed, please try again."));
    } finally {
      setAnalyzing(false);
    }
  };

  const hasAnythingToSubmit =
    items.length > 0 ||
    photos.length > 0 ||
    Boolean(audioUrl) ||
    Boolean(videoPreview) ||
    descriptionText.trim().length > 0 ||
    docs.length > 0 ||
    videoSurveyBooked;

  const submitQuote = async () => {
    if (!hasAnythingToSubmit) {
      setSubmitError(
        t(
          "أضف غرضاً واحداً على الأقل، أو ارفع صورة / تسجيل صوتي لشحنتك قبل إرسال الطلب.",
          "Add at least one item, or attach a photo / voice note / description before submitting."
        )
      );
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      const methods: string[] = [];
      if (items.length > 0) methods.push("itemized_list");
      if (photos.length > 0) methods.push(`photos(${photos.length})`);
      if (audioUrl) methods.push("voice_note");
      if (videoPreview) methods.push("video_walkthrough");
      if (docs.length > 0) methods.push("documents");
      if (videoSurveyBooked) methods.push("video_survey");

      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          originEmirate,
          pickupAddress: pickupAddress || originEmirate,
          destinationCity,
          preferredDate,
          senderName: senderName || t("عميل وصلّي", "Wasseli Customer"),
          senderPhone,
          recipientName: recipientName || senderName || t("المستلم في الأردن", "Jordan Recipient"),
          recipientPhone,
          deliveryAddress,
          submissionMethods: methods,
          items,
          includePacking,
          notes: [
            descriptionText.trim(),
            photos.length ? `Attached ${photos.length} photo(s)` : "",
            audioUrl ? "Attached voice recording" : "",
            videoPreview ? `Attached video: ${videoPreview.name}` : "",
            docs.length ? `Attached docs: ${docs.join(", ")}` : "",
          ]
            .filter(Boolean)
            .join(" | "),
        }),
      });
      if (!res.ok) throw new Error("Quote submission failed");
      const data = await res.json();
      if (data.id) {
        router.push(`/quote/${data.id}`);
      }
    } catch {
      setSubmitError(t("تعذر إرسال عرض السعر، يرجى المحاولة مرة أخرى.", "Could not submit quote, please retry."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t("احصل على عرض سعر لشحنتك", "Build Your Shipping Quote")}
          </h1>
          <p className="page-subtitle">
            {t(
              "أضف الأغراض التي تريد شحنها بنفسك، أو اشرحها بالصوت والصور والفيديو ليحسب النظام السعر فوراً من الصفر.",
              "Add exactly what you want to ship — or explain it with voice notes, photos, or video for an honest quote starting from AED 0."
            )}
          </p>
        </div>

        <div className="tabs">
          {[
            { n: 1 as const, ar: "1. أضف أغراضك (صوت/صور/يدوي)", en: "1. Your Items (Voice/Photo)" },
            { n: 2 as const, ar: "2. المسار والتواصل", en: "2. Route & Mobile" },
            { n: 3 as const, ar: "3. مراجعة وإرسال", en: "3. Review & Submit" },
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

      <div className="split-layout">
        {/* Main Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {step === 1 && (
            <>
              {/* Explain with Voice, Text, Photos, Video */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: "wrap" }}>
                  <div>
                    <h2 className="card-title">
                      {t("اشرح ماذا تريد أن تشحن — بالصوت، بالصور، أو بالكتابة", "Explain What You're Shipping — Voice, Photos, Video, or Text")}
                    </h2>
                    <div style={{ fontSize: "0.85rem", color: "var(--ink-secondary)", marginTop: 3 }}>
                      {t(
                        "سجّل صوتك بالعربي أو الإنجليزي، أو ارفع صور وفيديو أغراضك، والذكاء الاصطناعي يستخرج القطع ويحسب السعر فوراً.",
                        "Record a voice note in Arabic or English, upload real photos/videos, or describe your items — AI extracts everything into your estimate."
                      )}
                    </div>
                  </div>
                </div>

                {/* Voice + Text Box */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <textarea
                    id="quote-free-description"
                    className="textarea"
                    value={descriptionText}
                    onChange={(e) => setDescriptionText(e.target.value)}
                    placeholder={t(
                      "مثال: عندي كنبة ثلاثية، طاولة سفرة و6 كراسي، ثلاجة، و8 كراتين ملابس بدي أشحنهم من دبي لعمّان...",
                      "Example: 1 three-seater sofa, dining table with 6 chairs, refrigerator, and 8 boxes of clothes from Dubai to Amman..."
                    )}
                  />

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      id="quote-voice-record-btn"
                      className={`btn ${isRecording ? "btn-danger" : "btn-outline"}`}
                      onClick={toggleVoiceRecording}
                    >
                      {isRecording ? <Square size={15} /> : <Mic size={16} />}
                      <span>
                        {isRecording
                          ? t("إيقاف التسجيل الصوتي", "Stop Recording")
                          : t("سجّل رسالة صوتية", "Record Voice Note")}
                      </span>
                    </button>

                    <label className="btn btn-outline" style={{ cursor: "pointer" }}>
                      <Camera size={16} />
                      <span>{t("رفع صور الأغراض", "Upload Photos")}</span>
                      <input
                        id="quote-photo-input"
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        onChange={handlePhotoUpload}
                      />
                    </label>

                    <label className="btn btn-outline" style={{ cursor: "pointer" }}>
                      <Video size={16} />
                      <span>{t("رفع فيديو جولة", "Upload Video")}</span>
                      <input
                        type="file"
                        accept="video/*"
                        hidden
                        onChange={handleVideoUpload}
                      />
                    </label>

                    <label className="btn btn-outline" style={{ cursor: "pointer" }}>
                      <FileText size={16} />
                      <span>{t("فاتورة متجر / قائمة", "Invoice / List")}</span>
                      <input
                        type="file"
                        accept=".pdf,image/*,.doc,.docx,.xlsx"
                        multiple
                        hidden
                        onChange={handleDocUpload}
                      />
                    </label>

                    <button
                      type="button"
                      id="ai-extract-btn"
                      className="btn btn-teal"
                      disabled={analyzing}
                      onClick={runAiExtraction}
                    >
                      <Sparkles size={16} />
                      <span>
                        {analyzing
                          ? t("جاري التحليل...", "Analyzing...")
                          : t("استخراج الأغراض وحساب السعر بالـ AI", "Extract Items & Estimate with AI")}
                      </span>
                    </button>
                  </div>

                  {micError && (
                    <div className="badge badge-warn" style={{ width: "fit-content" }}>
                      {micError}
                    </div>
                  )}

                  {audioUrl && (
                    <div className="card-subtle" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span className="badge badge-teal">{t("رسالة صوتية مرفقة", "Voice Note Attached")}</span>
                        <audio controls src={audioUrl} style={{ height: 34 }} />
                      </div>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAudioUrl(null)}>
                        <X size={15} />
                      </button>
                    </div>
                  )}

                  {photos.length > 0 && (
                    <div>
                      <div style={{ fontSize: "0.82rem", fontWeight: 700, marginBottom: 6 }}>
                        {t(`الصور المرفقة (${photos.length})`, `Attached Photos (${photos.length})`)}
                      </div>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {photos.map((ph) => (
                          <div key={ph.id} style={{ position: "relative", width: 88, height: 88 }}>
                            <img
                              src={ph.dataUrl}
                              alt={ph.name}
                              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10, border: "1px solid var(--border-subtle)" }}
                            />
                            <button
                              type="button"
                              onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== ph.id))}
                              style={{
                                position: "absolute",
                                top: -6,
                                insetInlineEnd: -6,
                                width: 22,
                                height: 22,
                                borderRadius: "50%",
                                border: "none",
                                background: "var(--status-danger)",
                                color: "#fff",
                                cursor: "pointer",
                                display: "grid",
                                placeItems: "center",
                              }}
                              aria-label="Remove photo"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {videoPreview && (
                    <div className="card-subtle" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="badge badge-teal">{t("فيديو مرفق:", "Video Attached:")} {videoPreview.name}</span>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVideoPreview(null)}>
                          <X size={15} />
                        </button>
                      </div>
                      <video controls src={videoPreview.url} style={{ maxHeight: 200, borderRadius: 10, width: "100%" }} />
                    </div>
                  )}

                  {docs.length > 0 && (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {docs.map((doc, idx) => (
                        <span key={`${doc}-${idx}`} className="badge badge-neutral">
                          <FileText size={13} /> {doc}
                        </span>
                      ))}
                    </div>
                  )}

                  {aiStatusMsg && (
                    <div
                      id="ai-extract-status"
                      className="card-subtle"
                      style={{ background: "var(--brand-teal-soft)", color: "var(--brand-teal)", fontWeight: 600, fontSize: "0.88rem" }}
                    >
                      {aiStatusMsg}
                      {aiFollowUps.length > 0 && (
                        <ul style={{ margin: "6px 0 0", paddingInlineStart: 18, fontWeight: 500, color: "var(--ink-primary)" }}>
                          {aiFollowUps.map((q, idx) => (
                            <li key={idx}>{t(q.questionAr, q.questionEn)}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Add ANY Custom Item Yourself */}
              <form className="card" onSubmit={handleAddCustomItem}>
                <div className="card-header">
                  <h2 className="card-title">
                    {t("أضف أي غرض يدوياً إلى شحنتك", "Add Any Item Yourself")}
                  </h2>
                </div>
                <div className="field-grid">
                  <div className="field">
                    <label className="label">{t("اسم الغرض (أي شيء تريد شحنه)", "Item Name (anything you want to ship)")}</label>
                    <input
                      id="custom-item-name"
                      className="input"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder={t("مثال: كراتين كتب، طاولة مكتب، جهاز مشي، سرير طفل...", "e.g. Book cartons, treadmill, baby crib, office desk...")}
                      required
                    />
                  </div>
                  <div className="field">
                    <label className="label">{t("الحجم التقريبي للقطعة الواحدة", "Approximate Size per Piece")}</label>
                    <select className="select" value={customSizeId} onChange={(e) => setCustomSizeId(e.target.value)}>
                      {SIZE_PRESETS.map((sz) => (
                        <option key={sz.id} value={sz.id}>
                          {t(sz.ar, sz.en)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="label">{t("الكمية", "Quantity")}</label>
                    <input
                      id="custom-item-qty"
                      className="input mono"
                      type="number"
                      min={1}
                      max={99}
                      value={customQty}
                      onChange={(e) => setCustomQty(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="label">{t("الغرفة / القسم", "Room / Section")}</label>
                    <select className="select" value={customRoom} onChange={(e) => setCustomRoom(e.target.value)}>
                      {Object.entries(ROOM_PRESETS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {t(v.ar, v.en)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12, fontSize: "0.88rem" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input type="checkbox" checked={customFragile} onChange={(e) => setCustomFragile(e.target.checked)} />
                    <span>{t("قابل للكسر", "Fragile")}</span>
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input type="checkbox" checked={customDismantle} onChange={(e) => setCustomDismantle(e.target.checked)} />
                    <span>{t("يحتاج فك قبل التغليف", "Requires dismantling")}</span>
                  </label>
                </div>

                <button type="submit" id="add-custom-item-btn" className="btn btn-dark" style={{ marginTop: 14 }}>
                  <Plus size={16} />
                  <span>{t("إضافة الغرض إلى التسعير", "Add Item to Estimate")}</span>
                </button>
              </form>

              {/* Optional Room-by-Room Quick Picker */}
              <div className="card">
                <div className="card-header" style={{ flexWrap: "wrap" }}>
                  <div>
                    <h2 className="card-title">{t("أو اختر سريعاً غرفة بغرفة (اختياري)", "Or Tap Common Items Room by Room (Optional)")}</h2>
                    <div style={{ fontSize: "0.83rem", color: "var(--ink-secondary)" }}>
                      {t("يساعدك تتذكر كل القطع في بيتك.", "Helps make sure no furniture is forgotten.")}
                    </div>
                  </div>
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
                      onClick={() => addPresetItem(activeRoom, preset)}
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
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{t(preset.nameAr, preset.nameEn)}</div>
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

                <div style={{ marginTop: 18, display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    id="quote-next-step-1"
                    className="btn btn-primary btn-lg"
                    onClick={() => setStep(2)}
                  >
                    {t("المتابعة إلى المسار والتواصل", "Continue to Route & Contact")}
                  </button>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: 14 }}>
                {t("الخطوة 2 — نوع الشحنة، المسار، وأرقام التواصل", "Step 2 — Category, Route & Contact Details")}
              </h2>

              <div style={{ marginBottom: 16 }}>
                <div className="label" style={{ marginBottom: 8 }}>{t("تصنيف الشحنة", "Shipment Type")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`btn btn-sm ${category === c.id ? "btn-primary" : "btn-outline"}`}
                    >
                      <span>{c.emoji}</span>
                      <span>{t(c.ar, c.en)}</span>
                    </button>
                  ))}
                </div>
              </div>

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
                  <label className="label">{t("عنوان الاستلام بالإمارات", "UAE Pickup Location")}</label>
                  <input
                    className="input"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder={t("دبي مارينا، برج ... / أو التسليم بالمكتب", "Dubai Marina, tower/villa — or office drop-off")}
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
                  <input className="input mono" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} />
                </div>

                <div className="field">
                  <label className="label">{t("اسم المستلم بالأردن (إن كان مختلفاً)", "Recipient Name in Jordan")}</label>
                  <input
                    className="input"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={t("يمكن أن يكون شخصاً آخر", "Can be a different person")}
                  />
                </div>

                <div className="field">
                  <label className="label">{t("جوال المستلم بالأردن", "Recipient Mobile (Jordan)")}</label>
                  <input className="input mono" value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} />
                </div>

                <div className="field">
                  <label className="label">{t("تاريخ الشحن المفضّل", "Preferred Shipping Date")}</label>
                  <input type="date" className="input" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
                </div>

                <div className="field">
                  <label className="label">{t("عنوان التسليم بالأردن (اختياري)", "Jordan Delivery Address (Optional)")}</label>
                  <input
                    className="input"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={t("عبدون، خلدا، دابوق...", "Abdoun, Khalda, Dabouq...")}
                  />
                </div>
              </div>

              <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                  {t("رجوع للأغراض", "Back to Items")}
                </button>
                <button type="button" id="quote-next-step-2" className="btn btn-primary btn-lg" onClick={() => setStep(3)}>
                  {t("مراجعة وإرسال الطلب", "Review & Submit")}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 className="card-title">{t("الخطوة 3 — خيارات التغليف وتأكيد الطلب", "Step 3 — Service Options & Confirm Request")}</h2>

              <div className="card-subtle" style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.92rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input type="checkbox" checked={includePacking} onChange={(e) => setIncludePacking(e.target.checked)} />
                  <span>{t("تضمين التغليف الاحترافي الكامل بمواد حماية متعددة الطبقات", "Include full protective professional packing")}</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input type="checkbox" checked={hasElevator} onChange={(e) => setHasElevator(e.target.checked)} />
                  <span>{t("يتوفر مصعد خدمة في موقع الاستلام", "Service elevator available at pickup")}</span>
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input type="checkbox" checked={videoSurveyBooked} onChange={(e) => setVideoSurveyBooked(e.target.checked)} />
                  <span>{t("أرغب بمكالمة فيديو سريعة للمعاينة عن بُعد قبل تحديد السعر النهائي", "Request a quick remote video inspection before final pricing")}</span>
                </label>
              </div>

              <div className="card-subtle" style={{ fontSize: "0.9rem" }}>
                <div><strong>{t("المسار:", "Route:")}</strong> {originEmirate} → {destinationCity} ({preferredDate})</div>
                <div><strong>{t("الأغراض المضافة:", "Items added:")}</strong> {estimate.totalCount} ({estimate.totalVolumeM3} m³)</div>
                <div>
                  <strong>{t("المرفقات:", "Attachments:")}</strong>{" "}
                  {photos.length} {t("صور", "photos")} • {audioUrl ? t("تسجيل صوتي ✓", "Voice note ✓") : t("بدون صوت", "No voice")} • {videoPreview ? t("فيديو ✓", "Video ✓") : t("بدون فيديو", "No video")}
                </div>
              </div>

              {submitError && (
                <div className="card-subtle" style={{ background: "var(--status-danger-bg)", color: "var(--status-danger)", fontWeight: 600 }}>
                  {submitError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                  {t("السابق", "Back")}
                </button>
                <button
                  type="button"
                  id="submit-quote-btn"
                  className="btn btn-primary btn-lg"
                  disabled={submitting}
                  onClick={submitQuote}
                >
                  <Check size={18} />
                  <span>
                    {submitting
                      ? t("جاري إصدار عرض السعر...", "Submitting Request...")
                      : items.length > 0
                      ? t("إصدار عرض السعر الرقمي ورابط واتساب", "Generate Digital Quote & WhatsApp Link")
                      : t("إرسال الصور/الصوت للحصول على تسعير", "Send Photos/Voice for Quotation")}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right / Bottom Live Price Estimate Card — ALWAYS interactive, starts at AED 0! */}
        <aside className="card split-sticky" id="live-price-estimate-card">
          <div className="card-header">
            <h3 className="card-title">{t("ملخص القائمة والتسعير الذكي", "Your Shipment Estimate")}</h3>
            <span className="badge badge-copper mono" id="estimate-volume-badge">{estimate.totalVolumeM3} m³</span>
          </div>

          {/* Inline Quick-Add right inside the Price Estimate card! */}
          <form onSubmit={handleQuickAddFromSidebar} style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                id="sidebar-quick-item-input"
                className="input"
                style={{ flex: 1, padding: "8px 10px", fontSize: "0.86rem" }}
                value={quickItemName}
                onChange={(e) => setQuickItemName(e.target.value)}
                placeholder={t("أضف غرضاً سريعاً هنا (مثال: كنبة، كرتون...)", "Quick add item here (e.g. Sofa, Box...)")}
              />
              <button type="submit" id="sidebar-quick-add-btn" className="btn btn-dark btn-sm" aria-label="Add item">
                <Plus size={15} />
              </button>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <select
                className="select"
                style={{ flex: 1, padding: "6px 8px", fontSize: "0.8rem" }}
                value={quickItemSize}
                onChange={(e) => setQuickItemSize(e.target.value)}
              >
                <option value="0.15">{t("صغير (0.15 م³)", "Small (0.15 m³)")}</option>
                <option value="0.45">{t("متوسط (0.45 م³)", "Medium (0.45 m³)")}</option>
                <option value="1.2">{t("كبير (1.2 م³)", "Large (1.2 m³)")}</option>
                <option value="2.1">{t("كبير جداً (2.1 م³)", "XL (2.1 m³)")}</option>
              </select>
              <input
                className="input mono"
                type="number"
                min={1}
                max={99}
                style={{ width: 64, padding: "6px 8px", fontSize: "0.82rem" }}
                value={quickItemQty}
                onChange={(e) => setQuickItemQty(e.target.value)}
                aria-label="Quantity"
              />
            </div>
          </form>

          {/* Items list or honest empty state */}
          {items.length === 0 ? (
            <div
              className="card-subtle"
              style={{ textAlign: "center", padding: "18px 12px", marginBottom: 14, fontSize: "0.85rem", color: "var(--ink-secondary)" }}
            >
              {t(
                "قائمتك فارغة حالياً (AED 0). أضف أغراضك هنا أو اشرحها بالصوت والصور لحساب التكلفة فوراً.",
                "Your list is empty (AED 0). Add your items above or describe them by voice/photos to calculate shipping."
              )}
            </div>
          ) : (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  {estimate.totalCount} {t("قطعة", "items")}
                </span>
                <button
                  type="button"
                  id="clear-all-items-btn"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: "0.76rem", color: "var(--status-danger)", padding: "2px 6px" }}
                  onClick={() => setItems([])}
                >
                  {t("مسح الكل", "Clear all")}
                </button>
              </div>
              <div style={{ maxHeight: 240, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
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
                      fontSize: "0.85rem",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{t(item.nameAr, item.nameEn)}</div>
                      <div className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                        {(item.volumeM3 * item.quantity).toFixed(2)} m³
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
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
            </div>
          )}

          {/* Transparent Pricing Lines — Strictly 0 when empty! */}
          <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8, fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("النقل البري (الإمارات ← الأردن)", "Cross-Border Transport")}</span>
              <span className="mono">AED {estimate.transportationAed.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("التغليف الاحترافي", "Packing")}</span>
              <span className="mono">AED {estimate.packingAed.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <span style={{ color: "var(--ink-secondary)" }}>{t("فك الأثاث", "Dismantling")}</span>
              <span className="mono">AED {estimate.dismantlingAed.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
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
                <div
                  id="estimate-total-aed"
                  className="mono"
                  style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--brand-copper)" }}
                >
                  AED {estimate.totalAed.toLocaleString()}
                </div>
                <div className="mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  ≈ JOD {estimate.totalJod.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {step !== 3 && hasAnythingToSubmit && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 14, width: "100%" }}
              onClick={() => setStep(step === 1 ? 2 : 3)}
            >
              {step === 1 ? t("التالي: أدخل المسار والهاتف", "Next: Enter Route & Phone") : t("التالي: تأكيد وإرسال", "Next: Confirm & Send")}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
