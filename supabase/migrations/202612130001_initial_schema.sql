-- MyFit Companion: initial private user data schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  height_cm numeric(5,2),
  date_of_birth date,
  timezone text not null default 'Africa/Lagos',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_weight_kg numeric(5,2),
  daily_calorie_target integer,
  daily_water_target_ml integer,
  effective_from date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, effective_from)
);

create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weight_kg numeric(5,2) not null check (weight_kg > 0 and weight_kg < 500),
  logged_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast','lunch','dinner','snack','other')),
  name text not null,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  food_name text not null,
  quantity numeric(8,2) not null check (quantity > 0),
  serving_unit text not null,
  calories_kcal numeric(8,2) not null check (calories_kcal >= 0),
  protein_g numeric(8,2) not null default 0 check (protein_g >= 0),
  carbs_g numeric(8,2) not null default 0 check (carbs_g >= 0),
  fat_g numeric(8,2) not null default 0 check (fat_g >= 0),
  fibre_g numeric(8,2) not null default 0 check (fibre_g >= 0),
  created_at timestamptz not null default now()
);

create index if not exists weight_logs_user_logged_idx on public.weight_logs(user_id, logged_at desc);
create index if not exists water_logs_user_logged_idx on public.water_logs(user_id, logged_at desc);
create index if not exists meals_user_logged_idx on public.meals(user_id, logged_at desc);
create index if not exists user_goals_user_effective_idx on public.user_goals(user_id, effective_from desc);

alter table public.profiles enable row level security;
alter table public.user_goals enable row level security;
alter table public.weight_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;

create policy "Users manage their own profile"
  on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage their own goals"
  on public.user_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage their own weight logs"
  on public.weight_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage their own water logs"
  on public.water_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage their own meals"
  on public.meals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage items in their own meals"
  on public.meal_items for all
  using (exists (select 1 from public.meals m where m.id = meal_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.meals m where m.id = meal_id and m.user_id = auth.uid()));

-- New profile row for each newly registered user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
