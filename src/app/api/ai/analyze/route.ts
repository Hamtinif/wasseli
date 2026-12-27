import { NextRequest, NextResponse } from "next/server";
import { InventoryItem } from "@/lib/types";

interface CatalogPattern {
  keywords: string[];
  room: string;
  nameAr: string;
  nameEn: string;
  volumeM3: number;
  dismantleRequired?: boolean;
  fragile?: boolean;
}

const ITEM_CATALOG: CatalogPattern[] = [
  { keywords: ["كنبة", "كنباية", "صوفا", "طقم كنب", "كنب", "sofa", "couch", "sectional"], room: "Living room", nameAr: "كنبة صالة", nameEn: "Sofa", volumeM3: 2.1 },
  { keywords: ["كرسي مفرد", "فوتيه", "armchair", "recliner", "lounge chair"], room: "Living room", nameAr: "كرسي مفرد", nameEn: "Armchair", volumeM3: 0.7 },
  { keywords: ["طاولة سفرة", "طاولة طعام", "سفرة", "dining table"], room: "Dining room", nameAr: "طاولة سفرة", nameEn: "Dining table", volumeM3: 0.85, dismantleRequired: true },
  { keywords: ["كراسي سفرة", "كرسي سفرة", "كراسي", "كرسي", "dining chair", "chairs", "chair"], room: "Dining room", nameAr: "كراسي سفرة", nameEn: "Dining chairs", volumeM3: 0.2 },
  { keywords: ["طاولة قهوة", "طاولة وسط", "coffee table", "center table"], room: "Living room", nameAr: "طاولة قهوة", nameEn: "Coffee table", volumeM3: 0.45, fragile: true },
  { keywords: ["غرفة نوم", "bedroom set", "master bedroom", "bedroom"], room: "Master bedroom", nameAr: "غرفة نوم كاملة (سرير + خزانة + تسريحة)", nameEn: "Complete bedroom set (bed, wardrobe, dresser)", volumeM3: 4.5, dismantleRequired: true },
  { keywords: ["سرير", "تخت", "فرشة", "مرتبة", "king bed", "queen bed", "bed", "mattress"], room: "Master bedroom", nameAr: "سرير مع فرشة", nameEn: "Bed & mattress", volumeM3: 1.6, dismantleRequired: true },
  { keywords: ["خزانة", "دولاب", "كبت", "wardrobe", "closet", "cabinet"], room: "Master bedroom", nameAr: "خزانة ملابس", nameEn: "Wardrobe", volumeM3: 2.0, dismantleRequired: true },
  { keywords: ["تسريحة", "كومودينو", "dresser", "nightstand", "bedside"], room: "Master bedroom", nameAr: "تسريحة / كومودينو", nameEn: "Dresser / Nightstand", volumeM3: 0.65, fragile: true },
  { keywords: ["تلفزيون", "تلفاز", "شاشة", "tv", "television", "monitor", "screen"], room: "Living room", nameAr: "شاشة تلفزيون", nameEn: "Television / Screen", volumeM3: 0.25, fragile: true },
  { keywords: ["ثلاجة", "براد", "فريزر", "fridge", "refrigerator", "freezer"], room: "Kitchen", nameAr: "ثلاجة", nameEn: "Refrigerator", volumeM3: 1.1, fragile: true },
  { keywords: ["غسالة", "نشافة", "جلاية", "washing machine", "washer", "dryer", "dishwasher"], room: "Kitchen", nameAr: "غسالة / نشافة", nameEn: "Washing machine / Dryer", volumeM3: 0.65 },
  { keywords: ["فرن", "غاز", "ميكروويف", "مايكرويف", "oven", "stove", "cooker", "microwave"], room: "Kitchen", nameAr: "فرن / جهاز مطبخ", nameEn: "Oven / Kitchen appliance", volumeM3: 0.55 },
  { keywords: ["مكيف", "تكييف", "ac", "air conditioner"], room: "Miscellaneous", nameAr: "وحدة تكييف", nameEn: "Air conditioner", volumeM3: 0.6 },
  { keywords: ["مكتب", "طاولة مكتب", "desk", "office table"], room: "Children's bedrooms", nameAr: "مكتب دراسة / عمل", nameEn: "Study / Office desk", volumeM3: 0.65 },
  { keywords: ["سجادة", "سجاد", "موكيت", "rug", "carpet"], room: "Living room", nameAr: "سجادة", nameEn: "Rug / Carpet", volumeM3: 0.25 },
  { keywords: ["دراجة", "بسكليت", "سيكل", "bike", "bicycle", "scooter"], room: "Storage room", nameAr: "دراجة هوائية", nameEn: "Bicycle", volumeM3: 0.4 },
  { keywords: ["شنطة", "شنط", "حقيبة", "حقائب", "شنتة", "شنتتين", "حقيبتين", "suitcase", "luggage", "bag", "bags"], room: "Miscellaneous", nameAr: "حقيبة سفر", nameEn: "Suitcase / Luggage", volumeM3: 0.2 },
  { keywords: ["كرتون", "كراتين", "صندوق", "صناديق", "بوكس", "كرتونة", "box", "boxes", "carton", "cartons"], room: "Miscellaneous", nameAr: "كرتون أغراض", nameEn: "Shipping carton / box", volumeM3: 0.15 },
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
  // Number before keyword: "6 chairs", "8 كراتين", "3 boxes"
  const before = text.match(new RegExp(`(\\d+)\\s*(?:x|×)?\\s*${escaped}`, "i"));
  if (before) return Math.min(99, Math.max(1, parseInt(before[1], 10)));

  // Number after keyword: "كراتين 10", "boxes 5"
  const after = text.match(new RegExp(`${escaped}\\s*(?::|x|×)?\\s*(\\d+)`, "i"));
  if (after) return Math.min(99, Math.max(1, parseInt(after[1], 10)));

  // True dual Arabic forms (exclude plural "كراتين")
  if (keyword !== "كراتين" && /(تين|ين)$/.test(keyword)) return 2;

  // Arabic word quantities before keyword
  const wordQty: [RegExp, number][] = [
    [new RegExp(`(اثنين|اتنين|ثنتين|two|pair of)\\s+${escaped}`, "i"), 2],
    [new RegExp(`(ثلاث|ثلاثة|three)\\s+${escaped}`, "i"), 3],
    [new RegExp(`(أربع|اربع|أربعة|اربعة|four)\\s+${escaped}`, "i"), 4],
    [new RegExp(`(خمس|خمسة|five)\\s+${escaped}`, "i"), 5],
    [new RegExp(`(ست|ستة|six)\\s+${escaped}`, "i"), 6],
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

  // Check dual Arabic suffix forms first
  const dualOverrides: { regex: RegExp; nameAr: string; nameEn: string; room: string; volumeM3: number }[] = [
    { regex: /كنبتين|كنبايتين/, nameAr: "كنبة صالة", nameEn: "Sofa", room: "Living room", volumeM3: 2.1 },
    { regex: /شنطتين|شنتتين|حقيبتين/, nameAr: "حقيبة سفر", nameEn: "Suitcase / Luggage", room: "Miscellaneous", volumeM3: 0.2 },
    { regex: /كرتونين|صندوقين/, nameAr: "كرتون أغراض", nameEn: "Shipping carton / box", room: "Miscellaneous", volumeM3: 0.15 },
    { regex: /سريرين|تختين/, nameAr: "سرير مع فرشة", nameEn: "Bed & mattress", room: "Master bedroom", volumeM3: 1.6 },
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
          volumeM3: entry.volumeM3,
          dismantleRequired: entry.dismantleRequired,
          fragile: entry.fragile,
        });
        break;
      }
    }
  }

  // If user typed something custom that wasn't in our catalog, turn each comma/line phrase into a custom item!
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
        volumeM3: 0.4,
        uncertain: true,
      });
    });
  }

  return found;
}

