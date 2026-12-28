-- Sadik Exchange starter database schema.
-- Review and apply only after creating a Supabase project.
create extension if not exists pgcrypto;

create type public.order_side as enum ('buy','sell');
create type public.order_status as enum ('submitted','kyc_pending','under_review','awaiting_payment','processing','completed','rejected','cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  kyc_status text not null default 'pending' check (kyc_status in ('pending','submitted','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.asset_rates (
  id uuid primary key default gen_random_uuid(),
  asset text not null check (asset in ('USDT','BTC','ETH','PI','ITL','MEC')),
  currency text not null check (currency in ('NGN','USD')),
  buy_rate numeric(24,8) not null check (buy_rate > 0),
  sell_rate numeric(24,8) not null check (sell_rate > 0),
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  unique(asset,currency)
);

create table public.trade_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid not null references auth.users(id),
  side public.order_side not null,
  asset text not null check (asset in ('USDT','BTC','ETH','PI','ITL','MEC')),
  currency text not null check (currency in ('NGN','USD')),
  asset_amount numeric(30,10) not null check (asset_amount > 0),
  quoted_rate numeric(24,8) not null check (quoted_rate > 0),
  gross_total numeric(24,8) not null check (gross_total > 0),
  fee_rate numeric(8,6) not null default 0.005,
  fee_amount numeric(24,8) not null default 0,
  net_total numeric(24,8) not null,
  status public.order_status not null default 'submitted',
  customer_note text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.asset_rates enable row level security;
alter table public.trade_orders enable row level security;

-- Customers can read/update only their own profile (tighten update columns in production).
create policy "read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Public can see enabled rates; only service role/admin backend should write rates.
create policy "read enabled rates" on public.asset_rates for select using (enabled = true);

-- Customers can read their own orders. Order creation/status changes must go through a trusted backend.
create policy "read own orders" on public.trade_orders for select to authenticated using (auth.uid() = user_id);

-- IMPORTANT: No client-side insert/update policy is provided intentionally.
-- Implement order submission and admin actions in a server-side Cloudflare Worker
-- after verifying Supabase JWT, KYC approval, rate, fee, and admin role.
