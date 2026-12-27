import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";
import { PackageItem, RetailerIncoming, Shipment } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const mode = body.mode as "office_dropoff" | "retailer_delivery";

  const created = await mutateDb((db) => {
    const seq = db.nextShipmentSeq++;
    const shortNo = String(seq);
    const ref = `AE-JO-${String(seq).padStart(7, "0")}`;

    if (mode === "retailer_delivery") {
      const items = (body.items || [
        { nameAr: "كنبة صالة", nameEn: "Sofa", expectedQty: 1 },
        { nameAr: "طاولة قهوة", nameEn: "Coffee Table", expectedQty: 1 },
      ]).map((it: { nameAr: string; nameEn: string; expectedQty: number }, idx: number) => ({
        id: `ri-${seq}-${idx + 1}`,
        nameAr: it.nameAr,
        nameEn: it.nameEn,
        expectedQty: Number(it.expectedQty || 1),
        receivedQty: 0,
      }));

      const totalPkgs = items.reduce((s: number, i: { expectedQty: number }) => s + i.expectedQty, 0);
      const packages: PackageItem[] = Array.from({ length: totalPkgs }, (_, idx) => ({
        id: `${shortNo}-${String(idx + 1).padStart(3, "0")}`,
        shipmentRef: ref,
        sequence: idx + 1,
        totalInShipment: totalPkgs,
        descriptionAr: `طرد متجر ${body.retailerName || "Retailer"} #${idx + 1}`,
        descriptionEn: `${body.retailerName || "Retailer"} Parcel #${idx + 1}`,
        roomAr: "مشتريات جديدة",
        roomEn: "New Retail",
        fragile: false,
        warehouseLocation: "DXB-A01",
        condition: "ok",
        scannedAtUaeWarehouse: false,
        scannedAtAmmanWarehouse: false,
        delivered: false,
        lastScanAt: new Date().toISOString(),
        lastScanBy: "Awaiting Retailer Arrival",
      }));

      const shipment: Shipment = {
        ref,
        shortNo,
        createdAt: new Date().toISOString(),
        daysInWarehouse: 0,
        intakeMethod: "retailer_delivery",
        classification: "new_retail",
        originEmirate: "Dubai",
        destinationCity: body.destinationCity || "Amman",
        senderName: `${body.retailerName || "Retailer"} — ${body.customerName || "Customer"}`,
        senderPhone: body.customerPhone || "+971500000000",
        recipientName: body.customerName || "Customer",
        recipientPhone: body.customerPhone || "+962790000000",
        currentMilestone: "collection_scheduled",
        estimatedDeliveryWindow: "5–7 أيام بعد استلام المستودع",
        volumeM3: Number((totalPkgs * 0.65).toFixed(2)),
        weightKg: totalPkgs * 35,
        customsHold: false,
        customsStatus: "not_started",
        exemptionEligible: false,
        customsDocs: [
          { id: `d-${seq}-1`, typeAr: "فاتورة المتجر", typeEn: "Retailer Invoice", status: "pending" },
        ],
        parentUnits: [],
        packages,
        financials: {
          quoteRevenueAed: Math.max(600, totalPkgs * 280),
          extraServicesAed: 0,
          paidAed: 0,
          codRemainingJod: Math.round(Math.max(600, totalPkgs * 280) * 0.193),
          exchangeRateAedToJod: 0.193,
          costsAed: {
            packingContractor: 0,
            uaeCollection: 0,
            allocatedTruck: Math.round(totalPkgs * 95),
            clearanceHandling: 180,
            jordanDelivery: 240,
          },
        },
        jordanLocation: {
          confirmed: false,
          area: body.destinationCity || "Amman",
          buildingDetails: "",
          floor: "",
          hasElevator: true,
          preferredWindow: "10:00 AM – 2:00 PM",
        },
        custodyHistory: [
          {
            id: `ce-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: body.customerName || "Customer",
            role: "Customer",
            actionAr: `إنشاء مرجع تسليم متجر RET-${shortNo} لـ ${body.retailerName}`,
            actionEn: `Created retailer delivery ref RET-${shortNo} for ${body.retailerName}`,
            location: "Wasseli Retailer Portal",
          },
        ],
      };

      const incoming: RetailerIncoming = {
        id: `RD-${seq}`,
        deliveryRef: `RET-${shortNo}`,
        shipmentRef: ref,
        retailerName: body.retailerName || "Home Centre",
        customerName: body.customerName || "Customer",
        customerPhone: body.customerPhone || "+962790000000",
        warehouseAddress: "Wasseli Hub — Al Quoz Industrial 3, Gate 4, Dubai",
        receivingHours: "Sat–Thu • 8:00 AM – 6:00 PM",
        status: "awaiting_arrival",
        items,
      };

      db.shipments.unshift(shipment);
      db.retailerDeliveries.unshift(incoming);
      return { shipment, incoming };
    }

    // Walk-in Office Quick Shipment (<2 minutes workflow)
    const count = Math.max(1, Number(body.packageCount || 2));
    const weightKg = Math.max(5, Number(body.weightKg || 35));
    const volumeM3 = Number(Math.max(0.25, Number(body.volumeM3 || count * 0.25)).toFixed(2));
    const totalAed = Number(body.priceAed || Math.max(250, Math.round(weightKg * 8 + count * 75)));
    const paidNow = body.paymentStatus === "paid";

    const packages: PackageItem[] = Array.from({ length: count }, (_, idx) => ({
      id: `${shortNo}-${String(idx + 1).padStart(3, "0")}`,
      shipmentRef: ref,
      sequence: idx + 1,
      totalInShipment: count,
      descriptionAr: body.description || `طرد تسليم مكتبي #${idx + 1}`,
      descriptionEn: body.description || `Office Drop-off Package #${idx + 1}`,
      roomAr: "تسليم مكتبي",
      roomEn: "Walk-in",
      fragile: Boolean(body.fragile),
      warehouseLocation: "DXB-B01",
      condition: "ok",
      scannedAtUaeWarehouse: true,
      scannedAtAmmanWarehouse: false,
      delivered: false,
      lastScanAt: new Date().toISOString(),
      lastScanBy: "UAE Office Reception",
    }));

    const shipment: Shipment = {
      ref,
      shortNo,
      createdAt: new Date().toISOString(),
      daysInWarehouse: 0,
      intakeMethod: "office_dropoff",
      classification: "used_household",
      originEmirate: body.originEmirate || "Dubai",
      destinationCity: body.destinationCity || "Amman",
      senderName: body.senderName || "عميل مكتب دبي",
      senderPhone: body.senderPhone || "+971500000000",
      recipientName: body.recipientName || body.senderName || "المستلم",
      recipientPhone: body.recipientPhone || body.senderPhone || "+962790000000",
      currentMilestone: "received_uae_warehouse",
      estimatedDeliveryWindow: "5–6 أيام عمل (الشاحنة القادمة)",
      volumeM3,
      weightKg,
      customsHold: false,
      customsStatus: "not_started",
      exemptionEligible: true,
      customsDocs: [
        { id: `d-${seq}-1`, typeAr: "الهوية وجواز السفر", typeEn: "Customer ID", status: "verified" },
      ],
      parentUnits: [],
      packages,
      financials: {
        quoteRevenueAed: totalAed,
        extraServicesAed: 0,
        paidAed: paidNow ? totalAed : 0,
        codRemainingJod: paidNow ? 0 : Math.round(totalAed * 0.193),
        exchangeRateAedToJod: 0.193,
        costsAed: {
          packingContractor: 0,
          uaeCollection: 0,
          allocatedTruck: Math.round(volumeM3 * 110),
          clearanceHandling: 45,
          jordanDelivery: 90,
        },
      },
      jordanLocation: {
        confirmed: false,
        area: body.destinationCity || "Amman",
        buildingDetails: "",
        floor: "",
        hasElevator: true,
        preferredWindow: "2:00 PM – 6:00 PM",
      },
      custodyHistory: [
        {
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: "UAE Reception",
          role: "Reception",
          actionAr: `شحنة سريعة بالمكتب (${count} طرود، ${weightKg} كغم) — جاهزة في DXB-B01`,
          actionEn: `Quick office shipment (${count} pkgs, ${weightKg} kg) — stored in DXB-B01`,
          location: "Dubai Al Quoz Office",
        },
      ],
    };

    db.shipments.unshift(shipment);
    db.whatsappLogs.unshift({
      id: `WA-${Date.now()}`,
      timestamp: new Date().toISOString(),
      recipientPhone: shipment.senderPhone,
      recipientName: shipment.senderName,
      shipmentRef: ref,
      eventAr: `إيصال رقمي ورابط تتبع ${ref}`,
      eventEn: `Digital receipt & tracking link ${ref}`,
      messagePreview: `تم استلام ${count} طرود في مكتب وصلّي دبي. رقم الشحنة: ${ref}. المبلغ: ${totalAed} درهم (${paidNow ? "مدفوع" : "مستحق عند التسليم"}).`,
    });

    return { shipment };
  });

  return NextResponse.json(created, { status: 201 });
}
