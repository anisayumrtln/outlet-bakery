-- ============================================================================
-- Migrasi 002: Pastikan pesanan QRIS / E-wallet dimulai dengan status unpaid
-- Jalankan file ini di Supabase SQL Editor jika 001_init.sql sudah dijalankan
-- sebelumnya (001_init.sql juga sudah diperbarui dengan definisi terbaru).
-- ============================================================================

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
    'unpaid',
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
