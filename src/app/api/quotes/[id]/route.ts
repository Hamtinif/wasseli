import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
import { PackageItem, Shipment } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await readDb();
  const quote = db.quotes.find((q) => q.id.toLowerCase() === id.toLowerCase());
  if (!quote) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }
  return NextResponse.json(quote);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const action = body.action as "accept" | "reject" | "request_changes" | undefined;

  const result = await mutateDb((db) => {
    const quote = db.quotes.find((q) => q.id.toLowerCase() === id.toLowerCase());
    if (!quote) return null;

    if (action === "reject") {
      quote.status = "rejected";
      return { quote };
    }
    if (action === "request_changes") {
      quote.status = "revision_requested";
      quote.notes = body.notes || quote.notes;
      return { quote };
    }

    if (action === "accept") {
      if (quote.shipmentRef) {
        const existing = db.shipments.find((s) => s.ref === quote.shipmentRef);
        return { quote, shipment: existing };
      }

      const seq = db.nextShipmentSeq++;
      const shortNo = String(seq);
      const ref = `AE-JO-${String(seq).padStart(7, "0")}`;
      quote.status = "accepted";
      quote.shipmentRef = ref;

      const totalPkgs = Math.max(1, quote.items.reduce((sum, i) => sum + Math.max(1, i.quantity), 0));
      const packages: PackageItem[] = [];
      let pkgSeq = 1;
      for (const item of quote.items) {
        const count = Math.max(1, item.quantity);
        for (let k = 0; k < count; k++) {
          packages.push({
            id: `${shortNo}-${String(pkgSeq).padStart(3, "0")}`,
            shipmentRef: ref,
            sequence: pkgSeq,
            totalInShipment: totalPkgs,
            descriptionAr: count > 1 ? `${item.nameAr} (${k + 1}/${count})` : item.nameAr,
            descriptionEn: count > 1 ? `${item.nameEn} (${k + 1}/${count})` : item.nameEn,
            roomAr: item.room,
            roomEn: item.room,
            fragile: Boolean(item.fragile),
            warehouseLocation: "DXB-A01",
            condition: "ok",
            scannedAtUaeWarehouse: false,
            scannedAtAmmanWarehouse: false,
            delivered: false,
            lastScanAt: new Date().toISOString(),
            lastScanBy: "Auto-generated on Quote Acceptance",
          });
          pkgSeq++;
        }
      }

      const shipment: Shipment = {
        ref,
        shortNo,
        quoteId: quote.id,
        createdAt: new Date().toISOString(),
        daysInWarehouse: 0,
        intakeMethod: quote.category === "retail_purchases" ? "retailer_delivery" : "home_collection",
        classification:
          quote.category === "commercial"
            ? "commercial"
            : quote.category === "retail_purchases"
            ? "new_retail"
            : "used_household",
        originEmirate: quote.originEmirate,
        destinationCity: quote.destinationCity,
        senderName: quote.senderName,
        senderPhone: quote.senderPhone,
        recipientName: quote.recipientName,
        recipientPhone: quote.recipientPhone,
        currentMilestone: "collection_scheduled",
        estimatedDeliveryWindow: quote.estimatedWindow,
        volumeM3: quote.totalVolumeM3,
        weightKg: Math.round(quote.totalVolumeM3 * 70),
        customsHold: false,
        customsStatus: "not_started",
        exemptionEligible: quote.category === "entire_household" || quote.category === "individual_furniture",
        customsDocs: [
          { id: `doc-${seq}-1`, typeAr: "الهوية وجواز السفر", typeEn: "Customer ID & Passport", status: "pending" },
          { id: `doc-${seq}-2`, typeAr: "قائمة التعبئة التفصيلية", typeEn: "Detailed Packing List", status: "verified", referenceNo: `PL-${shortNo}` },
        ],
        parentUnits: [],
        packages,
        financials: {
          quoteRevenueAed: quote.pricing.totalAed,
          extraServicesAed: 0,
          paidAed: Math.round(quote.pricing.totalAed * 0.3),
          codRemainingJod: Math.round(quote.pricing.totalAed * 0.7 * 0.193),
          exchangeRateAedToJod: 0.193,
          costsAed: {
            packingContractor: Math.round(quote.pricing.packingAed * 0.75),
            uaeCollection: 150,
            allocatedTruck: Math.round(quote.totalVolumeM3 * 110),
            clearanceHandling: 150,
            jordanDelivery: Math.round(quote.pricing.jordanDeliveryAed * 0.8),
          },
        },
        jordanLocation: {
          confirmed: Boolean(quote.deliveryAddress),
          area: quote.destinationCity,
          buildingDetails: quote.deliveryAddress || "",
          floor: "",
          hasElevator: true,
          preferredWindow: "2:00 PM – 5:00 PM",
        },
        custodyHistory: [
          {
            id: `ce-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: quote.senderName,
            role: "Customer",
            actionAr: `اعتماد عرض السعر ${quote.id} وإنشاء الشحنة ${ref} تلقائياً`,
            actionEn: `Accepted quotation ${quote.id} and auto-created shipment ${ref}`,
            location: quote.originEmirate,
          },
        ],
      };

      db.shipments.unshift(shipment);
      db.packingJobs.unshift({
        id: `PK-${seq}`,
        shipmentRef: ref,
        partnerName: "شركة النور للتغليف / Al-Noor Packing",
        locationArea: `${quote.originEmirate} — ${quote.preferredDate}`,
        scheduledTime: "10:00 AM",
        customerName: quote.senderName,
        customerPhone: quote.senderPhone,
        status: "assigned",
        completedSteps: [],
        damageNotes: "",
        customerSigned: false,
        contractorRateAed: shipment.financials.costsAed.packingContractor || 300,
      });

      db.whatsappLogs.unshift({
        id: `WA-${Date.now()}`,
        timestamp: new Date().toISOString(),
        recipientPhone: quote.senderPhone,
        recipientName: quote.senderName,
        shipmentRef: ref,
        eventAr: `تأكيد الشحنة ${ref} وجدولة الاستلام`,
        eventEn: `Shipment ${ref} confirmed & collection scheduled`,
        messagePreview: `تم اعتماد عرض السعر! رقم شحنتك الفريد هو ${ref} ويمكنك تتبعها مباشرة عبر بوابة وصلّي.`,
      });

      return { quote, shipment };
    }

    return { quote };
  });

  if (!result) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}
