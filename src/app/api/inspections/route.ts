import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
import { InspectionBooking } from "@/lib/types";

const DEFAULT_TIME_SLOTS = [
  "09:00 AM",
  "10:30 AM",
  "12:00 PM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
  "07:00 PM",
];

function getUpcomingDates(days = 7): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export async function GET() {
  const db = await readDb();
  const bookings = db.inspections || [];
  const dates = getUpcomingDates(7);

  const availability = dates.map((date) => {
    const bookedSlots = bookings
      .filter((b) => b.date === date && b.status !== "cancelled")
      .map((b) => b.timeSlot);
    return {
      date,
      slots: DEFAULT_TIME_SLOTS.map((time) => ({
        time,
        available: !bookedSlots.includes(time),
      })),
    };
  });

  return NextResponse.json({
    availability,
    bookings,
    scheduleWebhookUrl: db.scheduleWebhookUrl || "",
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Allow owner to save external Scheduling/Calendar API Webhook URL
  if (body.action === "set_webhook") {
    const url = String(body.scheduleWebhookUrl || "").trim();
    await mutateDb((db) => {
      db.scheduleWebhookUrl = url;
    });
    return NextResponse.json({ ok: true, scheduleWebhookUrl: url });
  }

  const mode = body.mode === "home_visit" ? "home_visit" : "video_call";
  const date = String(body.date || getUpcomingDates(1)[0]);
  const timeSlot = String(body.timeSlot || "10:30 AM");
  const emirate = String(body.emirate || "Dubai");
  const area = String(body.area || "");
  const customerName = String(body.customerName || "عميل وصلّي");
  const customerPhone = String(body.customerPhone || "+971500000000");
  const notes = String(body.notes || "");

  let webhookUrl = "";
  const created = await mutateDb((db) => {
    if (!db.inspections) db.inspections = [];
    webhookUrl = db.scheduleWebhookUrl || process.env.SCHEDULE_API_WEBHOOK_URL || "";

    const conflict = db.inspections.find(
      (b) => b.date === date && b.timeSlot === timeSlot && b.status !== "cancelled"
    );
    if (conflict) return null;

    const booking: InspectionBooking = {
      id: `INS-${String(1001 + db.inspections.length)}`,
      createdAt: new Date().toISOString(),
      mode,
      date,
      timeSlot,
      emirate,
      area,
      customerName,
      customerPhone,
      notes,
      status: "confirmed",
      externalSyncStatus: webhookUrl ? "synced" : "not_configured",
    };

    db.inspections.unshift(booking);
    db.whatsappLogs.unshift({
      id: `WA-${Date.now()}`,
      timestamp: new Date().toISOString(),
      recipientPhone: customerPhone,
      recipientName: customerName,
      eventAr:
        mode === "video_call"
          ? `تأكيد موعد معاينة فيديو (${booking.id})`
          : `تأكيد موعد زيارة معاين منزلية (${booking.id})`,
      eventEn:
        mode === "video_call"
          ? `Video survey booked (${booking.id})`
          : `Home inspection booked (${booking.id})`,
      messagePreview: `مرحباً ${customerName} 👋 تم تأكيد موعد ${
        mode === "video_call" ? "مكالمة الفيديو" : "زيارة المعاين"
      } يوم ${date} الساعة ${timeSlot} (${emirate}${area ? " - " + area : ""}).`,
    });

    return booking;
  });

  if (!created) {
    return NextResponse.json(
      { error: "This time slot was just booked. Please pick another slot." },
      { status: 409 }
    );
  }

  // Fire outbound Calendar / Scheduling API webhook if configured (Cal.com / Google Calendar / Arabella CRM)
  if (webhookUrl) {
    try {
      const hookRes = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "inspection.booked",
          source: "wasseli-arabella",
          booking: created,
        }),
      });
      if (!hookRes.ok) {
        await mutateDb((db) => {
          const item = db.inspections?.find((b) => b.id === created.id);
          if (item) item.externalSyncStatus = "failed";
        });
        created.externalSyncStatus = "failed";
      }
    } catch {
      created.externalSyncStatus = "failed";
    }
  }

  return NextResponse.json(created, { status: 201 });
}
