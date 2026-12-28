export type IntakeMethod = "home_collection" | "office_dropoff" | "retailer_delivery";

export type ShipmentCategory =
  | "boxes"
  | "suitcases"
  | "individual_furniture"
  | "entire_household"
  | "appliances"
  | "retail_purchases"
  | "commercial"
  | "other";

export type CustomsClassification = "used_household" | "new_retail" | "commercial";

export type MilestoneKey =
  | "quotation_accepted"
  | "collection_scheduled"
  | "packed_and_collected"
  | "received_uae_warehouse"
  | "loaded_onto_truck"
  | "departed_uae"
  | "in_transit"
  | "customs_clearance"
  | "amman_warehouse"
  | "out_for_delivery"
  | "delivered";

export interface InventoryItem {
  id: string;
  room: string;
  nameAr: string;
  nameEn: string;
  quantity: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  volumeM3: number;
  dismantleRequired?: boolean;
  fragile?: boolean;
  uncertain?: boolean;
  prePhotoUrl?: string;
}

export interface Quotation {
  id: string;
  createdAt: string;
  category: ShipmentCategory;
  originEmirate: string;
  pickupAddress: string;
  destinationCity: string;
  preferredDate: string;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress?: string;
  submissionMethods: string[];
  items: InventoryItem[];
  totalVolumeM3: number;
  aiQuestions: { questionAr: string; questionEn: string; answer?: string }[];
  pricing: {
    transportationAed: number;
    packingAed: number;
    dismantlingAed: number;
    jordanDeliveryAed: number;
    totalAed: number;
    totalJod: number;
  };
  validUntil: string;
  estimatedWindow: string;
  status: "pending_review" | "sent" | "accepted" | "rejected" | "revision_requested";
  shipmentRef?: string;
  notes?: string;
}

export interface ParentFurnitureUnit {
  id: string;
  roomAr: string;
  roomEn: string;
  nameAr: string;
  nameEn: string;
  preDismantlePhoto: string;
  dismantledAt?: string;
}

export interface PackageItem {
  id: string; // e.g. "2481-001"
  shipmentRef: string;
  sequence: number;
  totalInShipment: number;
  descriptionAr: string;
  descriptionEn: string;
  roomAr: string;
  roomEn: string;
  parentUnitId?: string;
  fragile: boolean;
  handlingNoteAr?: string;
  handlingNoteEn?: string;
  warehouseLocation: string; // e.g. "DXB-B01"
  condition: "ok" | "damaged" | "missing" | "unverified";
  scannedAtUaeWarehouse: boolean;
  loadedOnTripId?: string;
  scannedAtAmmanWarehouse: boolean;
  delivered: boolean;
  lastScanAt: string;
  lastScanBy: string;
}

export interface CustodyEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  actionAr: string;
  actionEn: string;
  location: string;
  packageId?: string;
}

export interface CustomsDoc {
  id: string;
  typeAr: string;
  typeEn: string;
  status: "verified" | "pending" | "missing";
  referenceNo?: string;
}

export interface ShipmentFinancials {
  quoteRevenueAed: number;
  extraServicesAed: number;
  paidAed: number;
  codRemainingJod: number;
  exchangeRateAedToJod: number;
  costsAed: {
    packingContractor: number;
    uaeCollection: number;
    allocatedTruck: number;
    clearanceHandling: number;
    jordanDelivery: number;
  };
}

export interface JordanLocationConfirmation {
  confirmed: boolean;
  gpsLat?: number;
  gpsLng?: number;
  area: string;
  buildingDetails: string;
  floor: string;
  hasElevator: boolean;
  preferredWindow: string;
  alternateRecipient?: string;
  confirmedAt?: string;
}

export interface Shipment {
  ref: string; // "AE-JO-0002481"
  shortNo: string; // "2481"
  quoteId?: string;
  createdAt: string;
  daysInWarehouse: number;
  intakeMethod: IntakeMethod;
  classification: CustomsClassification;
  originEmirate: string;
  destinationCity: string;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  currentMilestone: MilestoneKey;
  estimatedDeliveryWindow: string;
  volumeM3: number;
  weightKg: number;
  tripId?: string;
  customsHold: boolean;
  customsStatus: "not_started" | "uae_export" | "saudi_transit" | "jordan_border" | "broker_hold" | "cleared";
  exemptionEligible: boolean;
  customsDocs: CustomsDoc[];
  parentUnits: ParentFurnitureUnit[];
  packages: PackageItem[];
  financials: ShipmentFinancials;
  jordanLocation: JordanLocationConfirmation;
  custodyHistory: CustodyEvent[];
}

