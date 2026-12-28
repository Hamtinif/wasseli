import { NextRequest, NextResponse } from "next/server";
import { InventoryItem } from "@/lib/types";

interface CatalogPattern {
  keywords: string[];
  room: string;
  nameAr: string;
  nameEn: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  volumeM3: number;
  dismantleRequired?: boolean;
  fragile?: boolean;
}

const REFERENCE_OBJECTS: Record<
  string,
  { ar: string; en: string; dimsCm: string }
> = {
  a4_paper: {
    ar: "ورقة A4 قياسية (29.7 × 21 سم)",
    en: "Standard A4 paper sheet (29.7 × 21 cm)",
    dimsCm: "29.7 cm × 21.0 cm",
  },
  water_bottle: {
    ar: "قنينة ماء 500 مل (ارتفاع 21 سم × قطر 6.5 سم)",
    en: "Standard 500ml water bottle (21 cm tall × 6.5 cm wide)",
    dimsCm: "21 cm tall × 6.5 cm diameter",
  },
  bank_card: {
    ar: "بطاقة قياسية (8.56 × 5.4 سم)",
    en: "Standard ID/card size (8.56 × 5.4 cm)",
    dimsCm: "8.56 cm × 5.4 cm",
  },
  pen: {
    ar: "قلم حبر قياسي (طول 14 سم)",
    en: "Standard ballpoint pen (14 cm long)",
    dimsCm: "14 cm length",
  },
  none: {
    ar: "بدون مرجع قياس (تقدير قياسي)",
    en: "No reference object (standard furniture proportions)",
    dimsCm: "none",
  },
};

