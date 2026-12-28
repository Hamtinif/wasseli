"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Home,
  Loader2,
  Mic,
  Plus,
  Ruler,
  Sparkles,
  Square,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { InspectionBooking, InventoryItem, ShipmentCategory } from "@/lib/types";

type FlowStage =
  | "choose"
  | "ai_capture"
  | "ai_processing"
  | "ai_confirm"
  | "ai_route"
  | "inspector_book"
  | "inspector_done";

type ReferenceKey = "a4_paper" | "water_bottle" | "bank_card" | "pen" | "none";

const REFERENCE_OPTIONS: { key: ReferenceKey; emoji: string; ar: string; en: string; dimsAr: string; dimsEn: string }[] = [
  { key: "a4_paper", emoji: "📄", ar: "ورقة A4", en: "A4 Paper", dimsAr: "29.7 × 21 سم", dimsEn: "29.7 × 21 cm" },
  { key: "water_bottle", emoji: "🧴", ar: "قنينة ماء 500 مل", en: "500ml Water Bottle", dimsAr: "ارتفاع 21 سم", dimsEn: "21 cm tall" },
  { key: "bank_card", emoji: "💳", ar: "كرت / بطاقة قياسية", en: "Standard Card", dimsAr: "8.5 × 5.4 سم", dimsEn: "8.5 × 5.4 cm" },
  { key: "pen", emoji: "🖊️", ar: "قلم قياسي", en: "Standard Pen", dimsAr: "طول 14 سم", dimsEn: "14 cm long" },
  { key: "none", emoji: "✨", ar: "بدون مرجع", en: "No Reference", dimsAr: "تقدير قياسي", dimsEn: "Standard scale" },
];

const QUICK_ROOM_CHIPS = [
  { nameAr: "كنبة ثلاثية", nameEn: "Three-seater sofa", room: "Living room", lengthCm: 220, widthCm: 95, heightCm: 90, volumeM3: 1.88 },
  { nameAr: "طاولة سفرة", nameEn: "Dining table", room: "Dining room", lengthCm: 180, widthCm: 95, heightCm: 76, volumeM3: 0.85, dismantleRequired: true },
  { nameAr: "كرسي سفرة", nameEn: "Dining chair", room: "Dining room", lengthCm: 48, widthCm: 50, heightCm: 88, volumeM3: 0.21 },
  { nameAr: "سرير كينج مع فرشة", nameEn: "King bed & mattress", room: "Master bedroom", lengthCm: 200, widthCm: 180, heightCm: 45, volumeM3: 1.62, dismantleRequired: true },
  { nameAr: "خزانة 3 أبواب", nameEn: "3-door wardrobe", room: "Master bedroom", lengthCm: 180, widthCm: 60, heightCm: 210, volumeM3: 2.27, dismantleRequired: true },
  { nameAr: "تلفزيون 65 بوصة", nameEn: "Television 65\"", room: "Living room", lengthCm: 145, widthCm: 15, heightCm: 88, volumeM3: 0.22, fragile: true },
  { nameAr: "ثلاجة", nameEn: "Refrigerator", room: "Kitchen", lengthCm: 75, widthCm: 75, heightCm: 180, volumeM3: 1.01, fragile: true },
  { nameAr: "غسالة ملابس", nameEn: "Washing machine", room: "Kitchen", lengthCm: 65, widthCm: 65, heightCm: 90, volumeM3: 0.38 },
  { nameAr: "كرتون شحن قياسي", nameEn: "Shipping carton", room: "Miscellaneous", lengthCm: 60, widthCm: 50, heightCm: 50, volumeM3: 0.15 },
  { nameAr: "حقيبة سفر كبيرة", nameEn: "Large suitcase", room: "Miscellaneous", lengthCm: 75, widthCm: 48, heightCm: 32, volumeM3: 0.12 },
];

interface UploadedImage {
  id: string;
  name: string;
  dataUrl: string;
  mimeType: string;
  fromVideo?: boolean;
}

interface ConfirmableItem extends InventoryItem {
  selected: boolean;
}

interface AvailabilityDay {
  date: string;
  slots: { time: string; available: boolean }[];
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

// Client-side image compression so iPhone 8MB photos become crisp ~90KB JPEGs before AI upload
async function compressImageFile(file: File): Promise<UploadedImage> {
  const rawUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = rawUrl;
    });
    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL("image/jpeg", 0.78);
      return {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        dataUrl: compressed,
        mimeType: "image/jpeg",
      };
    }
  } catch {
    // fallback to original dataUrl
  }

  return {
    id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: file.name,
    dataUrl: rawUrl,
    mimeType: file.type || "image/jpeg",
  };
}

// Extract keyframe JPEG from uploaded video walkthrough so Vision AI can inspect the video!
async function extractVideoFrame(videoUrl: string, fileName: string): Promise<UploadedImage | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(1, (video.duration || 1) / 3);
      } catch {
        resolve(null);
      }
    };
    video.onseeked = () => {
      try {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(video.videoWidth || 640, video.videoHeight || 480));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((video.videoWidth || 640) * scale));
        canvas.height = Math.max(1, Math.round((video.videoHeight || 480) * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve({
          id: `vid-frame-${Date.now()}`,
          name: `${fileName} (frame)`,
          dataUrl: canvas.toDataURL("image/jpeg", 0.75),
          mimeType: "image/jpeg",
          fromVideo: true,
        });
      } catch {
        resolve(null);
      }
    };
    video.onerror = () => resolve(null);
  });
}

