-- ============================================================================
-- Outlet Bakery: Skema Tabel, RLS, Fungsi RPC, dan Supabase Realtime
-- Jalankan file ini di Supabase Dashboard -> SQL Editor terlebih dahulu.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABEL UTAMA
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Roti', 'Pastry', 'Minuman')),
  price integer not null check (price >= 0),
  image_url text,
  is_published boolean not null default true,
  stock_left integer not null default 0 check (stock_left >= 0)
);

create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  stock numeric not null default 0 check (stock >= 0),
  capacity numeric not null check (capacity > 0),
  unit text not null default 'kg'
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  whatsapp text,
  receive_method text not null check (receive_method in ('pickup', 'delivery')),
  address text,
  landmark text,
  time_slot text,
  payment_method text not null,
  payment_status text not null default 'unpaid' check (payment_status in ('paid', 'unpaid')),
  status text not null default 'received' check (status in ('received', 'preparing', 'done')),
  total integer not null default 0 check (total >= 0),
  source text not null default 'online' check (source in ('store', 'online')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  qty integer not null check (qty > 0),
  price integer not null check (price >= 0)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('cashier', 'owner'))
);

create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_order_items_order_id on public.order_items(order_id);

-- 2. HELPER PERAN PENGGUNA
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

grant execute on function public.current_user_role() to anon, authenticated;

-- 3. ROW LEVEL SECURITY (RLS) DI SEMUA TABEL
-- ----------------------------------------------------------------------------
alter table public.products enable row level security;
alter table public.ingredients enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.profiles enable row level security;

-- Kebijakan products:
-- Pelanggan anonim hanya melihat produk dengan is_published = true.
-- Kasir & pemilik dapat melihat seluruh produk. Pemilik dapat mengelola produk.
drop policy if exists "products_select_policy" on public.products;
create policy "products_select_policy"
on public.products
for select
to anon, authenticated
using (
  is_published = true
  or public.current_user_role() in ('cashier', 'owner')
);

drop policy if exists "products_owner_insert" on public.products;
create policy "products_owner_insert"
on public.products
for insert
to authenticated
with check (public.current_user_role() = 'owner');

drop policy if exists "products_owner_update" on public.products;
create policy "products_owner_update"
on public.products
for update
to authenticated
using (public.current_user_role() = 'owner')
with check (public.current_user_role() = 'owner');

drop policy if exists "products_owner_delete" on public.products;
create policy "products_owner_delete"
on public.products
for delete
to authenticated
using (public.current_user_role() = 'owner');

-- Kebijakan ingredients:
-- Hanya pemilik outlet (owner) yang boleh membaca dan mengubah stok bahan.
drop policy if exists "ingredients_owner_all" on public.ingredients;
create policy "ingredients_owner_all"
on public.ingredients
for all
to authenticated
using (public.current_user_role() = 'owner')
with check (public.current_user_role() = 'owner');

-- Kebijakan orders:
-- Anonim tidak bisa membaca pesanan siapa pun, hanya boleh membuat pesanan online baru.
-- Kasir & pemilik boleh membaca pesanan. Hanya kasir yang boleh mengubah status pesanan.
drop policy if exists "orders_staff_select" on public.orders;
create policy "orders_staff_select"
on public.orders
for select
to authenticated
using (public.current_user_role() in ('cashier', 'owner'));

drop policy if exists "orders_insert_policy" on public.orders;
create policy "orders_insert_policy"
on public.orders
for insert
to anon, authenticated
with check (
  (
    auth.role() = 'anon'
    and source = 'online'
    and status = 'received'
  )
  or public.current_user_role() = 'cashier'
);

drop policy if exists "orders_cashier_update" on public.orders;
create policy "orders_cashier_update"
on public.orders
for update
to authenticated
using (public.current_user_role() = 'cashier')
with check (public.current_user_role() = 'cashier');

-- Kebijakan order_items:
-- Anonim tidak bisa membaca item pesanan orang lain.
drop policy if exists "order_items_staff_select" on public.order_items;
create policy "order_items_staff_select"
on public.order_items
for select
to authenticated
using (public.current_user_role() in ('cashier', 'owner'));

drop policy if exists "order_items_insert_policy" on public.order_items;
create policy "order_items_insert_policy"
on public.order_items
for insert
to anon, authenticated
with check (
  (
    auth.role() = 'anon'
    and exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.source = 'online'
    )
  )
  or public.current_user_role() = 'cashier'
);

-- Kebijakan profiles:
-- Pengguna login hanya bisa membaca profil miliknya sendiri (atau owner membaca semua).
drop policy if exists "profiles_select_self_or_owner" on public.profiles;
create policy "profiles_select_self_or_owner"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.current_user_role() = 'owner'
);

-- 4. FUNGSI RPC AMAN UNTUK PESANAN PELANGGAN, KASIR, & LACAK PESANAN SENDIRI
-- ----------------------------------------------------------------------------

