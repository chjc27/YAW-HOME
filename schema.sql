-- YAW HOME — esquema de base de datos para Supabase
-- Este proyecto Supabase ya es compartido con YAW Menu, por eso todas las
-- tablas llevan el prefijo "yawhome_" y no deberían chocar con nada existente.
-- Pega esto completo en Supabase → SQL Editor → New query → Run

create extension if not exists pgcrypto;

-- ---------- FOTOS ----------
create table if not exists yawhome_photos (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  storage_path text not null,
  caption text default '',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ---------- RESERVAS ----------
create table if not exists yawhome_bookings (
  id uuid primary key default gen_random_uuid(),
  check_in date not null,
  check_out date not null,
  guest_name text,
  contact text,
  note text,
  source text not null default 'direct',   -- 'direct' | 'airbnb' | 'manual'
  status text not null default 'pendiente', -- 'pendiente' | 'confirmada' | 'cancelada'
  created_at timestamptz default now(),
  check (check_out > check_in)
);

-- ---------- AJUSTES (link de iCal, etc.) ----------
create table if not exists yawhome_settings (
  key text primary key,
  value text
);

-- Vista pública: solo fechas ocupadas, sin datos del huésped
create or replace view yawhome_availability as
  select check_in, check_out
  from yawhome_bookings
  where status in ('confirmada', 'pendiente');

-- ---------- SEGURIDAD (RLS) ----------
alter table yawhome_photos enable row level security;
alter table yawhome_bookings enable row level security;
alter table yawhome_settings enable row level security;

-- Cualquiera puede ver las fotos (lectura pública)
create policy "yawhome_photos_public_read" on yawhome_photos
  for select using (true);

-- Nadie más puede insertar/editar/borrar fotos salvo el backend (service role,
-- que ignora RLS automáticamente) — por eso no hay más políticas aquí.

-- Cualquiera puede pedir una reserva directa (queda "pendiente")
create policy "yawhome_bookings_public_insert" on yawhome_bookings
  for insert
  with check (source = 'direct' and status = 'pendiente');

-- Nadie puede leer la tabla de reservas completa desde el navegador
-- (usamos la vista "yawhome_availability" para eso, sin nombres ni contactos)
grant select on yawhome_availability to anon, authenticated;

-- yawhome_settings: sin acceso público, solo backend con service role

-- NOTA: si YAW Menu ya usa Storage, solo necesitas crear un bucket nuevo
-- llamado "yaw-home-photos" (Storage → New bucket → márcalo como público).
-- No toca ni comparte nada con los buckets que ya tengas.
