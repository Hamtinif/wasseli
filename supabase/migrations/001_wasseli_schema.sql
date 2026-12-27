-- Wasseli (وصلّي من أربيلا — powered by Arabella)
-- Production PostgreSQL / Supabase Migration Schema
-- Multi-tenant ready for UAE–Jordan corridor and Phase 4 SaaS expansion

create extension if not exists "pgcrypto";

-- 1. Companies / Tenants (Phase 4 white-label SaaS readiness)
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_ar text not null,
  name_en text not null,
  default_currency text not null default 'AED',
  created_at timestamptz not null default now()
);

-- 2. Quotations
create table if not exists public.quotations (
  id text primary key,
  company_id uuid references public.companies(id) on delete cascade,
  category text not null,
  origin_emirate text not null,
  pickup_address text not null,
  destination_city text not null,
  preferred_date date,
  sender_name text not null,
  sender_phone text not null,
  recipient_name text not null,
  recipient_phone text not null,
  delivery_address text,
  items jsonb not null default '[]'::jsonb,
  ai_questions jsonb not null default '[]'::jsonb,
  total_volume_m3 numeric(8,2) not null default 0,
  transportation_aed numeric(10,2) not null default 0,
  packing_aed numeric(10,2) not null default 0,
  dismantling_aed numeric(10,2) not null default 0,
  jordan_delivery_aed numeric(10,2) not null default 0,
  total_aed numeric(10,2) not null default 0,
  status text not null default 'pending_review',
  valid_until date,
  created_at timestamptz not null default now()
);

-- 3. Truck Trips (Consolidated Cross-Border Linehaul)
create table if not exists public.truck_trips (
  id text primary key, -- e.g. DXB-AMM-0087
  company_id uuid references public.companies(id) on delete cascade,
  origin_hub text not null,
  destination_hub text not null,
  driver_name text not null,
  truck_plate text not null,
  seal_number text,
  capacity_m3 numeric(8,2) not null default 90,
  max_weight_kg numeric(10,2) not null default 22000,
  truck_cost_aed numeric(10,2) not null default 0,
  status text not null default 'planning',
  departure_date date,
  eta_date date,
  created_at timestamptz not null default now()
);

-- 4. Shipments (Single Source of Truth across all 7 portals)
create table if not exists public.shipments (
  ref text primary key, -- e.g. AE-JO-0002481
  company_id uuid references public.companies(id) on delete cascade,
  quote_id text references public.quotations(id),
  trip_id text references public.truck_trips(id),
  intake_method text not null check (intake_method in ('home_collection', 'office_dropoff', 'retailer_delivery')),
  classification text not null check (classification in ('used_household', 'new_retail', 'commercial')),
  origin_emirate text not null,
  destination_city text not null,
  sender_name text not null,
  sender_phone text not null,
  recipient_name text not null,
  recipient_phone text not null,
  current_milestone text not null default 'quotation_accepted',
  volume_m3 numeric(8,2) not null default 0,
  weight_kg numeric(10,2) not null default 0,
  customs_hold boolean not null default false,
  customs_status text not null default 'not_started',
  exemption_eligible boolean not null default false,
  jordan_location jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 5. Parent Furniture Units (Pre-dismantle photo hierarchy)
create table if not exists public.furniture_units (
  id text primary key,
  shipment_ref text not null references public.shipments(ref) on delete cascade,
  room_ar text not null,
  room_en text not null,
  name_ar text not null,
  name_en text not null,
  pre_dismantle_photo_url text,
  dismantled_at timestamptz
);

-- 6. Individual Physical Packages (QR / GS1 SSCC-ready)
create table if not exists public.packages (
  id text primary key, -- e.g. 2481-003
  sscc_code text unique,
  shipment_ref text not null references public.shipments(ref) on delete cascade,
  parent_unit_id text references public.furniture_units(id) on delete set null,
  sequence_no integer not null,
  total_in_shipment integer not null,
  description_ar text not null,
  description_en text not null,
  room_ar text,
  room_en text,
  fragile boolean not null default false,
  warehouse_location text,
  condition text not null default 'ok' check (condition in ('ok', 'damaged', 'missing', 'unverified')),
  scanned_uae_at timestamptz,
  loaded_trip_id text references public.truck_trips(id),
  scanned_amman_at timestamptz,
  delivered_at timestamptz
);

-- 7. Immutable Custody & Scan Audit Trail
create table if not exists public.custody_events (
  id uuid primary key default gen_random_uuid(),
  shipment_ref text not null references public.shipments(ref) on delete cascade,
  package_id text references public.packages(id) on delete set null,
  actor_name text not null,
  actor_role text not null,
  action_ar text not null,
  action_en text not null,
  location text not null,
  created_at timestamptz not null default now()
);

-- 8. Financial Ledger (Shipment Profitability + AED/JOD + Driver Cash vs Customer Receivables)
create table if not exists public.shipment_ledger (
  id uuid primary key default gen_random_uuid(),
  shipment_ref text not null references public.shipments(ref) on delete cascade,
  entry_type text not null check (entry_type in ('revenue', 'packing_cost', 'collection_cost', 'truck_allocation', 'clearance_cost', 'delivery_cost', 'customer_payment', 'driver_handover')),
  amount_aed numeric(10,2) not null,
  amount_jod numeric(10,2),
  exchange_rate numeric(8,4) default 0.1930,
  driver_name text,
  notes text,
  created_at timestamptz not null default now()
);

-- Indexes for fast operational lookups
create index if not exists idx_packages_shipment on public.packages(shipment_ref);
create index if not exists idx_packages_location on public.packages(warehouse_location);
create index if not exists idx_custody_shipment on public.custody_events(shipment_ref, created_at desc);
create index if not exists idx_ledger_shipment on public.shipment_ledger(shipment_ref);

-- Row Level Security enabled by default
alter table public.shipments enable row level security;
alter table public.packages enable row level security;
alter table public.quotations enable row level security;
alter table public.custody_events enable row level security;
alter table public.shipment_ledger enable row level security;
