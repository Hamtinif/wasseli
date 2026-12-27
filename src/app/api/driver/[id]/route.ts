import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  const updated = await mutateDb((db) => {
    const stop = db.driverStops.find((s) => s.id === id);
    if (!stop) return null;

    if (body.action === "scan_package") {
      const pkgId = String(body.packageId);
      if (!stop.scannedPackageIds.includes(pkgId)) {
        stop.scannedPackageIds.push(pkgId);
      }
      if (stop.status === "pending") stop.status = "en_route";
    }

    if (body.action === "complete_delivery") {
      const collected = Number(body.codCollectedJod ?? stop.codExpectedJod);
      stop.codCollectedJod = collected;
      stop.signatureCaptured = true;
      stop.podNotes = String(body.podNotes || "تم التسليم مع التحقق بالرمز والتوقيع الرقمي.");
      stop.completedAt = new Date().toISOString();
      const allScanned = stop.scannedPackageIds.length >= stop.packageIds.length;
      stop.status = allScanned ? "completed" : "partial";

      // Update shipment milestone & packages
      const shipment = db.shipments.find((s) => s.ref === stop.shipmentRef);
      if (shipment) {
        shipment.currentMilestone = allScanned ? "delivered" : "out_for_delivery";
        shipment.financials.codRemainingJod = Math.max(0, stop.codExpectedJod - collected);
        shipment.packages.forEach((p) => {
          if (stop.scannedPackageIds.includes(p.id)) {
            p.delivered = true;
            p.lastScanAt = new Date().toISOString();
            p.lastScanBy = `${stop.driverName} (POD)`;
          }
        });
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: stop.driverName,
          role: "Last-Mile Driver",
          actionAr: `إغلاق التسليم (${stop.scannedPackageIds.length}/${stop.packageIds.length} طرود) وتحصيل ${collected} دينار أردني`,
          actionEn: `Closed delivery (${stop.scannedPackageIds.length}/${stop.packageIds.length} pkgs) and collected JOD ${collected}`,
          location: stop.zone,
        });
      }

      // Sync driver cash reconciliation separately from customer receivables
      const recon = db.driverReconciliations.find((r) => r.driverName === stop.driverName);
      if (recon) {
        recon.expectedJod += stop.codExpectedJod;
        recon.collectedJod += collected;
        recon.driverCashHeldJod = recon.collectedJod - recon.handedOverJod;
        recon.customerReceivableJod = Math.max(0, recon.expectedJod - recon.collectedJod);
      }

      db.whatsappLogs.unshift({
        id: `WA-${Date.now()}`,
        timestamp: new Date().toISOString(),
        recipientPhone: stop.customerPhone,
        recipientName: stop.customerName,
        shipmentRef: stop.shipmentRef,
        eventAr: `إيصال التسليم النهائي ${stop.shipmentRef}`,
        eventEn: `Final Delivery Receipt ${stop.shipmentRef}`,
        messagePreview: `شكراً لاختيارك وصلّي من أربيلا! تم تسليم شحنتك ${stop.shipmentRef} بنجاح (${stop.scannedPackageIds.length}/${stop.packageIds.length} طرود) وتأكيد دفع ${collected} دينار أردني.`,
      });
    }

    return stop;
  });

  if (!updated) {
    return NextResponse.json({ error: "Driver stop not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}
