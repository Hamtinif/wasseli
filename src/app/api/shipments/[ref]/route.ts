import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const db = await readDb();
  const q = ref.trim().toLowerCase();
  const shipment = db.shipments.find(
    (s) =>
      s.ref.toLowerCase() === q ||
      s.shortNo.toLowerCase() === q ||
      s.senderPhone.replace(/\s+/g, "").includes(q) ||
      s.recipientPhone.replace(/\s+/g, "").includes(q)
  );
  if (!shipment) {
    return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
  }
  return NextResponse.json(shipment);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const body = await req.json();

  const updated = await mutateDb((db) => {
    const shipment = db.shipments.find(
      (s) => s.ref.toLowerCase() === ref.toLowerCase() || s.shortNo === ref
    );
    if (!shipment) return null;

    if (body.action === "confirm_jordan_location") {
      shipment.jordanLocation = {
        ...shipment.jordanLocation,
        confirmed: true,
        area: body.area || shipment.jordanLocation.area,
        buildingDetails: body.buildingDetails || shipment.jordanLocation.buildingDetails,
        floor: body.floor || shipment.jordanLocation.floor,
        hasElevator: Boolean(body.hasElevator),
        preferredWindow: body.preferredWindow || shipment.jordanLocation.preferredWindow,
        alternateRecipient: body.alternateRecipient || "",
        gpsLat: Number(body.gpsLat || 31.9539),
        gpsLng: Number(body.gpsLng || 35.9106),
        confirmedAt: new Date().toISOString(),
      };
      shipment.custodyHistory.unshift({
        id: `ce-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: shipment.recipientName,
        role: "Recipient",
        actionAr: `تأكيد موقع التسليم في الأردن (${shipment.jordanLocation.area}) ووقت الاستلام ${shipment.jordanLocation.preferredWindow}`,
        actionEn: `Confirmed Jordan delivery location (${shipment.jordanLocation.area}) & window ${shipment.jordanLocation.preferredWindow}`,
        location: shipment.jordanLocation.area,
      });
    }

    if (body.action === "update_customs") {
      shipment.customsHold = Boolean(body.customsHold);
      if (body.customsStatus) shipment.customsStatus = body.customsStatus;
      if (body.verifyDocId) {
        const doc = shipment.customsDocs.find((d) => d.id === body.verifyDocId);
        if (doc) doc.status = "verified";
      }
      if (!shipment.customsHold && shipment.customsStatus === "cleared") {
        shipment.currentMilestone = "amman_warehouse";
      }
      shipment.custodyHistory.unshift({
        id: `ce-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: "Customs Broker Portal",
        role: "Broker",
        actionAr: shipment.customsHold
          ? "وضع الشحنة قيد المراجعة الجمركية"
          : `تحديث حالة التخليص الجمركي: ${shipment.customsStatus}`,
        actionEn: shipment.customsHold
          ? "Shipment placed on customs hold"
          : `Updated customs status: ${shipment.customsStatus}`,
        location: "Border / Broker Portal",
      });
    }

    if (body.action === "add_child_package") {
      const nextSeq = shipment.packages.length + 1;
      shipment.packages.forEach((p) => {
        p.totalInShipment = nextSeq;
      });
      shipment.packages.push({
        id: `${shipment.shortNo}-${String(nextSeq).padStart(3, "0")}`,
        shipmentRef: shipment.ref,
        sequence: nextSeq,
        totalInShipment: nextSeq,
        descriptionAr: body.descriptionAr || "قطعة خشبية مفكوكة",
        descriptionEn: body.descriptionEn || "Dismantled wooden panel",
        roomAr: body.roomAr || "غرفة النوم الرئيسية",
        roomEn: body.roomEn || "Master Bedroom",
        parentUnitId: body.parentUnitId || undefined,
        fragile: Boolean(body.fragile),
        handlingNoteAr: body.handlingNoteAr || "",
        handlingNoteEn: body.handlingNoteEn || "",
        warehouseLocation: "DXB-A01",
        condition: body.unverified ? "unverified" : "ok",
        scannedAtUaeWarehouse: false,
        scannedAtAmmanWarehouse: false,
        delivered: false,
        lastScanAt: new Date().toISOString(),
        lastScanBy: "Packing Crew",
      });
    }

    return shipment;
  });

  if (!updated) {
    return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}