function downloadIcsFile(booking: InspectionBooking) {
  const dtStart = booking.date.replace(/-/g, "") + "T100000Z";
  const dtEnd = booking.date.replace(/-/g, "") + "T103000Z";
  const title =
    booking.mode === "video_call"
      ? "Wasseli by Arabella — Video Inspection"
      : "Wasseli by Arabella — Home Inspection";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wasseli by Arabella//EN",
    "BEGIN:VEVENT",
    `UID:${booking.id}@wasseli.arabella`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${title} (${booking.id})`,
    `DESCRIPTION:Time: ${booking.timeSlot} | Customer: ${booking.customerName} | ${booking.notes || ""}`,
    `LOCATION:${booking.emirate} ${booking.area}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wasseli-inspection-${booking.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function QuoteJourneyPage() {
  const { lang, t } = useLang();
  const router = useRouter();
  const NextArrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const BackArrow = lang === "ar" ? ArrowRight : ArrowLeft;

  const [stage, setStage] = useState<FlowStage>("choose");

  // AI Capture states
  const [referenceObject, setReferenceObject] = useState<ReferenceKey>("a4_paper");
  const [photos, setPhotos] = useState<UploadedImage[]>([]);
  const [videoFile, setVideoFile] = useState<{ name: string; url: string } | null>(null);
  const [textInput, setTextInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<{ mimeType: string; data: string } | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [processingStep, setProcessingStep] = useState(0);

  // AI Results & Confirmable Items (ZERO preselected items!)
  const [aiSource, setAiSource] = useState<string>("");
  const [aiTranscript, setAiTranscript] = useState<string>("");
  const [calibrationNote, setCalibrationNote] = useState<{ ar: string; en: string } | null>(null);
  const [aiQuestions, setAiQuestions] = useState<{ questionAr: string; questionEn: string }[]>([]);
  const [items, setItems] = useState<ConfirmableItem[]>([]);
  const [showAddManual, setShowAddManual] = useState(false);

  // Manual item adder inside Confirm screen
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("1");
  const [newL, setNewL] = useState("100");
  const [newW, setNewW] = useState("60");
  const [newH, setNewH] = useState("70");
  const [newDismantle, setNewDismantle] = useState(false);
  const [newFragile, setNewFragile] = useState(false);

  // Route & Quote submission states
  const [category] = useState<ShipmentCategory>("individual_furniture");
  const [originEmirate, setOriginEmirate] = useState("Dubai");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destinationCity, setDestinationCity] = useState("Amman");
  const [preferredDate, setPreferredDate] = useState("2027-01-03");
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("+97150");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("+96279");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [includePacking, setIncludePacking] = useState(true);
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Option 2: Inspector / Video Call Scheduler states
  const [inspectMode, setInspectMode] = useState<"video_call" | "home_visit">("video_call");
  const [availability, setAvailability] = useState<AvailabilityDay[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [inspectEmirate, setInspectEmirate] = useState("Dubai");
  const [inspectArea, setInspectArea] = useState("");
  const [inspectName, setInspectName] = useState("");
  const [inspectPhone, setInspectPhone] = useState("+97150");
  const [inspectNotes, setInspectNotes] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<InspectionBooking | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (stage === "inspector_book" && availability.length === 0) {
      fetch("/api/inspections")
        .then((r) => r.json())
        .then((d) => {
          const days: AvailabilityDay[] = d.availability || [];
          setAvailability(days);
          if (days.length > 0) {
            setSelectedDate(days[0].date);
            const firstFree = days[0].slots.find((s) => s.available);
            if (firstFree) setSelectedSlot(firstFree.time);
          }
        })
        .catch(() => {});
    }
  }, [stage, availability.length]);

  const activeItems = useMemo(() => items.filter((i) => i.selected), [items]);

  // Strictly AED 0 when 0 confirmed items!
  const estimate = useMemo(() => {
    const totalVolumeM3 = Number(
      activeItems.reduce((sum, i) => sum + i.volumeM3 * i.quantity, 0).toFixed(2)
    );
    const totalCount = activeItems.reduce((sum, i) => sum + i.quantity, 0);

    if (activeItems.length === 0 || totalVolumeM3 <= 0) {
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

    const needsDismantle = activeItems.some((i) => i.dismantleRequired);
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
  }, [activeItems, includePacking, destinationCity]);

  const handlePhotosPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setCaptureError(null);
    const compressed: UploadedImage[] = [];
    for (const f of files.slice(0, 6)) {
      compressed.push(await compressImageFile(f));
    }
    setPhotos((prev) => [...prev, ...compressed].slice(0, 6));
    e.target.value = "";
  };

  const handleVideoPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCaptureError(null);
    const url = URL.createObjectURL(file);
    setVideoFile({ name: file.name, url });
    const frame = await extractVideoFrame(url, file.name);
    if (frame) {
      setPhotos((prev) => [...prev, frame].slice(0, 6));
    }
    e.target.value = "";
  };

  const toggleVoiceRecording = async () => {
    setCaptureError(null);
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
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const finalMime = recorder.mimeType || "audio/webm";
          const blob = new Blob(audioChunksRef.current, { type: finalMime });
          setAudioPreviewUrl(URL.createObjectURL(blob));
          const reader = new FileReader();
          reader.onload = () => {
            const str = String(reader.result || "");
            const base64 = str.includes(",") ? str.split(",")[1] : str;
            setAudioBase64({ mimeType: finalMime, data: base64 });
          };
          reader.readAsDataURL(blob);
          stream.getTracks().forEach((tr) => tr.stop());
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      }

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
          setTextInput(spoken);
        };
        rec.onerror = () => {};
        recognitionRef.current = rec;
        rec.start();
      }

      setIsRecording(true);
    } catch {
      setCaptureError(
        t(
          "تعذر فتح الميكروفون — يمكنك كتابة وصف أغراضك أو رفع صور مباشرة.",
          "Could not access microphone — you can type your description or upload photos."
        )
      );
    }
  };

  const startAiProcessing = async () => {
    if (photos.length === 0 && !audioBase64 && !textInput.trim()) {
      setCaptureError(
        t(
          "أضف صورة، فيديو، تسجيل صوتي، أو وصف مكتوب أولاً ليقوم الـ AI بتحليله.",
          "Add at least one photo, video, voice note, or description so AI can analyze it."
        )
      );
      return;
    }

    setCaptureError(null);
    setStage("ai_processing");
    setProcessingStep(1);

    const t1 = setTimeout(() => setProcessingStep(2), 900);
    const t2 = setTimeout(() => setProcessingStep(3), 1800);

    try {
      const encodedImages = photos.slice(0, 6).map((ph) => ({
        name: ph.name,
        mimeType: ph.mimeType,
        data: ph.dataUrl.includes(",") ? ph.dataUrl.split(",")[1] : ph.dataUrl,
      }));

      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textInput.trim(),
          referenceObject,
          images: encodedImages,
          audio: audioBase64,
        }),
      });

      const data = await res.json();
      clearTimeout(t1);
      clearTimeout(t2);

      if (!res.ok) {
        setCaptureError(t("حدث خطأ أثناء التحليل، حاول مرة أخرى.", "Analysis failed, please try again."));
        setStage("ai_capture");
        return;
      }

      const detected: ConfirmableItem[] = (data.items || []).map((it: InventoryItem) => ({
        ...it,
        selected: true,
      }));

      setAiSource(data.source || "");
      setAiTranscript(data.transcript || "");
      setCalibrationNote({
        ar: data.calibrationNoteAr || "",
        en: data.calibrationNoteEn || "",
      });
      setAiQuestions(data.questions || []);
      setItems(detected);
      setStage("ai_confirm");
    } catch {
      clearTimeout(t1);
      clearTimeout(t2);
      setCaptureError(t("تعذر الاتصال بالخادم، حاول مرة أخرى.", "Connection error, please try again."));
      setStage("ai_capture");
    }
  };

  const updateItemField = (id: string, patch: Partial<ConfirmableItem>) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const next = { ...it, ...patch };
        if (patch.lengthCm !== undefined || patch.widthCm !== undefined || patch.heightCm !== undefined) {
          const L = Math.max(5, Number(next.lengthCm || 60));
          const W = Math.max(5, Number(next.widthCm || 50));
          const H = Math.max(5, Number(next.heightCm || 50));
          next.volumeM3 = Number(Math.max(0.05, (L * W * H) / 1_000_000).toFixed(2));
        }
        return next;
      })
    );
  };

  const addManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const L = Math.max(10, Number(newL) || 80);
    const W = Math.max(10, Number(newW) || 60);
    const H = Math.max(10, Number(newH) || 60);
    const vol = Number(Math.max(0.05, (L * W * H) / 1_000_000).toFixed(2));
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        room: "Miscellaneous",
        nameAr: newName.trim(),
        nameEn: newName.trim(),
        quantity: Math.max(1, Number(newQty) || 1),
        lengthCm: L,
        widthCm: W,
        heightCm: H,
        volumeM3: vol,
        dismantleRequired: newDismantle,
        fragile: newFragile,
        selected: true,
      },
    ]);
    setNewName("");
    setNewQty("1");
    setNewDismantle(false);
    setNewFragile(false);
    setShowAddManual(false);
  };

  const submitFinalQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingQuote(true);
    try {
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
          recipientName: recipientName || senderName || t("المستلم بالأردن", "Jordan Recipient"),
          recipientPhone,
          deliveryAddress,
          submissionMethods: [
            photos.length ? `photos(${photos.length})` : "",
            audioBase64 ? "voice_note" : "",
            videoFile ? "video_walkthrough" : "",
            referenceObject !== "none" ? `scale_ref:${referenceObject}` : "",
          ].filter(Boolean),
          items: activeItems.map(({ selected: _s, ...rest }) => rest),
          includePacking,
          notes: [aiTranscript || textInput, calibrationNote?.ar || ""].filter(Boolean).join(" | "),
        }),
      });
      const data = await res.json();
      if (data.id) {
        router.push(`/quote/${data.id}`);
      }
    } finally {
      setSubmittingQuote(false);
    }
  };

  const submitInspectionBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) {
      setBookingError(t("اختر اليوم والوقت أولاً.", "Please pick a date and time slot first."));
      return;
    }
    setBookingError(null);
    setBookingLoading(true);
    try {
      const res = await fetch("/api/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: inspectMode,
          date: selectedDate,
          timeSlot: selectedSlot,
          emirate: inspectEmirate,
          area: inspectArea,
          customerName: inspectName || t("عميل وصلّي", "Wasseli Customer"),
          customerPhone: inspectPhone,
          notes: inspectNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || t("هذا الموعد محجوز، اختر وقتاً آخر.", "Slot unavailable, pick another time."));
        return;
      }
      setConfirmedBooking(data);
      setStage("inspector_done");
    } finally {
      setBookingLoading(false);
    }
  };

  const selectedDayObj = availability.find((d) => d.date === selectedDate);

  return (
    <div className="container page-section" style={{ maxWidth: 820 }}>
      {/* STAGE 0: CLEAN 2-OPTION ENTRY CHOICE */}
      {stage === "choose" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ textAlign: "center", paddingBlock: "10px 4px" }}>
            <h1 className="page-title" style={{ marginBottom: 8 }}>
              {t("كيف تحب نقدّر حجم شحنتك؟", "How would you like us to assess your shipment?")}
            </h1>
            <p className="page-subtitle" style={{ marginInline: "auto" }}>
              {t(
                "اختر الطريقة الأريح لك — سواء بالتصوير والصوت مع الذكاء الاصطناعي، أو بحجز موعد معاينة مع فريق أربيلا.",
                "Choose the easiest path — snap photos/voice with AI dimension detection, or schedule a specialist inspection."
              )}
            </p>
          </div>

          <div className="grid-2" style={{ gap: 18 }}>
            {/* Option 1: AI Helper */}
            <button
              type="button"
              id="choose-ai-path"
              onClick={() => setStage("ai_capture")}
              className="card"
              style={{
                textAlign: "start",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 18,
                padding: 26,
                borderWidth: 2,
                borderColor: "var(--brand-copper)",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="action-tile-icon" style={{ background: "var(--brand-copper)", color: "#fff" }}>
                    <Sparkles size={22} />
                  </span>
                  <span className="badge badge-copper">{t("الأسرع • فوري", "Fastest • Instant")}</span>
                </div>
                <h2 style={{ margin: 0, fontSize: "1.22rem" }}>
                  {t("ساعدني بمعرفة أغراضي بالـ AI", "Help me inventory my items with AI")}
                </h2>
                <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ink-secondary)", lineHeight: 1.6 }}>
                  {t(
                    "صوّر أغراضك، سجّل فيديو، أو احكيلنا بصوتك — وبمساعدة مرجع قياس بسيط (مثل ورقة A4 أو قنينة ماء) بيستخرج الـ AI القطع والأبعاد التقريبية لتأكدها.",
                    "Upload photos, a video walkthrough, or a voice note — using an optional scale reference (like an A4 sheet or water bottle), AI detects every item & its approximate dimensions for you to confirm."
                  )}
                </p>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700, color: "var(--brand-copper)" }}>
                <span>{t("ابدأ الآن بالصور أو الصوت", "Start with Photos, Video or Voice")}</span>
                <NextArrow size={16} />
              </div>
            </button>

            {/* Option 2: Inspector / Video Call Scheduler */}
            <button
              type="button"
              id="choose-inspector-path"
              onClick={() => setStage("inspector_book")}
              className="card"
              style={{
                textAlign: "start",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 18,
                padding: 26,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="action-tile-icon" style={{ background: "var(--brand-teal-soft)", color: "var(--brand-teal)" }}>
                    <Calendar size={22} />
                  </span>
                  <span className="badge badge-teal">{t("فيديو أو زيارة منزلية", "Video or Home Visit")}</span>
                </div>
                <h2 style={{ margin: 0, fontSize: "1.22rem" }}>
                  {t("احجز موعد معاينة مع خبير أربيلا", "Book an Inspector or Video Survey")}
                </h2>
                <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--ink-secondary)", lineHeight: 1.6 }}>
                  {t(
                    "تفضّل حدا يعاين البيت؟ احجز مكالمة فيديو سريعة (15 دقيقة) أو زيارة معاين لمنزلك مباشرة من جدول المواعيد المتاح.",
                    "Prefer a human specialist? Pick a live time slot for a 15-minute video walkthrough or an on-site home visit in the UAE."
                  )}
                </p>
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700, color: "var(--brand-teal)" }}>
                <span>{t("اختر موعداً من الجدول", "Pick an Available Time Slot")}</span>
                <NextArrow size={16} />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* STAGE A1: CLEAN AI CAPTURE + SCALE REFERENCE CALIBRATION */}
      {stage === "ai_capture" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStage("choose")}>
              <BackArrow size={15} /> {t("تغيير الطريقة", "Change Option")}
            </button>
            <span className="badge badge-neutral">{t("الخطوة 1 من 3", "Step 1 of 3")}</span>
          </div>

          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <h1 className="page-title" style={{ fontSize: "1.55rem" }}>
                {t("أرِنا أغراضك — صور، فيديو، أو صوت", "Show Us Your Items — Photos, Video, or Voice")}
              </h1>
              <p className="page-subtitle">
                {t(
                  "ارفع صورك أو سجّل صوتك، وسيقوم الذكاء الاصطناعي بالتعرف على كل قطعة وحساب أبعادها التقريبية لتراجعها وتأكدها.",
                  "Add photos, a short video, or a voice note — AI will list every item with estimated dimensions for you to confirm."
                )}
              </p>
            </div>

            {/* Genius Reference Scale Calibration Card */}
            <div className="card-subtle" style={{ borderInlineStart: "4px solid var(--brand-teal)", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, color: "var(--brand-teal)" }}>
                <Ruler size={18} />
                <span>
                  {t(
                    "لأبعاد أدق بالنسب والتناسب (اختياري): ضع شيئاً قياسياً بجانب الأثاث قبل التصوير",
                    "Pro Tip for Accurate Dimensions (Optional): Place a known object beside items before snapping"
                  )}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {REFERENCE_OPTIONS.map((opt) => {
                  const active = referenceObject === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      id={`ref-opt-${opt.key}`}
                      onClick={() => setReferenceObject(opt.key)}
                      className={`btn btn-sm ${active ? "btn-teal" : "btn-outline"}`}
                      style={{ padding: "8px 12px" }}
                    >
                      <span>{opt.emoji}</span>
                      <span>{t(opt.ar, opt.en)}</span>
                      <span style={{ opacity: 0.8, fontSize: "0.75rem" }}>({t(opt.dimsAr, opt.dimsEn)})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean 3 Media Capture Tiles */}
            <div className="grid-3" style={{ gap: 12 }}>
              <label
                className="card-subtle"
                style={{
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 8,
                  padding: 18,
                  border: photos.length ? "2px solid var(--brand-teal)" : "1px dashed var(--border-strong)",
                }}
              >
                <Camera size={24} color="var(--brand-copper)" />
                <strong>{t("أضف صوراً", "Upload Photos")}</strong>
                <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  {photos.length > 0
                    ? t(`${photos.length} صور مرفقة ✓`, `${photos.length} photo(s) ready ✓`)
                    : t("كاميرا أو معرض الصور", "Camera or gallery")}
                </span>
                <input id="ai-photo-upload" type="file" accept="image/*" multiple hidden onChange={handlePhotosPicked} />
              </label>

              <label
                className="card-subtle"
                style={{
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 8,
                  padding: 18,
                  border: videoFile ? "2px solid var(--brand-teal)" : "1px dashed var(--border-strong)",
                }}
              >
                <Video size={24} color="var(--brand-teal)" />
                <strong>{t("صوّر فيديو جولة", "Upload Video")}</strong>
                <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  {videoFile ? t("تم إرفاق الفيديو ✓", "Video attached ✓") : t("جولة سريعة بالغرف", "Quick room walkthrough")}
                </span>
                <input type="file" accept="video/*" hidden onChange={handleVideoPicked} />
              </label>

              <button
                type="button"
                id="ai-voice-btn"
                onClick={toggleVoiceRecording}
                className="card-subtle"
                style={{
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 8,
                  padding: 18,
                  border: isRecording
                    ? "2px solid var(--status-danger)"
                    : audioBase64
                    ? "2px solid var(--brand-teal)"
                    : "1px dashed var(--border-strong)",
                }}
              >
                {isRecording ? <Square size={24} color="var(--status-danger)" /> : <Mic size={24} color="var(--ink-primary)" />}
                <strong>
                  {isRecording ? t("إيقاف التسجيل", "Stop Recording") : t("رسالة صوتية", "Voice Note")}
                </strong>
                <span style={{ fontSize: "0.78rem", color: isRecording ? "var(--status-danger)" : "var(--ink-muted)" }}>
                  {isRecording
                    ? t("جاري التسجيل الآن...", "Recording live...")
                    : audioBase64
                    ? t("تم حفظ الصوت ✓", "Voice recorded ✓")
                    : t("احكيلنا بالعربي أو EN", "Speak in Arabic or EN")}
                </span>
              </button>
            </div>

            {/* Live Previews of Attached Photos / Audio / Video */}
            {photos.length > 0 && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {photos.map((ph) => (
                  <div key={ph.id} style={{ position: "relative", width: 86, height: 86 }}>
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
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {audioPreviewUrl && (
              <div className="card-subtle" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <audio controls src={audioPreviewUrl} style={{ height: 34, flex: 1 }} />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setAudioPreviewUrl(null);
                    setAudioBase64(null);
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            )}

            {/* Text Explanation */}
            <div className="field">
              <label className="label">
                {t("أو اوصف أغراضك بكلامك هنا (اختياري مع الصور)", "Or describe your items in text (optional with photos)")}
              </label>
              <textarea
                id="ai-capture-text"
                className="textarea"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={t(
                  "مثال: عندي غرفة نوم رئيسية وكنبة ثلاثية وطاولة سفرة و6 كراسي و8 كراتين ملابس...",
                  "e.g. Master bedroom set, 3-seater sofa, dining table with 6 chairs, and 8 cartons..."
                )}
              />
            </div>

            {captureError && (
              <div className="card-subtle" style={{ background: "var(--status-danger-bg)", color: "var(--status-danger)", fontWeight: 600 }}>
                {captureError}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                id="start-ai-analysis-btn"
                className="btn btn-primary btn-lg"
                style={{ width: "100%" }}
                onClick={startAiProcessing}
              >
                <Sparkles size={18} />
                <span>{t("تحليل أغراضي وحساب الأبعاد بالذكاء الاصطناعي", "Analyze My Items & Estimate Dimensions with AI")}</span>
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setStage("ai_confirm");
                  setShowAddManual(true);
                }}
              >
                {t("أو تخطّي الـ AI وإضافة الأغراض يدوياً", "Or skip AI and add items manually")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE A2: CLEAN ANIMATED AI PROCESSING SCREEN */}
      {stage === "ai_processing" && (
        <div className="card" style={{ padding: "48px 24px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "var(--brand-copper-soft)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Loader2 size={32} color="var(--brand-copper)" style={{ animation: "spin 1s linear infinite" }} />
          </div>
          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

          <div>
            <h2 style={{ margin: "0 0 6px" }}>
              {t("الذكاء الاصطناعي يحلّل شحنتك الآن...", "AI is analyzing your shipment...")}
            </h2>
            <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: "0.92rem" }}>
              {t("ثوانٍ معدودة لنجهز لك قائمة القطع والأبعاد التقريبية لتأكدها.", "Preparing your detected items and approximate dimensions for confirmation.")}
            </p>
          </div>

          <div style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 10, textAlign: "start" }}>
            {[
              { n: 1, ar: "قراءة الصور، إطارات الفيديو، والتسجيل الصوتي", en: "Reading photos, video frames & voice recording" },
              {
                n: 2,
                ar: `معايرة النسب والتناسب (${REFERENCE_OPTIONS.find((r) => r.key === referenceObject)?.ar})`,
                en: `Calibrating scale proportions (${REFERENCE_OPTIONS.find((r) => r.key === referenceObject)?.en})`,
              },
              { n: 3, ar: "تقدير الأبعاد (سم) والحجم (م³) لكل قطعة", en: "Estimating L×W×H dimensions (cm) & volume (m³)" },
            ].map((st) => {
              const done = processingStep > st.n;
              const active = processingStep === st.n;
              return (
                <div
                  key={st.n}
                  className="card-subtle"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    borderColor: active ? "var(--brand-copper)" : done ? "var(--status-success)" : "var(--border-subtle)",
                    opacity: processingStep >= st.n ? 1 : 0.45,
                  }}
                >
                  {done ? (
                    <CheckCircle2 size={18} color="var(--status-success)" />
                  ) : (
                    <Sparkles size={17} color={active ? "var(--brand-copper)" : "var(--ink-muted)"} />
                  )}
                  <span style={{ fontWeight: active || done ? 700 : 500, fontSize: "0.9rem" }}>
                    {t(st.ar, st.en)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STAGE A3: CLEAN AI CONFIRMATION SCREEN ("انتبهنا عندك 1، 2، 3، 4 — أكّد وعدّل") */}
      {stage === "ai_confirm" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStage("ai_capture")}>
              <BackArrow size={15} /> {t("رجوع للصور والصوت", "Back to Photos & Voice")}
            </button>
            <span className="badge badge-neutral">{t("الخطوة 2 من 3 — التأكيد", "Step 2 of 3 — Confirm")}</span>
          </div>

          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
              <div>
                <h1 className="page-title" style={{ fontSize: "1.45rem" }}>
                  {items.length > 0
                    ? t(`انتبهنا عندك ${items.length} أغراض — أكّدها أو عدّل أبعادها`, `We detected ${items.length} item(s) — confirm or edit`)
                    : t("أضف الأغراض التي تريد شحنها", "Add the items you want to ship")}
                </h1>
                <p className="page-subtitle" style={{ fontSize: "0.88rem" }}>
                  {t(
                    "ضع صح على القطع التي ستشحنها، وعدّل الكمية أو الأبعاد (سم) بحرية. أي قطعة تلغيها تُحذف فوراً من التكلفة.",
                    "Check the items you're shipping and adjust quantity or dimensions (cm). Unchecking immediately updates the total."
                  )}
                </p>
              </div>
              {aiSource && (
                <span className="badge badge-teal">
                  {aiSource === "vercel_ai_gateway" || aiSource === "gemini"
                    ? t("تحليل AI Vision مباشر ✓", "Live Vision AI ✓")
                    : t("تحليل ذكي ✓", "Smart Analysis ✓")}
                </span>
              )}
            </div>

            {calibrationNote && (calibrationNote.ar || calibrationNote.en) && (
              <div className="card-subtle" style={{ background: "var(--brand-teal-soft)", color: "var(--brand-teal)", fontSize: "0.86rem", fontWeight: 600 }}>
                <Ruler size={15} style={{ display: "inline", verticalAlign: "middle", marginInlineEnd: 6 }} />
                {t(calibrationNote.ar, calibrationNote.en)}
              </div>
            )}

            {aiTranscript && (
              <div className="card-subtle" style={{ fontSize: "0.86rem" }}>
                <strong>{t("تفريغ رسالتك الصوتية:", "Voice transcript:")}</strong> {aiTranscript}
              </div>
            )}

            {/* Numbered Confirmable Items List */}
            {items.length === 0 ? (
              <div className="card-subtle" style={{ textAlign: "center", padding: 24, color: "var(--ink-secondary)" }}>
                {t("لا توجد أغراض مضافة بعد (التكلفة AED 0). أضف غرضاً أدناه.", "No items added yet (AED 0). Add an item below.")}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="card-subtle"
                    style={{
                      border: item.selected ? "1.5px solid var(--brand-teal)" : "1px solid var(--border-subtle)",
                      opacity: item.selected ? 1 : 0.55,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: 10, flex: "1 1 200px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) => updateItemField(item.id, { selected: e.target.checked })}
                          style={{ width: 18, height: 18 }}
                        />
                        <span className="badge badge-neutral mono">{idx + 1}</span>
                        <input
                          className="input"
                          style={{ padding: "6px 10px", fontWeight: 700, fontSize: "0.94rem" }}
                          value={lang === "ar" ? item.nameAr : item.nameEn}
                          onChange={(e) =>
                            updateItemField(item.id, { nameAr: e.target.value, nameEn: e.target.value })
                          }
                        />
                      </label>

                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: "3px 9px" }}
                          onClick={() => updateItemField(item.id, { quantity: Math.max(1, item.quantity - 1) })}
                        >
                          −
                        </button>
                        <span className="mono" style={{ minWidth: 22, textAlign: "center", fontWeight: 800 }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: "3px 9px" }}
                          onClick={() => updateItemField(item.id, { quantity: item.quantity + 1 })}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                          aria-label="Delete item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Editable L × W × H (cm) Dimensions + Auto Volume */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: "0.82rem" }}>
                      <span style={{ color: "var(--ink-muted)", fontWeight: 600 }}>
                        {t("الأبعاد التقريبية (سم):", "Est. Dimensions (cm):")}
                      </span>
                      <input
                        className="input mono"
                        type="number"
                        style={{ width: 66, padding: "4px 6px", fontSize: "0.8rem" }}
                        value={item.lengthCm || 80}
                        onChange={(e) => updateItemField(item.id, { lengthCm: Number(e.target.value) })}
                        aria-label="Length cm"
                      />
                      <span>×</span>
                      <input
                        className="input mono"
                        type="number"
                        style={{ width: 66, padding: "4px 6px", fontSize: "0.8rem" }}
                        value={item.widthCm || 60}
                        onChange={(e) => updateItemField(item.id, { widthCm: Number(e.target.value) })}
                        aria-label="Width cm"
                      />
                      <span>×</span>
                      <input
                        className="input mono"
                        type="number"
                        style={{ width: 66, padding: "4px 6px", fontSize: "0.8rem" }}
                        value={item.heightCm || 70}
                        onChange={(e) => updateItemField(item.id, { heightCm: Number(e.target.value) })}
                        aria-label="Height cm"
                      />
                      <span className="badge badge-copper mono">
                        {(item.volumeM3 * item.quantity).toFixed(2)} m³
                      </span>
                      {item.dismantleRequired && <span className="badge badge-info">{t("يحتاج فك", "Dismantle")}</span>}
                      {item.fragile && <span className="badge badge-warn">{t("قابل للكسر", "Fragile")}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* AI Contextual Questions */}
            {aiQuestions.length > 0 && (
              <div className="card-subtle" style={{ fontSize: "0.85rem" }}>
                <strong style={{ display: "block", marginBottom: 4 }}>{t("ملاحظات سريعة من الـ AI:", "Quick AI Checks:")}</strong>
                <ul style={{ margin: 0, paddingInlineStart: 18, color: "var(--ink-secondary)" }}>
                  {aiQuestions.map((q, i) => (
                    <li key={i}>{t(q.questionAr, q.questionEn)}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Add Missing Item Button / Inline Drawer */}
            <div>
              <button
                type="button"
                id="toggle-add-manual-btn"
                className="btn btn-outline btn-sm"
                onClick={() => setShowAddManual((v) => !v)}
              >
                <Plus size={15} /> {t("أضف غرضاً إضافياً لم يظهر", "Add another item")}
              </button>

              {showAddManual && (
                <div className="card-subtle" style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
                  <form onSubmit={addManualItem} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div className="field-grid">
                      <input
                        id="manual-item-name"
                        className="input"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder={t("اسم الغرض (مثال: طاولة، كرتون، دراجة...)", "Item name (e.g. Table, Carton, Bike...)")}
                        required
                      />
                      <input
                        className="input mono"
                        type="number"
                        min={1}
                        value={newQty}
                        onChange={(e) => setNewQty(e.target.value)}
                        placeholder={t("الكمية", "Qty")}
                      />
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: "0.82rem" }}>
                      <span>{t("الأبعاد (سم):", "Dims (cm):")}</span>
                      <input className="input mono" style={{ width: 72 }} type="number" value={newL} onChange={(e) => setNewL(e.target.value)} placeholder="L" />
                      <span>×</span>
                      <input className="input mono" style={{ width: 72 }} type="number" value={newW} onChange={(e) => setNewW(e.target.value)} placeholder="W" />
                      <span>×</span>
                      <input className="input mono" style={{ width: 72 }} type="number" value={newH} onChange={(e) => setNewH(e.target.value)} placeholder="H" />
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <input type="checkbox" checked={newDismantle} onChange={(e) => setNewDismantle(e.target.checked)} />
                        {t("فك", "Dismantle")}
                      </label>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <input type="checkbox" checked={newFragile} onChange={(e) => setNewFragile(e.target.checked)} />
                        {t("قابل للكسر", "Fragile")}
                      </label>
                    </div>
                    <button type="submit" id="manual-item-submit" className="btn btn-dark btn-sm" style={{ width: "fit-content" }}>
                      <Plus size={14} /> {t("إضافة للقائمة", "Add to List")}
                    </button>
                  </form>

                  <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 10 }}>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 6 }}>
                      {t("أو إضافة سريعة بنقرة واحدة:", "Or one-tap quick add:")}
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {QUICK_ROOM_CHIPS.map((chip) => (
                        <button
                          key={chip.nameEn}
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            setItems((prev) => [
                              ...prev,
                              { ...chip, id: `chip-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, quantity: 1, selected: true },
                            ])
                          }
                        >
                          + {t(chip.nameAr, chip.nameEn)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Clean Illustrative Arabella Pricing Card — Strictly AED 0 when empty */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">{t("التقدير المبدئي — أسعار أربيلا", "Illustrative Estimate — Arabella Rates")}</h2>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  {t(
                    "أسعار مبدئية استرشادية — يتم اعتماد التسعير النهائي حسب لائحة أسعار أربيلا.",
                    "Indicative estimate — final pricing follows Arabella's official rate card."
                  )}
                </div>
              </div>
              <span className="badge badge-copper mono" id="confirm-volume-badge">{estimate.totalVolumeM3} m³</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.92rem" }}>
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
                <strong>{t("الإجمالي التقديري", "Estimated Total")}</strong>
                <div style={{ textAlign: "end" }}>
                  <div id="estimate-total-aed" className="mono" style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--brand-copper)" }}>
                    AED {estimate.totalAed.toLocaleString()}
                  </div>
                  <div className="mono" style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                    ≈ JOD {estimate.totalJod.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              id="confirm-items-next-btn"
              className="btn btn-primary btn-lg"
              style={{ marginTop: 16, width: "100%" }}
              onClick={() => setStage("ai_route")}
            >
              <span>{t("تأكيد القائمة والمتابعة لتفاصيل الشحن", "Confirm List & Enter Route Details")}</span>
              <NextArrow size={17} />
            </button>
          </div>
        </div>
      )}

      {/* STAGE A4: CLEAN ROUTE & CONTACT DETAILS */}
      {stage === "ai_route" && (
        <form className="card" onSubmit={submitFinalQuote} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStage("ai_confirm")}>
              <BackArrow size={15} /> {t("رجوع للقائمة", "Back to Items")}
            </button>
            <span className="badge badge-neutral">{t("الخطوة 3 من 3 — تفاصيل التواصل", "Step 3 of 3 — Route & Contact")}</span>
          </div>

          <h1 className="page-title" style={{ fontSize: "1.45rem" }}>
            {t("أين الاستلام وإلى أين الشحن؟", "Where are we picking up & delivering?")}
          </h1>

          <div className="field-grid">
            <div className="field">
              <label className="label">{t("الإمارة (الإمارات)", "Origin Emirate (UAE)")}</label>
              <select className="select" value={originEmirate} onChange={(e) => setOriginEmirate(e.target.value)}>
                <option value="Dubai">Dubai — دبي</option>
                <option value="Abu Dhabi">Abu Dhabi — أبوظبي</option>
                <option value="Sharjah">Sharjah — الشارقة</option>
                <option value="Ajman">Ajman — عجمان</option>
                <option value="Al Ain">Al Ain — العين</option>
              </select>
            </div>

            <div className="field">
              <label className="label">{t("المدينة في الأردن", "Destination City (Jordan)")}</label>
              <select className="select" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)}>
                <option value="Amman">Amman — عمّان</option>
                <option value="Zarqa">Zarqa — الزرقاء</option>
                <option value="Irbid">Irbid — إربد</option>
                <option value="Aqaba">Aqaba — العقبة</option>
              </select>
            </div>

            <div className="field field-full">
              <label className="label">{t("عنوان الاستلام", "Pickup Address")}</label>
              <input className="input" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} placeholder={t("دبي مارينا، برج / فيلا...", "Dubai Marina, tower / villa...")} />
            </div>

            <div className="field">
              <label className="label">{t("اسم المرسل", "Sender Name")}</label>
              <input className="input" value={senderName} onChange={(e) => setSenderName(e.target.value)} required placeholder={t("الاسم الكامل", "Full name")} />
            </div>

            <div className="field">
              <label className="label">{t("جوال المرسل (واتساب)", "Sender Mobile (WhatsApp)")}</label>
              <input className="input mono" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} required />
            </div>

            <div className="field">
              <label className="label">{t("اسم المستلم بالأردن (إن كان مختلفاً)", "Recipient Name (Jordan)")}</label>
              <input className="input" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder={t("اختياري", "Optional")} />
            </div>

            <div className="field">
              <label className="label">{t("جوال المستلم بالأردن", "Recipient Mobile (Jordan)")}</label>
              <input className="input mono" value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} />
            </div>

            <div className="field">
              <label className="label">{t("تاريخ الشحن المفضّل", "Preferred Date")}</label>
              <input type="date" className="input" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
            </div>

            <div className="field">
              <label className="label">{t("منطقة التسليم بالأردن (اختياري)", "Jordan Delivery Area")}</label>
              <input className="input" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder={t("عبدون، خلدا، دابوق...", "Abdoun, Khalda, Dabouq...")} />
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.9rem" }}>
            <input type="checkbox" checked={includePacking} onChange={(e) => setIncludePacking(e.target.checked)} />
            <span>{t("تضمين التغليف الاحترافي الكامل", "Include full professional packing")}</span>
          </label>

          <button type="submit" id="submit-quote-btn" className="btn btn-primary btn-lg" disabled={submittingQuote}>
            <Check size={18} />
            <span>
              {submittingQuote
                ? t("جاري إصدار عرض السعر...", "Generating Quote...")
                : t(`إصدار عرض السعر الرقمي (AED ${estimate.totalAed.toLocaleString()})`, `Generate Digital Quote (AED ${estimate.totalAed.toLocaleString()})`)}
            </span>
          </button>
        </form>
      )}

      {/* STAGE B1: OPTION 2 — BOOK INSPECTOR OR VIDEO SURVEY (CONNECTED TO SCHEDULE API) */}
      {stage === "inspector_book" && (
        <form className="card" onSubmit={submitInspectionBooking} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStage("choose")}>
              <BackArrow size={15} /> {t("رجوع للخيارات", "Back to Options")}
            </button>
            <span className="badge badge-teal">{t("جدول المواعيد المباشر • API Ready", "Live Schedule • API Ready")}</span>
          </div>

          <div>
            <h1 className="page-title" style={{ fontSize: "1.5rem" }}>
              {t("احجز موعد معاينة مع فريق أربيلا", "Schedule Your Inspection or Video Survey")}
            </h1>
            <p className="page-subtitle">
              {t(
                "اختر مكالمة فيديو سريعة أو زيارة معاين لمنزلك — المواعيد المتاحة محدثة لحظياً ومربوطة بجدول أربيلا.",
                "Choose a 15-minute video walkthrough or an on-site home surveyor — live slots synced with Arabella's schedule."
              )}
            </p>
          </div>

          {/* Toggle Video Call vs Home Visit */}
          <div className="grid-2" style={{ gap: 10 }}>
            <button
              type="button"
              id="inspect-mode-video"
              onClick={() => setInspectMode("video_call")}
              className="card-subtle"
              style={{
                cursor: "pointer",
                textAlign: "start",
                display: "flex",
                alignItems: "center",
                gap: 12,
                border: inspectMode === "video_call" ? "2px solid var(--brand-teal)" : "1px solid var(--border-subtle)",
              }}
            >
              <Video size={22} color="var(--brand-teal)" />
              <div>
                <strong>{t("مكالمة فيديو (15 دقيقة)", "Video Call Survey (15 min)")}</strong>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("عبر واتساب فيديو — فوري ومجاني", "WhatsApp video — fast & free")}</div>
              </div>
            </button>

            <button
              type="button"
              id="inspect-mode-home"
              onClick={() => setInspectMode("home_visit")}
              className="card-subtle"
              style={{
                cursor: "pointer",
                textAlign: "start",
                display: "flex",
                alignItems: "center",
                gap: 12,
                border: inspectMode === "home_visit" ? "2px solid var(--brand-copper)" : "1px solid var(--border-subtle)",
              }}
            >
              <Home size={22} color="var(--brand-copper)" />
              <div>
                <strong>{t("زيارة معاين للمنزل", "On-Site Home Visit")}</strong>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>{t("مندوب أربيلا يزور موقعك بالإمارات", "Arabella specialist visits your home")}</div>
              </div>
            </button>
          </div>

          {/* Date Picker Strip */}
          <div>
            <div className="label" style={{ marginBottom: 8 }}>{t("1. اختر اليوم", "1. Select Date")}</div>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {availability.map((d) => (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d.date);
                    const free = d.slots.find((s) => s.available);
                    setSelectedSlot(free ? free.time : "");
                  }}
                  className={`btn btn-sm mono ${selectedDate === d.date ? "btn-dark" : "btn-outline"}`}
                >
                  {d.date}
                </button>
              ))}
            </div>
          </div>

          {/* Time Slot Grid */}
          {selectedDayObj && (
            <div>
              <div className="label" style={{ marginBottom: 8 }}>{t("2. اختر الوقت المتاح", "2. Select Available Time Slot")}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {selectedDayObj.slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot.time)}
                    className={`btn btn-sm mono ${selectedSlot === slot.time ? "btn-primary" : "btn-outline"}`}
                  >
                    <Clock size={14} />
                    <span>{slot.time}</span>
                    {!slot.available && <span>({t("محجوز", "Booked")})</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="field-grid">
            <div className="field">
              <label className="label">{t("الاسم", "Your Name")}</label>
              <input id="inspect-name" className="input" value={inspectName} onChange={(e) => setInspectName(e.target.value)} required placeholder={t("الاسم الكامل", "Full name")} />
            </div>
            <div className="field">
              <label className="label">{t("رقم الواتساب", "WhatsApp Mobile")}</label>
              <input id="inspect-phone" className="input mono" value={inspectPhone} onChange={(e) => setInspectPhone(e.target.value)} required />
            </div>
            <div className="field">
              <label className="label">{t("الإمارة", "Emirate")}</label>
              <select className="select" value={inspectEmirate} onChange={(e) => setInspectEmirate(e.target.value)}>
                <option value="Dubai">Dubai — دبي</option>
                <option value="Abu Dhabi">Abu Dhabi — أبوظبي</option>
                <option value="Sharjah">Sharjah — الشارقة</option>
                <option value="Ajman">Ajman — عجمان</option>
              </select>
            </div>
            <div className="field">
              <label className="label">{t("المنطقة / العنوان", "Area / Community")}</label>
              <input className="input" value={inspectArea} onChange={(e) => setInspectArea(e.target.value)} placeholder={t("دبي مارينا، المرابع العربية...", "Dubai Marina, Arabian Ranches...")} />
            </div>
            <div className="field field-full">
              <label className="label">{t("ملاحظة سريعة (اختياري)", "Quick Notes (Optional)")}</label>
              <input className="input" value={inspectNotes} onChange={(e) => setInspectNotes(e.target.value)} placeholder={t("مثلاً: شقة غرفتين وصالة بدنا نشحنها للأردن", "e.g. 2BR apartment moving to Amman")} />
            </div>
          </div>

          {bookingError && (
            <div className="card-subtle" style={{ background: "var(--status-danger-bg)", color: "var(--status-danger)", fontWeight: 600 }}>
              {bookingError}
            </div>
          )}

          <button type="submit" id="confirm-inspection-btn" className="btn btn-primary btn-lg" disabled={bookingLoading}>
            <Calendar size={18} />
            <span>
              {bookingLoading
                ? t("جاري تأكيد الموعد...", "Booking Appointment...")
                : t("تأكيد حجز موعد المعاينة", "Confirm Inspection Appointment")}
            </span>
          </button>
        </form>
      )}

      {/* STAGE B2: INSPECTION BOOKING CONFIRMED */}
      {stage === "inspector_done" && confirmedBooking && (
        <div className="card" style={{ textAlign: "center", padding: "36px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <CheckCircle2 size={48} color="var(--status-success)" />
          <div>
            <span className="badge badge-success mono">{confirmedBooking.id}</span>
            <h1 className="page-title" style={{ fontSize: "1.6rem", marginTop: 8 }}>
              {t("تم تأكيد موعد المعاينة بنجاح!", "Your Inspection is Confirmed!")}
            </h1>
            <p className="page-subtitle" style={{ marginInline: "auto" }}>
              {confirmedBooking.mode === "video_call"
                ? t("سيتواصل معك خبير أربيلا عبر مكالمة واتساب فيديو في الموعد المحدد.", "An Arabella specialist will call you on WhatsApp Video at the scheduled time.")
                : t("سيزورك مندوب المعاينة في الموقع المحدد لقياس الأثاث وإصدار السعر النهائي.", "An Arabella surveyor will visit your address to inspect & measure your shipment.")}
            </p>
          </div>

          <div className="card-subtle" style={{ width: "100%", maxWidth: 460, textAlign: "start", display: "flex", flexDirection: "column", gap: 6 }}>
            <div><strong>{t("التاريخ والوقت:", "Date & Time:")}</strong> <span className="mono">{confirmedBooking.date} • {confirmedBooking.timeSlot}</span></div>
            <div><strong>{t("النوع:", "Mode:")}</strong> {confirmedBooking.mode === "video_call" ? t("مكالمة فيديو", "Video Call") : t("زيارة منزلية", "Home Visit")}</div>
            <div><strong>{t("الموقع:", "Location:")}</strong> {confirmedBooking.emirate} {confirmedBooking.area}</div>
            <div><strong>{t("العميل:", "Customer:")}</strong> {confirmedBooking.customerName} (<span className="mono">{confirmedBooking.customerPhone}</span>)</div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button type="button" className="btn btn-dark" onClick={() => downloadIcsFile(confirmedBooking)}>
              <Download size={16} /> {t("إضافة إلى التقويم (.ics)", "Add to Calendar (.ics)")}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setStage("choose")}>
              {t("حجز أو تسعير آخر", "Start Another Request")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