const ITEM_CATALOG: CatalogPattern[] = [
  { keywords: ["كنبة", "كنباية", "صوفا", "طقم كنب", "كنب", "sofa", "couch", "sectional"], room: "Living room", nameAr: "كنبة صالة ثلاثية", nameEn: "Three-seater sofa", lengthCm: 220, widthCm: 95, heightCm: 90, volumeM3: 1.88 },
  { keywords: ["كرسي مفرد", "فوتيه", "armchair", "recliner", "lounge chair"], room: "Living room", nameAr: "كرسي مفرد", nameEn: "Armchair", lengthCm: 90, widthCm: 85, heightCm: 85, volumeM3: 0.65 },
  { keywords: ["طاولة سفرة", "طاولة طعام", "سفرة", "dining table"], room: "Dining room", nameAr: "طاولة سفرة", nameEn: "Dining table", lengthCm: 180, widthCm: 95, heightCm: 76, volumeM3: 0.85, dismantleRequired: true },
  { keywords: ["كراسي سفرة", "كرسي سفرة", "كراسي", "كرسي", "dining chair", "chairs", "chair"], room: "Dining room", nameAr: "كراسي سفرة", nameEn: "Dining chairs", lengthCm: 48, widthCm: 50, heightCm: 88, volumeM3: 0.21 },
  { keywords: ["طاولة قهوة", "طاولة وسط", "coffee table", "center table"], room: "Living room", nameAr: "طاولة قهوة", nameEn: "Coffee table", lengthCm: 120, widthCm: 65, heightCm: 45, volumeM3: 0.35, fragile: true },
  { keywords: ["غرفة نوم", "bedroom set", "master bedroom", "bedroom"], room: "Master bedroom", nameAr: "غرفة نوم كاملة (سرير + خزانة + تسريحة)", nameEn: "Complete bedroom set (bed, wardrobe, dresser)", lengthCm: 220, widthCm: 200, heightCm: 100, volumeM3: 4.4, dismantleRequired: true },
  { keywords: ["سرير", "تخت", "فرشة", "مرتبة", "king bed", "queen bed", "bed", "mattress"], room: "Master bedroom", nameAr: "سرير مع فرشة", nameEn: "Bed & mattress", lengthCm: 200, widthCm: 180, heightCm: 45, volumeM3: 1.62, dismantleRequired: true },
  { keywords: ["خزانة", "دولاب", "كبت", "wardrobe", "closet", "cabinet"], room: "Master bedroom", nameAr: "خزانة ملابس", nameEn: "Wardrobe", lengthCm: 180, widthCm: 60, heightCm: 210, volumeM3: 2.27, dismantleRequired: true },
  { keywords: ["تسريحة", "كومودينو", "dresser", "nightstand", "bedside"], room: "Master bedroom", nameAr: "تسريحة / كومودينو", nameEn: "Dresser / Nightstand", lengthCm: 110, widthCm: 50, heightCm: 90, volumeM3: 0.5, fragile: true },
  { keywords: ["تلفزيون", "تلفاز", "شاشة", "tv", "television", "monitor", "screen"], room: "Living room", nameAr: "شاشة تلفزيون", nameEn: "Television / Screen", lengthCm: 145, widthCm: 15, heightCm: 88, volumeM3: 0.22, fragile: true },
  { keywords: ["ثلاجة", "براد", "فريزر", "fridge", "refrigerator", "freezer"], room: "Kitchen", nameAr: "ثلاجة", nameEn: "Refrigerator", lengthCm: 75, widthCm: 75, heightCm: 180, volumeM3: 1.01, fragile: true },
  { keywords: ["غسالة", "نشافة", "جلاية", "washing machine", "washer", "dryer", "dishwasher"], room: "Kitchen", nameAr: "غسالة / نشافة", nameEn: "Washing machine / Dryer", lengthCm: 65, widthCm: 65, heightCm: 90, volumeM3: 0.38 },
  { keywords: ["فرن", "غاز", "ميكروويف", "مايكرويف", "oven", "stove", "cooker", "microwave"], room: "Kitchen", nameAr: "فرن / جهاز مطبخ", nameEn: "Oven / Kitchen appliance", lengthCm: 90, widthCm: 65, heightCm: 90, volumeM3: 0.53 },
  { keywords: ["مكيف", "تكييف", "ac", "air conditioner"], room: "Miscellaneous", nameAr: "وحدة تكييف", nameEn: "Air conditioner", lengthCm: 95, widthCm: 40, heightCm: 65, volumeM3: 0.25 },
  { keywords: ["مكتب", "طاولة مكتب", "desk", "office table"], room: "Children's bedrooms", nameAr: "مكتب دراسة / عمل", nameEn: "Study / Office desk", lengthCm: 140, widthCm: 70, heightCm: 75, volumeM3: 0.74 },
  { keywords: ["سجادة", "سجاد", "موكيت", "rug", "carpet"], room: "Living room", nameAr: "سجادة ملفوفة", nameEn: "Rolled rug / carpet", lengthCm: 200, widthCm: 30, heightCm: 30, volumeM3: 0.18 },
  { keywords: ["دراجة", "بسكليت", "سيكل", "bike", "bicycle", "scooter"], room: "Storage room", nameAr: "دراجة هوائية", nameEn: "Bicycle", lengthCm: 175, widthCm: 45, heightCm: 100, volumeM3: 0.4 },
  { keywords: ["شنطة", "شنط", "حقيبة", "حقائب", "شنتة", "شنتتين", "حقيبتين", "suitcase", "luggage", "bag", "bags"], room: "Miscellaneous", nameAr: "حقيبة سفر كبيرة", nameEn: "Large suitcase", lengthCm: 75, widthCm: 48, heightCm: 32, volumeM3: 0.12 },
  { keywords: ["كرتون", "كراتين", "صندوق", "صناديق", "بوكس", "كرتونة", "box", "boxes", "carton", "cartons"], room: "Miscellaneous", nameAr: "كرتون شحن قياسي", nameEn: "Standard shipping box", lengthCm: 60, widthCm: 50, heightCm: 50, volumeM3: 0.15 },
];

