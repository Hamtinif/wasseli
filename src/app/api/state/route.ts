import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET() {
  const db = await readDb();

  // Compute live owner KPIs directly from database records
  const shipmentRevenue = db.shipments.reduce(
    (sum, s) => sum + s.financials.quoteRevenueAed + s.financials.extraServicesAed,
    0
  );
  const shipmentCosts = db.shipments.reduce((sum, s) => {
    const c = s.financials.costsAed;
    return (
      sum +
      c.packingContractor +
      c.uaeCollection +
      c.allocatedTruck +
      c.clearanceHandling +
      c.jordanDelivery
    );
  }, 0);

  const missingPackages = db.shipments.reduce(
    (sum, s) => sum + s.packages.filter((p) => p.condition === "missing").length,
    0
  );
  const outstandingAed = db.shipments.reduce(
    (sum, s) =>
      sum +
      Math.max(
        0,
        s.financials.quoteRevenueAed + s.financials.extraServicesAed - s.financials.paidAed
      ),
    0
  );

  return NextResponse.json({
    ...db,
    kpis: {
      // Combine active monthly baseline + live created records
      monthlyRevenueAed: 472950 + shipmentRevenue,
      monthlyProfitAed: 137200 + (shipmentRevenue - shipmentCosts),
      activeShipments: 179 + db.shipments.length,
      pendingQuotations: db.quotes.filter((q) => q.status === "pending_review" || q.status === "sent").length,
      trucksInTransit: db.trips.filter((t) => t.status === "in_transit" || t.status === "customs").length,
      uaeWarehouseUtilizationPct: 78,
      outstandingPaymentsAed: 59800 + outstandingAed,
      missingPackages,
      openComplaints: 6 + missingPackages,
      onTimeDeliveryPct: 94,
    },
  });
}
