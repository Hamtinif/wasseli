import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const packageId = String(body.packageId || "").trim().toUpperCase();
  const mode = String(body.mode || "scan") as
    | "receive"
    | "scan"
    | "store"
    | "load"
    | "unload"
    | "report_issue";
  const zoneCode = String(body.zoneCode || "DXB-B01").trim().toUpperCase();
  const tripId = String(body.tripId || "DXB-AMM-0088").trim().toUpperCase();
  const issueType = String(body.issueType || "damaged") as "damaged" | "missing" | "unverified";
  const workerName = String(body.workerName || "Youssef (WMS)");

  const outcome = await mutateDb((db) => {
    // Locate package across all shipments
    for (const shipment of db.shipments) {
      const pkg = shipment.packages.find((p) => p.id.toUpperCase() === packageId);
      if (!pkg) continue;

      const parentUnit = pkg.parentUnitId
        ? shipment.parentUnits.find((u) => u.id === pkg.parentUnitId)
        : undefined;

      if (mode === "scan") {
        return {
          status: "accepted" as const,
          code: "FOUND",
          messageAr: `تم التعرف على الطرد ${pkg.id} — ${pkg.descriptionAr} (${shipment.ref})`,
          messageEn: `Identified package ${pkg.id} — ${pkg.descriptionEn} (${shipment.ref})`,
          shipmentRef: shipment.ref,
          pkg,
          parentUnit,
        };
      }

      if (mode === "receive") {
        if (pkg.scannedAtUaeWarehouse) {
          return {
            status: "warning" as const,
            code: "DUPLICATE",
            messageAr: `تنبيه: الطرد ${pkg.id} ممسوح مسبقاً في مستودع الإمارات (مسح مكرر).`,
            messageEn: `Duplicate scan: Package ${pkg.id} was already received at UAE warehouse.`,
            shipmentRef: shipment.ref,
            pkg,
            parentUnit,
          };
        }
        pkg.scannedAtUaeWarehouse = true;
        pkg.warehouseLocation = "DXB-A01";
        pkg.lastScanAt = new Date().toISOString();
        pkg.lastScanBy = workerName;
        if (shipment.packages.every((p) => p.scannedAtUaeWarehouse)) {
          shipment.currentMilestone = "received_uae_warehouse";
        }
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: workerName,
          role: "UAE Warehouse",
          actionAr: `استلام ومسح الطرد ${pkg.id} في منطقة DXB-A01`,
          actionEn: `Received & scanned package ${pkg.id} at DXB-A01`,
          location: "DXB-A01",
          packageId: pkg.id,
        });
        return {
          status: "accepted" as const,
          code: "RECEIVED",
          messageAr: `تم استلام الطرد ${pkg.id} بنجاح في مستودع الإمارات.`,
          messageEn: `Package ${pkg.id} received successfully at UAE warehouse.`,
          shipmentRef: shipment.ref,
          pkg,
          parentUnit,
        };
      }

      if (mode === "store") {
        pkg.warehouseLocation = zoneCode;
        pkg.lastScanAt = new Date().toISOString();
        pkg.lastScanBy = workerName;
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: workerName,
          role: "Warehouse",
          actionAr: `تخزين الطرد ${pkg.id} في الموقع ${zoneCode}`,
          actionEn: `Stored package ${pkg.id} in bin/zone ${zoneCode}`,
          location: zoneCode,
          packageId: pkg.id,
        });
        return {
          status: "accepted" as const,
          code: "STORED",
          messageAr: `تم ربط الطرد ${pkg.id} بموقع التخزين ${zoneCode}.`,
          messageEn: `Package ${pkg.id} stored at zone ${zoneCode}.`,
          shipmentRef: shipment.ref,
          pkg,
          parentUnit,
        };
      }

      if (mode === "load") {
        if (shipment.customsHold) {
          return {
            status: "blocked" as const,
            code: "CUSTOMS_HOLD",
            messageAr: `توقف! الشحنة ${shipment.ref} عليها تعليق جمركي (Customs Hold). لا يمكن تحميل الطرد ${pkg.id}.`,
            messageEn: `Restricted! Shipment ${shipment.ref} is on Customs Hold. Cannot load ${pkg.id}.`,
            shipmentRef: shipment.ref,
            pkg,
            parentUnit,
          };
        }
        const missingDocs = shipment.customsDocs.some((d) => d.status === "missing");
        if (missingDocs) {
          return {
            status: "warning" as const,
            code: "MISSING_DOCS",
            messageAr: `مراجعة مطلوبة: وثائق جمركية ناقصة للشحنة ${shipment.ref} قبل التحميل على ${tripId}.`,
            messageEn: `Review required: Missing customs documentation for ${shipment.ref} before loading onto ${tripId}.`,
            shipmentRef: shipment.ref,
            pkg,
            parentUnit,
          };
        }
        if (pkg.loadedOnTripId && pkg.loadedOnTripId === tripId) {
          return {
            status: "warning" as const,
            code: "DUPLICATE",
            messageAr: `مسح مكرر: الطرد ${pkg.id} محمّل بالفعل على الشاحنة ${tripId}.`,
            messageEn: `Duplicate scan: Package ${pkg.id} is already loaded on ${tripId}.`,
            shipmentRef: shipment.ref,
            pkg,
            parentUnit,
          };
        }
        if (pkg.loadedOnTripId && pkg.loadedOnTripId !== tripId) {
          return {
            status: "blocked" as const,
            code: "WRONG_TRUCK",
            messageAr: `توقف! شاحنة خاطئة — الطرد ${pkg.id} مخصص للشاحنة ${pkg.loadedOnTripId} وليس ${tripId}.`,
            messageEn: `Stop! Wrong truck — Package ${pkg.id} is assigned to ${pkg.loadedOnTripId}, not ${tripId}.`,
            shipmentRef: shipment.ref,
            pkg,
            parentUnit,
          };
        }

        pkg.loadedOnTripId = tripId;
        pkg.lastScanAt = new Date().toISOString();
        pkg.lastScanBy = workerName;
        shipment.tripId = tripId;
        if (shipment.packages.every((p) => p.loadedOnTripId === tripId)) {
          shipment.currentMilestone = "loaded_onto_truck";
        }
        const trip = db.trips.find((t) => t.id === tripId);
        if (trip) {
          if (!trip.shipmentRefs.includes(shipment.ref)) {
            trip.shipmentRefs.push(shipment.ref);
            trip.shipmentCount += 1;
            trip.allocatedM3 = Number((trip.allocatedM3 + shipment.volumeM3).toFixed(1));
          }
          trip.packageCount += 1;
        }
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: workerName,
          role: "UAE Loader",
          actionAr: `تحميل الطرد ${pkg.id} على الشاحنة ${tripId}`,
          actionEn: `Loaded package ${pkg.id} onto truck ${tripId}`,
          location: tripId,
          packageId: pkg.id,
        });
        return {
          status: "accepted" as const,
          code: "LOADED",
          messageAr: `مقبول: تم تحميل الطرد ${pkg.id} على الشاحنة ${tripId}.`,
          messageEn: `Accepted: Package ${pkg.id} loaded onto truck ${tripId}.`,
          shipmentRef: shipment.ref,
          pkg,
          parentUnit,
        };
      }

      if (mode === "unload") {
        if (pkg.scannedAtAmmanWarehouse) {
          return {
            status: "warning" as const,
            code: "DUPLICATE",
            messageAr: `مسح مكرر: الطرد ${pkg.id} تم تنزيله مسبقاً في مستودع عمّان.`,
            messageEn: `Duplicate scan: Package ${pkg.id} was already unloaded in Amman.`,
            shipmentRef: shipment.ref,
            pkg,
            parentUnit,
          };
        }
        pkg.scannedAtAmmanWarehouse = true;
        pkg.warehouseLocation = "AMM-A01";
        pkg.condition = "ok";
        pkg.lastScanAt = new Date().toISOString();
        pkg.lastScanBy = workerName;
        if (shipment.packages.every((p) => p.scannedAtAmmanWarehouse)) {
          shipment.currentMilestone = "amman_warehouse";
        }
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: workerName,
          role: "Amman Warehouse",
          actionAr: `تنزيل ومطابقة الطرد ${pkg.id} في مستودع عمّان (AMM-A01)`,
          actionEn: `Unloaded & matched package ${pkg.id} at Amman Hub (AMM-A01)`,
          location: "AMM-A01",
          packageId: pkg.id,
        });
        return {
          status: "accepted" as const,
          code: "UNLOADED",
          messageAr: `تم تنزيل الطرد ${pkg.id} في عمّان ومطابقته مع المانيفست.`,
          messageEn: `Package ${pkg.id} unloaded in Amman and matched against UAE manifest.`,
          shipmentRef: shipment.ref,
          pkg,
          parentUnit,
        };
      }

      if (mode === "report_issue") {
        pkg.condition = issueType;
        pkg.warehouseLocation = pkg.scannedAtAmmanWarehouse ? "AMM-D01" : "DXB-D01";
        pkg.lastScanAt = new Date().toISOString();
        pkg.lastScanBy = workerName;
        shipment.custodyHistory.unshift({
          id: `ce-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: workerName,
          role: "Warehouse QA",
          actionAr: `تسجيل حالة (${issueType}) للطرد ${pkg.id} ونقله لمنطقة المراجعة`,
          actionEn: `Reported (${issueType}) issue on package ${pkg.id} and moved to exception zone`,
          location: pkg.warehouseLocation,
          packageId: pkg.id,
        });
        return {
          status: "warning" as const,
          code: "ISSUE_LOGGED",
          messageAr: `تم تسجيل ملاحظة (${issueType}) على الطرد ${pkg.id} وفتح سجل متابعة.`,
          messageEn: `Logged (${issueType}) on package ${pkg.id} and opened exception record.`,
          shipmentRef: shipment.ref,
          pkg,
          parentUnit,
        };
      }
    }

    return {
      status: "blocked" as const,
      code: "UNKNOWN_PACKAGE",
      messageAr: `طرد غير معروف (${packageId}) — يرجى التحقيق قبل التحريك أو التحميل.`,
      messageEn: `Unknown package (${packageId}) — investigate immediately before handling.`,
    };
  });

  return NextResponse.json(outcome);
}
