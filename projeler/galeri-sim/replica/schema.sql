-- Galeri simülatörü: isteğe bağlı bulut katmanı (M4, Supabase Postgres).
-- MVP'de kullanılmaz; oyun verisi cihazda (IndexedDB). Erişim: RLS, satır sahibi auth.uid().
-- Oyun parası gerçek para değildir: tam sayı TL olarak bigint.

create table cloud_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null default 0 check (slot between 0 and 2),
  schema_version int not null,
  data jsonb not null,                       -- SaveFile (architecture.md)
  checksum text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slot)
);
create index on cloud_saves (user_id);

create table leaderboard (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  season text not null,                      -- ör. '2027-01'
  net_worth_tl bigint not null check (net_worth_tl >= 0),
  level int not null check (level >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, season)
);
create index on leaderboard (season, net_worth_tl desc);

alter table cloud_saves enable row level security;
alter table leaderboard enable row level security;

create policy "own saves" on cloud_saves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "read board" on leaderboard for select using (true);
create policy "write own score" on leaderboard
  for insert with check (auth.uid() = user_id);
create policy "update own score" on leaderboard
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- "Verimi sil": auth kullanıcısını silmek iki tabloyu da cascade ile temizler.
-- Hile notu: skorlar istemciden gelir; sezonluk ve eğlence amaçlı, ödül bağlanmaz.
