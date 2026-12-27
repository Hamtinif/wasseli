import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const question = String(body.question || "").trim();
  const q = question.toLowerCase();
  const db = await readDb();

  // Grounded live queries against the actual operational database
  if (
    q.includes("جاهزة") ||
    q.includes("تطلع") ||
    q.includes("ready") ||
    q.includes("jordan")
  ) {
    const ready = db.shipments.filter(
      (s) =>
        (s.currentMilestone === "received_uae_warehouse" || s.currentMilestone === "packed_and_collected") &&
        !s.customsHold
    );
    const totalVol = ready.reduce((sum, s) => sum + s.volumeM3, 0).toFixed(1);
    return NextResponse.json({
      answerAr: `يوجد حالياً ${ready.length} شحنات جاهزة للتحميل إلى الأردن بدون تعليق جمركي، بإجمالي حجم ${totalVol} متر مكعب:`,
      answerEn: `There are currently ${ready.length} shipments cleared and ready to depart for Jordan, totaling ${totalVol} m³:`,
      records: ready.map((s) => ({
        label: `${s.ref} — ${s.senderName} (${s.volumeM3} m³ • ${s.destinationCity})`,
        href: `/track/${s.ref}`,
      })),
    });
  }

  if (
    q.includes("السواق") ||
    q.includes("تحصيل") ||
    q.includes("سلّم") ||
    q.includes("driver") ||
    q.includes("cash")
  ) {
    const holding = db.driverReconciliations.filter((d) => d.driverCashHeldJod > 0);
    const receivables = db.driverReconciliations.filter((d) => d.customerReceivableJod > 0);
    return NextResponse.json({
      answerAr: `ملخص مطابقة عهدة السائقين (بالدينار الأردني): ${holding
        .map((d) => `${d.driverName} لا يزال بحوزته ${d.driverCashHeldJod} دينار`)
        .join("، ") || "لا توجد عهدة نقدية متأخرة"}. كما توجد ذمم عملاء منفصلة: ${receivables
        .map((d) => `${d.customerReceivableJod} دينار على مسار ${d.driverName}`)
        .join("، ") || "لا يوجد"}.`,
      answerEn: `Driver cash reconciliation (JOD): ${holding
        .map((d) => `${d.driverName} still holds JOD ${d.driverCashHeldJod}`)
        .join(", ") || "No unremitted driver cash"}. Separate customer receivables: ${receivables
        .map((d) => `JOD ${d.customerReceivableJod} on ${d.driverName}'s route`)
        .join(", ") || "None"}.`,
      records: db.driverReconciliations.map((d) => ({
        label: `${d.driverName} (${d.zone}) — Held: JOD ${d.driverCashHeldJod} | Customer Receivable: JOD ${d.customerReceivableJod}`,
        href: "/driver",
      })),
    });
  }

  if (
    q.includes("ربح") ||
    q.includes("شاحنة") && (q.includes("أعلى") || q.includes("profit") || q.includes("highest"))
  ) {
    const sorted = [...db.trips].sort(
      (a, b) => b.totalRevenueAed - b.truckCostAed - (a.totalRevenueAed - a.truckCostAed)
    );
    const best = sorted[0];
    const profit = best.totalRevenueAed - best.truckCostAed;
    const margin = Math.round((profit / best.totalRevenueAed) * 100);
    return NextResponse.json({
      answerAr: `أعلى شاحنة ربحية هي الرحلة ${best.id} (بقيادة ${best.driverName}) بصافي مساهمة ${profit.toLocaleString()} درهم إماراتي (هامش ${margin}%) من إجمالي إيراد ${best.totalRevenueAed.toLocaleString()} درهم واستغلال ${Math.round(
        (best.allocatedM3 / best.capacityM3) * 100
      )}% من السعة.`,
      answerEn: `Top-performing truck is Trip ${best.id} (${best.driverName}) generating AED ${profit.toLocaleString()} contribution profit (${margin}% margin) on AED ${best.totalRevenueAed.toLocaleString()} revenue at ${Math.round(
        (best.allocatedM3 / best.capacityM3) * 100
      )}% utilization.`,
      records: sorted.map((t) => ({
        label: `${t.id} — Profit: AED ${(t.totalRevenueAed - t.truckCostAed).toLocaleString()} (${Math.round((t.allocatedM3 / t.capacityM3) * 100)}% full)`,
        href: "/warehouse",
      })),
    });
  }

  if (
    q.includes("أسبوع") ||
    q.includes("بالمستودع") ||
    q.includes("week") ||
    q.includes("aging") ||
    q.includes("idle")
  ) {
    const aged = db.shipments.filter((s) => s.daysInWarehouse >= 7);
    return NextResponse.json({
      answerAr: `هناك ${aged.length} شحنات مضى على وجودها في المستودع 7 أيام أو أكثر وتحتاج متابعة فورية:`,
      answerEn: `${aged.length} shipments have been sitting in the warehouse for 7+ days and need follow-up:`,
      records: aged.map((s) => ({
        label: `${s.ref} — ${s.daysInWarehouse} days (${s.senderName} • ${s.estimatedDeliveryWindow})`,
        href: `/track/${s.ref}`,
      })),
    });
  }

  if (
    q.includes("ضايل") ||
    q.includes("مساحة") ||
    q.includes("الجاي") ||
    q.includes("space") ||
    q.includes("capacity")
  ) {
    const nextTruck = db.trips.find((t) => t.status === "loading" || t.status === "planning") || db.trips[0];
    const remaining = Number((nextTruck.capacityM3 - nextTruck.allocatedM3).toFixed(1));
    const pct = Math.round((nextTruck.allocatedM3 / nextTruck.capacityM3) * 100);
    return NextResponse.json({
      answerAr: `الشاحنة القادمة قيد التحميل هي ${nextTruck.id} (تغادر ${nextTruck.departureDate}): المساحة المتبقية ${remaining} متر مكعب من أصل ${nextTruck.capacityM3} م³ (نسبة الامتلاء الحالية ${pct}%).`,
      answerEn: `Next loading truck is ${nextTruck.id} (departing ${nextTruck.departureDate}): ${remaining} m³ remaining out of ${nextTruck.capacityM3} m³ (${pct}% utilized).`,
      records: [
        {
          label: `${nextTruck.id} — ${nextTruck.allocatedM3}/${nextTruck.capacityM3} m³ (${remaining} m³ free)`,
          href: "/warehouse",
        },
      ],
    });
  }

  // Default executive snapshot answer
  const missingCount = db.shipments.reduce(
    (s, sh) => s + sh.packages.filter((p) => p.condition === "missing").length,
    0
  );
  const holdCount = db.shipments.filter((s) => s.customsHold).length;
  return NextResponse.json({
    answerAr: `ملخص مباشر من قاعدة بيانات وصلّي: لديك ${db.shipments.length} شحنات نشطة مفصّلة، ${db.quotes.filter((x) => x.status === "sent" || x.status === "pending_review").length} عروض أسعار بانتظار الاعتماد، ${holdCount} شحنة عليها تعليق جمركي، و${missingCount} طرد مفقود قيد التحقيق.`,
    answerEn: `Live Wasseli snapshot: ${db.shipments.length} active tracked shipments, ${db.quotes.filter((x) => x.status === "sent" || x.status === "pending_review").length} pending quotations, ${holdCount} customs hold, and ${missingCount} missing package under active investigation.`,
    records: db.shipments.slice(0, 4).map((s) => ({
      label: `${s.ref} — ${s.originEmirate} → ${s.destinationCity} (${s.currentMilestone})`,
      href: `/track/${s.ref}`,
    })),
  });
}
