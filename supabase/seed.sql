-- ============================================================================
-- Outlet Bakery: Data Contoh (Seed)
-- Jalankan setelah 001_init.sql di Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. SEED 6 PRODUK ROTI & PASTRY
-- ----------------------------------------------------------------------------
insert into public.products (id, name, category, price, image_url, is_published, stock_left)
values
  ('11111111-1111-4111-8111-111111111101', 'Smoked Beef', 'Roti', 12000, '/images/smoked-beef.jpg', true, 8),
  ('11111111-1111-4111-8111-111111111102', 'Croissant', 'Pastry', 18000, '/images/croissant.jpg', true, 3),
  ('11111111-1111-4111-8111-111111111103', 'Donut Chocoberry', 'Pastry', 22000, '/images/donut-chocoberry.jpg', true, 12),
  ('11111111-1111-4111-8111-111111111104', 'Baguette', 'Roti', 22000, '/images/baguette.jpg', true, 0),
  ('11111111-1111-4111-8111-111111111105', 'Roti Cokelat', 'Roti', 8000, '/images/roti-cokelat.jpg', true, 9),
  ('11111111-1111-4111-8111-111111111106', 'Roti Keju', 'Roti', 8000, '/images/roti-keju.jpg', true, 6)
on conflict (id) do nothing;

-- 2. SEED 4 BAHAN BAKU
-- ----------------------------------------------------------------------------
insert into public.ingredients (id, name, stock, capacity, unit)
values
  ('22222222-2222-4222-8222-222222222201', 'Tepung terigu', 18, 40, 'kg'),
  ('22222222-2222-4222-8222-222222222202', 'Gula', 14, 25, 'kg'),
  ('22222222-2222-4222-8222-222222222203', 'Mentega', 8, 20, 'kg'),
  ('22222222-2222-4222-8222-222222222204', 'Cokelat batang', 3, 15, 'kg')
on conflict (name) do nothing;

-- 3. CONTOH PESANAN & TRANSAKSI AWAL (OPSIONAL UNTUK DEMO LANGSUNG)
-- ----------------------------------------------------------------------------
insert into public.orders (id, customer_name, whatsapp, receive_method, address, landmark, time_slot, payment_method, payment_status, status, total, source, created_at)
values
  ('33333333-3333-4333-8333-333333333301', 'Pelanggan A', '081211110001', 'pickup', null, null, '16.00-17.00', 'QRIS', 'paid', 'received', 24000, 'online', now() - interval '25 minutes'),
  ('33333333-3333-4333-8333-333333333302', 'Pelanggan B', '081211110002', 'pickup', null, null, '16.00-17.00', 'Bayar di toko', 'unpaid', 'preparing', 20000, 'online', now() - interval '15 minutes'),
  ('33333333-3333-4333-8333-333333333303', 'Pelanggan C', '081234567890', 'delivery', 'Jl. Melati No. 12', 'Depan taman komplek', '17.00-18.00', 'QRIS', 'paid', 'received', 24000, 'online', now() - interval '5 minutes'),
  ('33333333-3333-4333-8333-333333333304', 'Pelanggan Toko', null, 'pickup', null, null, null, 'Tunai', 'paid', 'done', 42000, 'store', now() - interval '2 hours'),
  ('33333333-3333-4333-8333-333333333305', 'Pelanggan Toko', null, 'pickup', null, null, null, 'QRIS', 'paid', 'done', 30000, 'store', now() - interval '1 hour')
on conflict (id) do nothing;

insert into public.order_items (id, order_id, product_id, qty, price)
values
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', 2, 12000),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', 1, 12000),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111106', 1, 8000),
  ('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111105', 3, 8000),
  ('44444444-4444-4444-8444-444444444405', '33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111101', 2, 12000),
  ('44444444-4444-4444-8444-444444444406', '33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111102', 1, 18000),
  ('44444444-4444-4444-8444-444444444407', '33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111103', 1, 22000),
  ('44444444-4444-4444-8444-444444444408', '33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111105', 1, 8000)
on conflict (id) do nothing;

-- ============================================================================
-- 4. HUBUNGKAN AKUN AUTH KE TABEL PROFILES (CASHIER & OWNER)
-- ============================================================================
-- Setelah membuat dua user di Supabase Dashboard -> Authentication -> Users:
--   1) kasir@outletbakery.id
--   2) pemilik@outletbakery.id
-- Jalankan query berikut (atau sesuaikan email-nya) untuk memberi peran masing-masing:
--
-- insert into public.profiles (id, role)
-- select id, 'cashier' from auth.users where email = 'kasir@outletbakery.id'
-- on conflict (id) do update set role = excluded.role;
--
-- insert into public.profiles (id, role)
-- select id, 'owner' from auth.users where email = 'pemilik@outletbakery.id'
-- on conflict (id) do update set role = excluded.role;