-- Pelanggan anonim membuat pesanan online:
-- Memvalidasi is_published, menghitung total dari harga DB, dan mengurangi stock_left.
create or replace function public.create_online_order(
  p_customer_name text,
  p_whatsapp text,
  p_receive_method text,
  p_address text,
  p_landmark text,
  p_time_slot text,
  p_payment_method text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_total integer := 0;
  v_item jsonb;
  v_product_id uuid;
  v_qty integer;
  v_product record;
  v_payment_status text := 'unpaid';
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_whatsapp), '') = '' then
    raise exception 'Nama dan nomor WhatsApp wajib diisi';
  end if;

  if p_receive_method not in ('pickup', 'delivery') then
    raise exception 'Metode terima tidak valid';
  end if;

  if p_receive_method = 'delivery' and coalesce(trim(p_address), '') = '' then
    raise exception 'Alamat lengkap wajib diisi untuk pengantaran kurir';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Pilih minimal satu produk';
  end if;

  -- Seluruh pesanan online dimulai unpaid; QRIS/E-wallet diubah otomatis ke paid oleh webhook Midtrans.
  v_payment_status := 'unpaid';

  insert into public.orders (
    customer_name,
    whatsapp,
    receive_method,
    address,
    landmark,
    time_slot,
    payment_method,
    payment_status,
    status,
    total,
    source
  )
  values (
    trim(p_customer_name),
    trim(p_whatsapp),
    p_receive_method,
    nullif(trim(coalesce(p_address, '')), ''),
    nullif(trim(coalesce(p_landmark, '')), ''),
    nullif(trim(coalesce(p_time_slot, '')), ''),
    p_payment_method,
    v_payment_status,
    'received',
    0,
    'online'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'qty')::integer;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Jumlah produk harus lebih dari 0';
    end if;

    select id, name, price, is_published, stock_left
    into v_product
    from public.products
    where id = v_product_id
    for update;

    if not found or v_product.is_published is not true then
      raise exception 'Produk tidak tersedia di katalog online';
    end if;

    if v_product.stock_left < v_qty then
      raise exception 'Stok % tidak mencukupi (tersisa %)', v_product.name, v_product.stock_left;
    end if;

    update public.products
    set stock_left = stock_left - v_qty
    where id = v_product.id;

    insert into public.order_items (order_id, product_id, qty, price)
    values (v_order_id, v_product.id, v_qty, v_product.price);

    v_total := v_total + (v_product.price * v_qty);
  end loop;

  update public.orders
  set total = v_total
  where id = v_order_id;

  return v_order_id;
end;
$$;

grant execute on function public.create_online_order(text, text, text, text, text, text, text, jsonb) to anon, authenticated;

-- Pelanggan anonim melacak HANYA pesanan miliknya berdasarkan daftar UUID acak yang disimpan di browsernya.
create or replace function public.get_my_orders(p_order_ids uuid[])
returns table (
  id uuid,
  customer_name text,
  whatsapp text,
  receive_method text,
  address text,
  landmark text,
  time_slot text,
  payment_method text,
  payment_status text,
  status text,
  total integer,
  source text,
  created_at timestamptz,
  items_summary text
)
language sql
security definer
set search_path = public
as $$
  select
    o.id,
    o.customer_name,
    o.whatsapp,
    o.receive_method,
    o.address,
    o.landmark,
    o.time_slot,
    o.payment_method,
    o.payment_status,
    o.status,
    o.total,
    o.source,
    o.created_at,
    coalesce(
      (
        select string_agg(oi.qty::text || ' x ' || p.name, ', ' order by p.name)
        from public.order_items oi
        join public.products p on p.id = oi.product_id
        where oi.order_id = o.id
      ),
      ''
    ) as items_summary
  from public.orders o
  where p_order_ids is not null
    and cardinality(p_order_ids) > 0
    and o.id = any(p_order_ids)
  order by o.created_at desc;
$$;

grant execute on function public.get_my_orders(uuid[]) to anon, authenticated;

-- Kasir membuat transaksi langsung di toko (POS):
-- Wajib role cashier, menghitung total dari harga produk di DB, dan mengurangi stock_left.
create or replace function public.create_pos_order(
  p_payment_method text,
  p_items jsonb
)
returns table (
  order_id uuid,
  total integer,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_total integer := 0;
  v_created_at timestamptz;
  v_item jsonb;
  v_product_id uuid;
  v_qty integer;
  v_product record;
  v_is_cash boolean;
begin
  if public.current_user_role() <> 'cashier' then
    raise exception 'Hanya akun kasir yang diizinkan membuat transaksi POS';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kasir masih kosong';
  end if;

  v_is_cash := (p_payment_method = 'Tunai');

  insert into public.orders (
    customer_name,
    receive_method,
    payment_method,
    payment_status,
    status,
    total,
    source
  )
  values (
    'Pelanggan Toko',
    'pickup',
    p_payment_method,
    case when v_is_cash then 'paid' else 'unpaid' end,
    case when v_is_cash then 'done' else 'preparing' end,
    0,
    'store'
  )
  returning id, orders.created_at into v_order_id, v_created_at;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'qty')::integer;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Jumlah produk harus lebih dari 0';
    end if;

    select id, name, price, stock_left
    into v_product
    from public.products
    where id = v_product_id
    for update;

    if not found then
      raise exception 'Produk tidak ditemukan';
    end if;

    if v_product.stock_left < v_qty then
      raise exception 'Stok % tidak mencukupi (tersisa %)', v_product.name, v_product.stock_left;
    end if;

    update public.products
    set stock_left = stock_left - v_qty
    where id = v_product.id;

    insert into public.order_items (order_id, product_id, qty, price)
    values (v_order_id, v_product.id, v_qty, v_product.price);

    v_total := v_total + (v_product.price * v_qty);
  end loop;

  update public.orders
  set total = v_total
  where id = v_order_id;

  return query select v_order_id, v_total, v_created_at;
end;
$$;

grant execute on function public.create_pos_order(text, jsonb) to authenticated;

-- 5. AKTIFKAN SUPABASE REALTIME
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
end $$;

-- 6. TABEL NOTIFIKASI WHATSAPP OTOMATIS
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  channel text not null default 'whatsapp',
  provider text not null,
  recipient text not null,
  message text not null,
  status text not null check (status in ('simulated', 'sent', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_order_id on public.notifications(order_id);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "notifications_staff_select" on public.notifications;
create policy "notifications_staff_select"
on public.notifications
for select
to authenticated
using (public.current_user_role() in ('cashier', 'owner'));

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
