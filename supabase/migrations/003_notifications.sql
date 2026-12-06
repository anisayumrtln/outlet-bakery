-- ============================================================================
-- Migrasi 003: Tabel notifications untuk mencatat pengiriman WhatsApp otomatis
-- Jalankan file ini di Supabase SQL Editor.
-- ============================================================================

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

-- Hanya kasir dan pemilik yang boleh membaca riwayat notifikasi pelanggan.
drop policy if exists "notifications_staff_select" on public.notifications;
create policy "notifications_staff_select"
on public.notifications
for select
to authenticated
using (public.current_user_role() in ('cashier', 'owner'));

-- Aktifkan Realtime untuk tabel notifications agar status WA di kasir langsung diperbarui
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
