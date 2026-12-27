import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  const updated = await mutateDb((db) => {
    const job = db.packingJobs.find((j) => j.id === id);
    if (!job) return null;

    if (body.action === "toggle_step") {
      const step = Number(body.step);
      if (job.completedSteps.includes(step)) {
        job.completedSteps = job.completedSteps.filter((s) => s !== step);
      } else {
        job.completedSteps = [...job.completedSteps, step].sort((a, b) => a - b);
      }
      if (job.completedSteps.length > 0 && job.status === "assigned") {
        job.status = "in_progress";
      }
    }

    if (body.action === "save_damage") {
      job.damageNotes = String(body.damageNotes || "");
    }

    if (body.action === "request_extra_charge") {
      job.extraChargeRequest = {
        reason: String(body.reason || "Extra furniture items added at pickup"),
        amountAed: Number(body.amountAed || 150),
        approvedByCustomer: false,
      };
    }

    if (body.action === "approve_extra_charge" && job.extraChargeRequest) {
      job.extraChargeRequest.approvedByCustomer = true;
      const shipment = db.shipments.find((s) => s.ref === job.shipmentRef);
      if (shipment) {
        shipment.financials.extraServicesAed += job.extraChargeRequest.amountAed;
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: job.customerName,
          role: "Customer",
          actionAr: `موافقة رقمية على إضافة ${job.extraChargeRequest.amountAed} درهم (${job.extraChargeRequest.reason})`,
          actionEn: `Digitally approved extra charge AED ${job.extraChargeRequest.amountAed} (${job.extraChargeRequest.reason})`,
          location: job.locationArea,
        });
      }
    }

    if (body.action === "sign_and_transfer") {
      job.customerSigned = true;
      job.status = "transferred_to_warehouse";
      job.completedSteps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      const shipment = db.shipments.find((s) => s.ref === job.shipmentRef);
      if (shipment) {
        shipment.currentMilestone = "packed_and_collected";
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: job.partnerName,
          role: "Packing Partner",
          actionAr: "توقيع العميل الرقمي وتحويل الشحنة إلى مستودع الإمارات",
          actionEn: "Customer digitally signed and shipment transferred to UAE warehouse",
          location: job.locationArea,
        });
      }
    }

    return job;
  });

  if (!updated) {
    return NextResponse.json({ error: "Packing job not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}