export interface PackingJob {
  id: string;
  shipmentRef: string;
  partnerName: string;
  locationArea: string;
  scheduledTime: string;
  customerName: string;
  customerPhone: string;
  status: "assigned" | "pending_pickup" | "confirmed" | "in_progress" | "transferred_to_warehouse";
  completedSteps: number[]; // steps 1..11
  damageNotes: string;
  extraChargeRequest?: {
    reason: string;
    amountAed: number;
    approvedByCustomer: boolean;
  };
  customerSigned: boolean;
  contractorRateAed: number;
  rating?: number;
}

export interface RetailerDeliveryItem {
  id: string;
  nameAr: string;
  nameEn: string;
  expectedQty: number;
  receivedQty: number;
}

export interface RetailerIncoming {
  id: string;
  deliveryRef: string; // e.g. "RET-2483"
  shipmentRef: string;
  retailerName: string;
  customerName: string;
  customerPhone: string;
  warehouseAddress: string;
  receivingHours: string;
  status: "awaiting_arrival" | "received_complete" | "discrepancy_reported";
  items: RetailerDeliveryItem[];
  discrepancyNote?: string;
}

export interface TruckTrip {
  id: string; // "DXB-AMM-0087"
  originHub: string;
  destinationHub: string;
  driverName: string;
  truckPlate: string;
  sealNumber: string;
  departureDate: string;
  etaDate: string;
  capacityM3: number;
  allocatedM3: number;
  maxWeightKg: number;
  allocatedWeightKg: number;
  shipmentCount: number;
  packageCount: number;
  status: "planning" | "loading" | "in_transit" | "customs" | "arrived_amman" | "completed";
  truckCostAed: number;
  totalRevenueAed: number;
  shipmentRefs: string[];
}

export interface DriverRouteStop {
  id: string;
  shipmentRef: string;
  driverName: string;
  vehicleCode: string;
  zone: string;
  customerName: string;
  customerPhone: string;
  address: string;
  packageIds: string[];
  scannedPackageIds: string[];
  codExpectedJod: number;
  codCollectedJod: number;
  status: "pending" | "en_route" | "completed" | "partial";
  verificationPin: string;
  signatureCaptured: boolean;
  podNotes?: string;
  completedAt?: string;
}

export interface DriverReconciliation {
  driverName: string;
  vehicleCode: string;
  zone: string;
  expectedJod: number;
  collectedJod: number;
  handedOverJod: number;
  driverCashHeldJod: number; // Collected - HandedOver
  customerReceivableJod: number; // Expected - Collected (separate obligation!)
}

export interface WarehouseZone {
  code: string;
  hub: "UAE" | "JORDAN";
  purposeAr: string;
  purposeEn: string;
}

export interface WhatsAppLog {
  id: string;
  timestamp: string;
  recipientPhone: string;
  recipientName: string;
  shipmentRef?: string;
  eventAr: string;
  eventEn: string;
  messagePreview: string;
}

export interface InspectionBooking {
  id: string;
  createdAt: string;
  mode: "video_call" | "home_visit";
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "10:00 AM"
  emirate: string;
  area: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  status: "confirmed" | "completed" | "cancelled";
  externalSyncStatus?: "not_configured" | "synced" | "failed";
}

export interface WasseliDatabase {
  nextShipmentSeq: number;
  nextQuoteSeq: number;
  quotes: Quotation[];
  shipments: Shipment[];
  packingJobs: PackingJob[];
  retailerDeliveries: RetailerIncoming[];
  trips: TruckTrip[];
  driverStops: DriverRouteStop[];
  driverReconciliations: DriverReconciliation[];
  warehouseZones: WarehouseZone[];
  whatsappLogs: WhatsAppLog[];
  inspections?: InspectionBooking[];
  scheduleWebhookUrl?: string;
}