async function analyzeWithGemini(
  text: string,
  images: { mimeType: string; data: string }[]
): Promise<{ items: InventoryItem[]; questions: { questionAr: string; questionEn: string }[] } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const parts: Record<string, unknown>[] = [
      {
        text: `You are an expert UAE-to-Jordan moving & consolidated freight estimator for Wasseli (powered by Arabella).
Analyze the customer's description and/or uploaded photos and extract every distinct item to ship.
Return ONLY valid JSON matching this schema:
{
  "items": [
    {
      "room": "Living room | Dining room | Master bedroom | Children's bedrooms | Kitchen | Balcony and garden | Storage room | Miscellaneous",
      "nameAr": "Arabic item name",
      "nameEn": "English item name",
      "quantity": 1,
      "volumeM3": 0.5,
      "dismantleRequired": false,
      "fragile": false,
      "uncertain": false
    }
  ],
  "questions": [
    { "questionAr": "Contextual follow-up question in Arabic", "questionEn": "Contextual follow-up question in English" }
  ]
}
Customer notes / voice transcript: ${text || "(No text provided — inspect the uploaded photos carefully)"}`,
      },
    ];

    for (const img of images.slice(0, 4)) {
      parts.push({
        inline_data: {
          mime_type: img.mimeType || "image/jpeg",
          data: img.data,
        },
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
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const items: InventoryItem[] = (parsed.items || []).map((it: Record<string, unknown>, idx: number) => ({
      id: `gem-${Date.now()}-${idx}`,
      room: String(it.room || "Miscellaneous"),
      nameAr: String(it.nameAr || it.nameEn || "قطعة أثاث"),
      nameEn: String(it.nameEn || it.nameAr || "Item"),
      quantity: Math.max(1, Number(it.quantity || 1)),
      volumeM3: Number(Number(it.volumeM3 || 0.35).toFixed(2)),
      dismantleRequired: Boolean(it.dismantleRequired),
      fragile: Boolean(it.fragile),
      uncertain: Boolean(it.uncertain),
    }));
    return {
      items,
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const text = String(body.text || "").trim();
  const images = Array.isArray(body.images)
    ? (body.images as { mimeType: string; data: string; name?: string }[])
    : [];

  // 1. Try real Gemini Multimodal Vision / NLP if GEMINI_API_KEY is configured
  const geminiResult = await analyzeWithGemini(text, images);
  if (geminiResult && geminiResult.items.length > 0) {
    return NextResponse.json({
      source: "gemini",
      items: geminiResult.items,
      questions: geminiResult.questions,
    });
  }

  // 2. Bilingual Arabic + English smart parser (works immediately without API key)
  const items = parseTextHeuristically(text);

  // If user uploaded photos without text and Gemini key isn't set, create tagged photo-review items per uploaded photo
  if (items.length === 0 && images.length > 0) {
    images.forEach((img, idx) => {
      const cleanName = (img.name || `Photo ${idx + 1}`).replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      items.push({
        id: `photo-item-${Date.now()}-${idx}`,
        room: "Miscellaneous",
        nameAr: `محتويات الصورة ${idx + 1} (${cleanName})`,
        nameEn: `Items in Photo ${idx + 1} (${cleanName})`,
        quantity: 1,
        volumeM3: 0.75,
        uncertain: true,
      });
    });
  }

  const questions: { questionAr: string; questionEn: string }[] = [];
  if (items.some((i) => i.dismantleRequired)) {
    questions.push({
      questionAr: "بعض القطع التي ذكرتها تحتاج فك قبل التغليف — هل نضيف خدمة الفك؟",
      questionEn: "Some items you described require dismantling — should we include dismantling?",
    });
  }
  if (items.some((i) => i.fragile)) {
    questions.push({
      questionAr: "هل توجد قطع زجاجية أو شاشات تحتاج تغليفاً إضافياً ضد الكسر؟",
      questionEn: "Do any glass/TV items need reinforced fragile crating?",
    });
  }
  if (images.length > 0 && !process.env.GEMINI_API_KEY) {
    questions.push({
      questionAr: "تم إرفاق صورك للعرض! يمكنك تعديل أسماء القطع أو وصفها بصوتك لإتمام التسعير الدقيق فوراً.",
      questionEn: "Your photos are attached! You can also describe them by voice or text for instant item-by-item pricing.",
    });
  }

  return NextResponse.json({
    source: "bilingual_parser",
    items,
    questions,
  });
}
