# وصلّي من أربيلا | Wasseli — Powered by Arabella

**UAE–Jordan Cross-Border Consolidated Freight & Digital Logistics Operating System**

Mobile-first, bilingual (**Arabic RTL & English LTR**), web-based logistics platform connecting 7 operational portals on one shared shipment record.

## Live Portals
- **`/`** — Careem-style Customer Homepage (4 primary actions: Get Quote, Track, Schedule Pickup, Send to Warehouse)
- **`/quote` & `/quote/[id]`** — 3-Step AI Quotation Assistant, 8-room household walkthrough, AED/JOD digital quote & instant shipment creation
- **`/track` & `/track/[ref]`** — 11-milestone tracking, Parent-Child pre-dismantle furniture photos, and automated Jordan GPS delivery confirmation
- **`/packing`** — Packing Partner Portal (11-step checklist, pre-dismantle furniture hierarchy, extra-charge digital approval, printable thermal QR labels)
- **`/intake`** — 2-Minute Walk-In Counter Intake + Retailer Delivery Audit (Home Centre, 2XL, IKEA expected vs. received discrepancy alerts)
- **`/warehouse`** — UAE & Jordan WMS 6-Button Mobile Scanner, QR Zone Map, Truck Capacity Consolidation, Printable Auto-Manifest, and Customs Broker Vault
- **`/driver`** — Jordan Last-Mile Driver App (zone stops, scan handover, original furniture photos, PIN/signature POD & JOD COD)
- **`/owner`** — Executive Owner Dashboard, Per-Shipment Profitability Ledger, Driver Cash vs. Customer Receivable Reconciliation, WhatsApp Log, and Arabic/English Owner AI Assistant

## Production Database
Run [`supabase/migrations/001_wasseli_schema.sql`](supabase/migrations/001_wasseli_schema.sql) in Supabase PostgreSQL to provision the multi-tenant production schema with Row Level Security.
