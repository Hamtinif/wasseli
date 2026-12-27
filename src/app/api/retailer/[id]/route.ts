import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  const updated = await mutateDb((db) => {
    const rec = db.retailerDeliveries.find((r) => r.id === id || r.deliveryRef === id);
    if (!rec) return null;

    if (Array.isArray(body.items)) {
      for (const incomingItem of body.items) {
        const target = rec.items.find((i) => i.id === incomingItem.id);
        if (target) {
          target.receivedQty = Math.max(0, Number(incomingItem.receivedQty));
        }
      }
    }

    const shortages = rec.items.filter((i) => i.receivedQty < i.expectedQty);
    if (shortages.length > 0) {
      rec.status = "discrepancy_reported";
      const summary = shortages
        .map((s) => `${s.nameEn}: ${s.receivedQty}/${s.expectedQty}`)
        .join(", ");
      rec.discrepancyNote = `تقرير نقص تلقائي (${summary}) — تم إرسال تنبيه واتساب للعميل.`;
      db.whatsappLogs.unshift({
        id: `WA-${Date.now()}`,
        timestamp: new Date().toISOString(),
        recipientPhone: rec.customerPhone,
        recipientName: rec.customerName,
        shipmentRef: rec.shipmentRef,
        eventAr: `تقرير نقص تسليم متجر ${rec.retailerName}`,
        eventEn: `Retailer discrepancy report (${rec.retailerName})`,
        messagePreview: `تنبيه مطابقة مستودع دبي لمرجع ${rec.deliveryRef}: ${summary}.`,
      });
    } else {
      rec.status = "received_complete";
      rec.discrepancyNote = "";
      const shipment = db.shipments.find((s) => s.ref === rec.shipmentRef);
      if (shipment) {
        shipment.currentMilestone = "received_uae_warehouse";
        shipment.packages.forEach((p) => {
          p.scannedAtUaeWarehouse = true;
          p.warehouseLocation = "DXB-B01";
        });
      }
    }

    return rec;
  });

  if (!updated) {
    return NextResponse.json({ error: "Retailer delivery not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}