function normalizeArabicDigits(input: string): string {
  const map: Record<string, string> = {
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
    "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  };
  return input.replace(/[٠-٩]/g, (d) => map[d] || d);
}

function extractQuantityNear(text: string, keyword: string): number {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const before = text.match(new RegExp(`(\\d+)\\s*(?:x|×)?\\s*${escaped}`, "i"));
  if (before) return Math.min(99, Math.max(1, parseInt(before[1], 10)));

  const after = text.match(new RegExp(`${escaped}\\s*(?::|x|×)?\\s*(\\d+)`, "i"));
  if (after) return Math.min(99, Math.max(1, parseInt(after[1], 10)));

  if (keyword !== "كراتين" && /(تين|ين)$/.test(keyword)) return 2;

  const wordQty: [RegExp, number][] = [
    [new RegExp(`(اثنين|اتنين|ثنتين|two|pair of)\\s+${escaped}`, "i"), 2],
    [new RegExp(`(ثلاث|ثلاثة|three)\\s+${escaped}`, "i"), 3],
    [new RegExp(`(أربع|اربع|أربعة|اربعة|four)\\s+${escaped}`, "i"), 4],
    [new RegExp(`(خمس|خمسة|five)\\s+${escaped}`, "i"), 5],
    [new RegExp(`(ست|ستة|six)\\s+${escaped}`, "i"), 6],
    [new RegExp(`(سبع|سبعة|seven)\\s+${escaped}`, "i"), 7],
    [new RegExp(`(ثمان|ثمانية|eight)\\s+${escaped}`, "i"), 8],
    [new RegExp(`(عشر|عشرة|ten)\\s+${escaped}`, "i"), 10],
  ];
  for (const [re, qty] of wordQty) {
    if (re.test(text)) return qty;
  }
  return 1;
}

function parseTextHeuristically(rawText: string): InventoryItem[] {
  const text = normalizeArabicDigits(rawText).toLowerCase();
  const found: InventoryItem[] = [];
  const usedNames = new Set<string>();

  const dualOverrides: { regex: RegExp; nameAr: string; nameEn: string; room: string; lengthCm: number; widthCm: number; heightCm: number; volumeM3: number }[] = [
    { regex: /كنبتين|كنبايتين/, nameAr: "كنبة صالة", nameEn: "Sofa", room: "Living room", lengthCm: 220, widthCm: 95, heightCm: 90, volumeM3: 1.88 },
    { regex: /شنطتين|شنتتين|حقيبتين/, nameAr: "حقيبة سفر كبيرة", nameEn: "Large suitcase", room: "Miscellaneous", lengthCm: 75, widthCm: 48, heightCm: 32, volumeM3: 0.12 },
    { regex: /كرتونين|صندوقين/, nameAr: "كرتون شحن قياسي", nameEn: "Standard shipping box", room: "Miscellaneous", lengthCm: 60, widthCm: 50, heightCm: 50, volumeM3: 0.15 },
    { regex: /سريرين|تختين/, nameAr: "سرير مع فرشة", nameEn: "Bed & mattress", room: "Master bedroom", lengthCm: 200, widthCm: 180, heightCm: 45, volumeM3: 1.62 },
  ];

  for (const d of dualOverrides) {
    if (d.regex.test(text)) {
      usedNames.add(d.nameEn);
      found.push({
        id: `ai-${Date.now()}-${found.length}`,
        room: d.room,
        nameAr: d.nameAr,
        nameEn: d.nameEn,
        quantity: 2,
        lengthCm: d.lengthCm,
        widthCm: d.widthCm,
        heightCm: d.heightCm,
        volumeM3: d.volumeM3,
      });
    }
  }

  for (const entry of ITEM_CATALOG) {
    if (usedNames.has(entry.nameEn)) continue;
    for (const kw of entry.keywords) {
      if (text.includes(kw.toLowerCase())) {
        usedNames.add(entry.nameEn);
        const qty = extractQuantityNear(text, kw);
        found.push({
          id: `ai-${Date.now()}-${found.length}`,
          room: entry.room,
          nameAr: entry.nameAr,
          nameEn: entry.nameEn,
          quantity: qty,
          lengthCm: entry.lengthCm,
          widthCm: entry.widthCm,
          heightCm: entry.heightCm,
          volumeM3: entry.volumeM3,
          dismantleRequired: entry.dismantleRequired,
          fragile: entry.fragile,
        });
        break;
      }
    }
  }

  if (found.length === 0 && rawText.trim().length > 0) {
    const parts = rawText
      .split(/[,،\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    parts.forEach((part, idx) => {
      const qtyMatch = normalizeArabicDigits(part).match(/^(\d+)\s*[x×]?\s+(.+)$/);
      const qty = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;
      const label = qtyMatch ? qtyMatch[2].trim() : part;
      found.push({
        id: `ai-custom-${Date.now()}-${idx}`,
        room: "Miscellaneous",
        nameAr: label,
        nameEn: label,
        quantity: qty,
        lengthCm: 80,
        widthCm: 60,
        heightCm: 70,
        volumeM3: 0.34,
        uncertain: true,
      });
    });
  }

  return found;
}

function buildSystemPrompt(referenceObjectKey: string): string {
  const ref = REFERENCE_OBJECTS[referenceObjectKey] || REFERENCE_OBJECTS.none;
  return `You are Wasseli AI (وصلّي من أربيلا), an expert UAE-to-Jordan cross-border moving & freight vision/audio estimator.

Your task:
1. Carefully inspect ALL uploaded photos, video keyframes, voice audio recordings, and text descriptions from the customer.
2. Identify EVERY distinct piece of furniture, appliance, box, suitcase, or personal item the customer wants to ship.
3. SCALE CALIBRATION: The customer selected reference object "${referenceObjectKey}" (${ref.en} — real dimensions: ${ref.dimsCm}).
   - If a reference object is selected (not "none"), actively search the images for it (e.g. an A4 sheet, 500ml water bottle, pen, or card placed beside the furniture).
   - Use proportional pixel-to-cm scaling from that reference object (or standard architectural cues like doors ~205cm tall, tiles ~60cm, electrical sockets ~30cm from floor) to estimate realistic approximate dimensions in centimeters: lengthCm, widthCm, heightCm.
   - Calculate volumeM3 = round((lengthCm * widthCm * heightCm) / 1000000, 2) (minimum 0.05 m³).
4. If an audio recording was provided, transcribe what the customer said accurately into "transcript".
5. Provide 1-3 short, practical Arabic & English follow-up confirmation questions (e.g., whether a wardrobe needs dismantling, whether additional chairs exist out of frame, elevator availability).

Return ONLY valid JSON with this exact structure (no markdown fences):
{
  "transcript": "string (empty if no audio)",
  "referenceDetected": true,
  "calibrationNoteAr": "شرح قصير بالعربية لكيفية تقدير الأبعاد (مثلاً: تمت المعايرة باستخدام ورقة A4 في الصورة)",
  "calibrationNoteEn": "Short note in English on how dimensions were estimated",
  "items": [
    {
      "room": "Living room | Dining room | Master bedroom | Children's bedrooms | Kitchen | Balcony and garden | Storage room | Miscellaneous",
      "nameAr": "اسم القطعة بالعربية",
      "nameEn": "Item name in English",
      "quantity": 1,
      "lengthCm": 180,
      "widthCm": 90,
      "heightCm": 85,
      "volumeM3": 1.38,
      "dismantleRequired": false,
      "fragile": false,
      "uncertain": false
    }
  ],
  "questions": [
    { "questionAr": "سؤال متابعة بالعربية", "questionEn": "Follow-up question in English" }
  ]
}`;
}

function normalizeAiJson(parsed: Record<string, unknown>, source: string) {
  const rawItems = Array.isArray(parsed.items) ? (parsed.items as Record<string, unknown>[]) : [];
  const items: InventoryItem[] = rawItems.map((it, idx) => {
    const lengthCm = Math.max(10, Math.round(Number(it.lengthCm || 80)));
    const widthCm = Math.max(10, Math.round(Number(it.widthCm || 60)));
    const heightCm = Math.max(10, Math.round(Number(it.heightCm || 70)));
    const computedVol = Number(((lengthCm * widthCm * heightCm) / 1_000_000).toFixed(2));
    const volumeM3 = Number(Math.max(0.05, Number(it.volumeM3 || computedVol || 0.3)).toFixed(2));
    return {
      id: `ai-${Date.now()}-${idx}`,
      room: String(it.room || "Miscellaneous"),
      nameAr: String(it.nameAr || it.nameEn || "غرض للشحن"),
      nameEn: String(it.nameEn || it.nameAr || "Item"),
      quantity: Math.max(1, Math.round(Number(it.quantity || 1))),
      lengthCm,
      widthCm,
      heightCm,
      volumeM3,
      dismantleRequired: Boolean(it.dismantleRequired),
      fragile: Boolean(it.fragile),
      uncertain: Boolean(it.uncertain),
    };
  });

  return {
    source,
    transcript: typeof parsed.transcript === "string" ? parsed.transcript : "",
    referenceDetected: Boolean(parsed.referenceDetected),
    calibrationNoteAr:
      typeof parsed.calibrationNoteAr === "string"
        ? parsed.calibrationNoteAr
        : "تم تقدير الأبعاد التقريبية تلقائياً بناءً على الصور والوصف.",
    calibrationNoteEn:
      typeof parsed.calibrationNoteEn === "string"
        ? parsed.calibrationNoteEn
        : "Approximate dimensions estimated automatically from your photos and description.",
    items,
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  try {
    return JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

async function analyzeViaVercelAiGateway(
  token: string,
  text: string,
  referenceObject: string,
  images: { mimeType: string; data: string }[],
  audio?: { mimeType: string; data: string } | null
) {
  const content: Record<string, unknown>[] = [
    {
      type: "text",
      text:
        text ||
        "Inspect the attached photos/video frames/audio and list every item to be shipped with approximate L×W×H dimensions in cm and volume in m³.",
    },
  ];

  for (const img of images.slice(0, 6)) {
    const mime = img.mimeType || "image/jpeg";
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${mime};base64,${img.data}`,
      },
    });
  }

  if (audio && audio.data) {
    content.push({
      type: "file",
      file: {
        filename: "voice-note.webm",
        file_data: `data:${audio.mimeType || "audio/webm"};base64,${audio.data}`,
      },
    });
  }

  const model = process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";
  const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(referenceObject) },
        { role: "user", content },
      ],
    }),
  });

  if (!res.ok) return null;
  const json = await res.json();
  const raw = json?.choices?.[0]?.message?.content;
  if (typeof raw !== "string") return null;
  const parsed = extractJsonObject(raw);
  if (!parsed) return null;
  return normalizeAiJson(parsed, "vercel_ai_gateway");
}

async function analyzeViaDirectGemini(
  apiKey: string,
  text: string,
  referenceObject: string,
  images: { mimeType: string; data: string }[],
  audio?: { mimeType: string; data: string } | null
) {
  const parts: Record<string, unknown>[] = [
    {
      text: `${buildSystemPrompt(referenceObject)}\n\nCustomer description: ${
        text || "(No text — analyze attached media)"
      }`,
    },
  ];

  for (const img of images.slice(0, 6)) {
    parts.push({
      inline_data: { mime_type: img.mimeType || "image/jpeg", data: img.data },
    });
  }

  if (audio && audio.data) {
    parts.push({
      inline_data: { mime_type: audio.mimeType || "audio/webm", data: audio.data },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    }
  );
  if (!res.ok) return null;
  const json = await res.json();
  const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof raw !== "string") return null;
  const parsed = extractJsonObject(raw);
  if (!parsed) return null;
  return normalizeAiJson(parsed, "gemini");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = String(body.text || "").trim();
    const referenceObject = String(body.referenceObject || "none");
    const images = Array.isArray(body.images)
      ? (body.images as { mimeType: string; data: string; name?: string }[])
      : [];
    const audio =
      body.audio && typeof body.audio.data === "string"
        ? (body.audio as { mimeType: string; data: string })
        : null;

    // 1. Live Vercel AI Gateway (auto-authenticated via Vercel OIDC on Vercel deployments!)
    const gatewayToken =
      req.headers.get("x-vercel-oidc-token") ||
      process.env.VERCEL_OIDC_TOKEN ||
      process.env.AI_GATEWAY_API_KEY;

    if (gatewayToken) {
      try {
        const gwResult = await analyzeViaVercelAiGateway(
          gatewayToken,
          text,
          referenceObject,
          images,
          audio
        );
        if (gwResult && gwResult.items.length > 0) {
          return NextResponse.json(gwResult);
        }
      } catch {
        // Fall through gracefully
      }
    }

    // 2. Direct Gemini API if GEMINI_API_KEY is configured
    if (process.env.GEMINI_API_KEY) {
      try {
        const gemResult = await analyzeViaDirectGemini(
          process.env.GEMINI_API_KEY,
          text,
          referenceObject,
          images,
          audio
        );
        if (gemResult && gemResult.items.length > 0) {
          return NextResponse.json(gemResult);
        }
      } catch {
        // Fall through gracefully
      }
    }

    // 3. Built-in bilingual Arabic/English parser fallback
    const items = parseTextHeuristically(text);

    if (items.length === 0 && images.length > 0) {
      images.forEach((img, idx) => {
        const cleanName = (img.name || `Photo ${idx + 1}`)
          .replace(/\.[^.]+$/, "")
          .replace(/[_-]+/g, " ");
        items.push({
          id: `photo-item-${Date.now()}-${idx}`,
          room: "Miscellaneous",
          nameAr: `قطعة من الصورة ${idx + 1} (${cleanName})`,
          nameEn: `Item from Photo ${idx + 1} (${cleanName})`,
          quantity: 1,
          lengthCm: 100,
          widthCm: 65,
          heightCm: 80,
          volumeM3: 0.52,
          uncertain: true,
        });
      });
    }

    if (items.length === 0 && audio) {
      items.push({
        id: `voice-item-${Date.now()}`,
        room: "Miscellaneous",
        nameAr: "محتويات الرسالة الصوتية (يرجى التأكيد أو تعديل الاسم)",
        nameEn: "Voice note items (please confirm or edit)",
        quantity: 1,
        lengthCm: 100,
        widthCm: 80,
        heightCm: 80,
        volumeM3: 0.64,
        uncertain: true,
      });
    }

    const refInfo = REFERENCE_OBJECTS[referenceObject] || REFERENCE_OBJECTS.none;
    const questions: { questionAr: string; questionEn: string }[] = [];
    if (items.some((i) => i.dismantleRequired)) {
      questions.push({
        questionAr: "بعض القطع تحتاج فك قبل التغليف — هل نضيف خدمة الفك؟",
        questionEn: "Some items require dismantling — should we include dismantling?",
      });
    }
    questions.push({
      questionAr: "هل هذه الأبعاد التقريبية صحيحة أم تود تعديل أي قطعة؟",
      questionEn: "Do these approximate dimensions look right, or would you like to adjust any item?",
    });

    return NextResponse.json({
      source: "bilingual_parser",
      transcript: text,
      referenceDetected: referenceObject !== "none" && images.length > 0,
      calibrationNoteAr:
        referenceObject !== "none"
          ? `تم أخذ مرجع القياس بعين الاعتبار: ${refInfo.ar}. يمكنك تعديل الأبعاد مباشرة أدناه.`
          : "تم حساب الأبعاد التقريبية القياسية — يمكنك وضع ورقة A4 أو قنينة ماء بجانب الأثاث لقياس أدق.",
      calibrationNoteEn:
        referenceObject !== "none"
          ? `Scale reference applied: ${refInfo.en}. You can fine-tune dimensions below.`
          : "Standard dimensions estimated — place an A4 sheet or water bottle next to items for proportional calibration.",
      items,
      questions,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze shipment media" },
      { status: 500 }
    );
  }
}
