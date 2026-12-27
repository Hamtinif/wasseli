import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";
import { InventoryItem, Quotation, ShipmentCategory } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Never invent fake items if the customer submitted 0 structured items (e.g. photo/voice-only inquiry)
  const items: InventoryItem[] = Array.isArray(body.items) ? body.items : [];

  const totalVolumeM3 = Number(
    items
      .reduce((sum, item) => sum + Number(item.volumeM3 || 0) * Number(item.quantity || 1), 0)
      .toFixed(2)
  );

  const hasItems = items.length > 0 && totalVolumeM3 > 0;
  const needsDismantle = hasItems && items.some((i) => i.dismantleRequired);

  const transportationAed = hasItems ? Math.max(250, Math.round(totalVolumeM3 * 265)) : 0;
  const packingAed = hasItems && body.includePacking !== false ? Math.max(100, Math.round(totalVolumeM3 * 60)) : 0;
  const dismantlingAed = needsDismantle ? 200 : 0;
  const jordanDeliveryAed = hasItems ? (body.destinationCity === "Amman" ? 250 : 320) : 0;
  const totalAed = transportationAed + packingAed + dismantlingAed + jordanDeliveryAed;
  const totalJod = Math.round(totalAed * 0.193);

  const aiQuestions: { questionAr: string; questionEn: string; answer?: string }[] = [];
  if (items.some((i) => i.nameEn.toLowerCase().includes("chair"))) {
    aiQuestions.push({
      questionAr: "تم رصد كراسي سفرة في القائمة. هل توجد كراسي إضافية خارج الصور؟",
      questionEn: "Dining chairs detected. Are there any additional chairs outside the photographs?",
    });
  }
  if (needsDismantle) {
    aiQuestions.push({
      questionAr: "بعض قطع الأثاث تحتاج فكاً قبل التغليف. هل ترغب بتفعيل خدمة الفك والتركيب؟",
      questionEn: "Some furniture items require dismantling. Would you like dismantling & reassembly included?",
    });
  }
  aiQuestions.push({
    questionAr: "هل يتوفر مصعد خدمة في موقع الاستلام بالإمارات؟",
    questionEn: "Is a service elevator available at the UAE pickup location?",
  });

  const created = await mutateDb((db) => {
    const seq = db.nextQuoteSeq++;
    const quote: Quotation = {
      id: `QT-${String(seq).padStart(4, "0")}`,
      createdAt: new Date().toISOString(),
      category: (body.category || "individual_furniture") as ShipmentCategory,
      originEmirate: body.originEmirate || "Dubai",
      pickupAddress: body.pickupAddress || "Dubai",
      destinationCity: body.destinationCity || "Amman",
      preferredDate: body.preferredDate || "2027-01-03",
      senderName: body.senderName || "عميل وصلّي / Wasseli Customer",
      senderPhone: body.senderPhone || "+971500000000",
      recipientName: body.recipientName || body.senderName || "المستلم في الأردن",
      recipientPhone: body.recipientPhone || "+962790000000",
      deliveryAddress: body.deliveryAddress || "",
      submissionMethods: Array.isArray(body.submissionMethods) ? body.submissionMethods : ["custom_items"],
      items,
      totalVolumeM3,
      aiQuestions,
      pricing: {
        transportationAed,
        packingAed,
        dismantlingAed,
        jordanDeliveryAed,
        totalAed,
        totalJod,
      },
      validUntil: "2027-01-10",
      estimatedWindow: `5–7 أيام عمل (${body.originEmirate || "Dubai"} ← ${body.destinationCity || "Amman"})`,
      status: hasItems ? "sent" : "pending_review",
      notes: body.notes || "",
    };

    db.quotes.unshift(quote);
    db.whatsappLogs.unshift({
      id: `WA-${Date.now()}`,
      timestamp: new Date().toISOString(),
      recipientPhone: quote.senderPhone,
      recipientName: quote.senderName,
      eventAr: hasItems
        ? `إرسال رابط عرض السعر الرقمي ${quote.id}`
        : `استلام طلب تسعير بالصور/الصوت ${quote.id}`,
      eventEn: hasItems
        ? `Sent digital quotation link ${quote.id}`
        : `Received media/voice quote request ${quote.id}`,
      messagePreview: hasItems
        ? `مرحباً ${quote.senderName}، عرض السعر المبدئي لشحنتك (${quote.totalVolumeM3} m³) جاهز بقيمة ${quote.pricing.totalAed} درهم إماراتي.`
        : `مرحباً ${quote.senderName}، استلمنا صورك/تسجيلك الصوتي لطلب ${quote.id} وسيصلك عرض السعر النهائي خلال دقائق.`,
    });
    return quote;
  });

  return NextResponse.json(created, { status: 201 });
}
