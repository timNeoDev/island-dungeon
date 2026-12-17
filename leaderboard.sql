-- Таблица рекордов. Вставить целиком в Supabase: SQL Editor -> New query -> Run.
create table public.scores (
  id uuid primary key,  -- секретный номер телефона игрока, наружу не отдаётся
  name text not null check (char_length(name) between 1 and 16),
  floor int not null check (floor between 0 and 999),
  kills int not null default 0 check (kills >= 0),
  fish int not null default 0 check (fish >= 0),
  updated_at timestamptz not null default now()
);

-- Прямой доступ к таблице закрыт, работают только две функции ниже.
alter table public.scores enable row level security;

create function public.submit_score(p_id uuid, p_name text, p_floor int, p_kills int, p_fish int)
returns void language sql security definer set search_path = public as $$
  insert into scores (id, name, floor, kills, fish)
  values (p_id, p_name, p_floor, p_kills, p_fish)
  on conflict (id) do update set
    name = excluded.name,
    floor = greatest(scores.floor, excluded.floor),
    kills = excluded.kills,
    fish = excluded.fish,
    updated_at = now();
$$;

-- Карта дня.
create table public.daily (
  day date not null,
  id uuid not null,
  name text not null check (char_length(name) between 1 and 16),
  floor int not null check (floor between 1 and 999),
  kills int not null check (kills >= 0),
  primary key (day, id)
);
alter table public.daily enable row level security;

-- Призраки: по одному (последнему) на игрока.
create table public.ghosts (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 16),
  floor int not null check (floor between 1 and 999),
  died_at timestamptz not null default now()
);
alter table public.ghosts enable row level security;

create function public.submit_daily(p_id uuid, p_name text, p_day date, p_floor int, p_kills int)
returns void language sql security definer set search_path = public as $$
  insert into daily (day, id, name, floor, kills)
  select p_day, p_id, p_name, p_floor, p_kills where p_day between current_date - 1 and current_date + 1
  on conflict (day, id) do update set
    name = excluded.name,
    floor = greatest(daily.floor, excluded.floor),
    kills = greatest(daily.kills, excluded.kills);
$$;

create function public.add_ghost(p_id uuid, p_name text, p_floor int)
returns void language sql security definer set search_path = public as $$
  insert into ghosts (id, name, floor) values (p_id, p_name, p_floor)
  on conflict (id) do update set name = excluded.name, floor = excluded.floor, died_at = now();
$$;

create function public.board(p_id uuid, p_day date)
returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'top', (select coalesce(json_agg(t), '[]') from
      (select name, floor, kills, fish from scores order by floor desc, kills desc limit 20) t),
    'daily', (select coalesce(json_agg(d), '[]') from
      (select name, floor, kills from daily where day = p_day order by floor desc, kills desc limit 20) d),
    'ghosts', (select coalesce(json_agg(g), '[]') from
      (select name, floor, md5(id::text || died_at::text) as key from ghosts where id <> p_id order by died_at desc limit 30) g)
  );
$$;

grant execute on function public.submit_score, public.submit_daily, public.add_ghost, public.board to anon;
