-- MyFit Companion: Layer 1 & Layer 2 full wellness schema with Row Level Security
-- Safe to run after 202612130001_initial_schema.sql

-- 1. Extend profiles with onboarding & personalisation fields
alter table public.profiles
  add column if not exists biological_sex text check (biological_sex in ('female', 'male')),
  add column if not exists activity_level text default 'lightly_active'
    check (activity_level in ('sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active')),
  add column if not exists primary_goal text default 'lose_weight'
    check (primary_goal in ('lose_weight', 'reduce_body_fat', 'maintain_weight', 'build_muscle', 'improve_fitness', 'improve_eating_habits')),
  add column if not exists secondary_goals text[] not null default '{}',
  add column if not exists diet_type text default 'omnivore',
  add column if not exists allergies text[] not null default '{}',
  add column if not exists foods_to_avoid text[] not null default '{}',
  add column if not exists meal_frequency integer default 3 check (meal_frequency between 1 and 8),
  add column if not exists unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  add column if not exists safety_flags text[] not null default '{}',
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists onboarding_step integer not null default 1;

-- 2. Extend user_goals to support macro targets, lifestyle goals, and versioned history
alter table public.user_goals
  add column if not exists goal_type text not null default 'nutrition'
    check (goal_type in ('body', 'nutrition', 'hydration', 'activity', 'lifestyle')),
  add column if not exists title text not null default 'Daily wellness target',
  add column if not exists status text not null default 'active'
    check (status in ('active', 'paused', 'completed')),
  add column if not exists protein_target_g integer,
  add column if not exists carbs_target_g integer,
  add column if not exists fat_target_g integer,
  add column if not exists fibre_target_g integer,
  add column if not exists weekly_workout_target integer,
  add column if not exists sleep_target_hours numeric(3,1),
  add column if not exists effective_to date,
  add column if not exists note text;

-- 3. User preferences
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  water_containers_ml integer[] not null default '{150,250,330,500}',
  start_of_week text not null default 'monday' check (start_of_week in ('monday', 'sunday')),
  preferred_serving_unit text not null default 'household',
  add_exercise_calories_to_allowance boolean not null default false,
  fasting_enabled boolean not null default false,
  quiet_hours_start time default '22:00',
  quiet_hours_end time default '07:00',
  updated_at timestamptz not null default now()
);

-- 4. Central food catalogue (shared verified/estimated foods + private user custom foods)
create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  canonical_name text not null,
  aliases text[] not null default '{}',
  category text not null,
  cuisine text not null default 'Nigerian',
  preparation_method text,
  description text,
  calories_per_100g numeric(8,2) not null check (calories_per_100g >= 0),
  protein_per_100g numeric(8,2) not null default 0 check (protein_per_100g >= 0),
  carbs_per_100g numeric(8,2) not null default 0 check (carbs_per_100g >= 0),
  fat_per_100g numeric(8,2) not null default 0 check (fat_per_100g >= 0),
  fibre_per_100g numeric(8,2) not null default 0 check (fibre_per_100g >= 0),
  data_source text not null default 'MyFit Curated Catalogue',
  verification_status text not null default 'recipe_estimate'
    check (verification_status in ('verified', 'recipe_estimate', 'user_estimate', 'ai_suggestion')),
  confidence_level text not null default 'medium' check (confidence_level in ('high', 'medium', 'low')),
  version integer not null default 1,
  is_public boolean not null default true,
  created_by uuid references auth.users(id) on delete cascade,
  reviewed_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.food_servings (
  id uuid primary key default gen_random_uuid(),
  food_id uuid not null references public.foods(id) on delete cascade,
  label text not null,
  unit text not null,
  grams_equivalent numeric(8,2) not null check (grams_equivalent > 0),
  is_default boolean not null default false
);

-- Extend meals and meal_items for traceability & nutrition snapshots
alter table public.meals
  add column if not exists notes text;

alter table public.meal_items
  add column if not exists food_id uuid references public.foods(id) on delete set null,
  add column if not exists food_version integer not null default 1,
  add column if not exists grams_equivalent numeric(8,2),
  add column if not exists verification_status text not null default 'recipe_estimate';

-- 5. Body measurements (private by default)
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_at timestamptz not null default now(),
  waist_cm numeric(5,2) check (waist_cm is null or waist_cm > 0),
  hips_cm numeric(5,2) check (hips_cm is null or hips_cm > 0),
  chest_cm numeric(5,2) check (chest_cm is null or chest_cm > 0),
  thigh_cm numeric(5,2) check (thigh_cm is null or thigh_cm > 0),
  upper_arm_cm numeric(5,2) check (upper_arm_cm is null or upper_arm_cm > 0),
  neck_cm numeric(5,2) check (neck_cm is null or neck_cm > 0),
  body_fat_pct numeric(4,1) check (body_fat_pct is null or (body_fat_pct > 0 and body_fat_pct < 80)),
  custom_label text,
  custom_value numeric(6,2),
  note text,
  created_at timestamptz not null default now()
);

-- 6. Workouts & exercises
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('walking', 'running', 'cycling', 'strength', 'home_workout', 'yoga', 'dance', 'swimming', 'sports', 'other')),
  name text not null,
  logged_at timestamptz not null default now(),
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 1440),
  intensity text not null default 'moderate' check (intensity in ('light', 'moderate', 'vigorous')),
  estimated_calories_kcal integer check (estimated_calories_kcal is null or estimated_calories_kcal >= 0),
  distance_km numeric(6,2) check (distance_km is null or distance_km >= 0),
  steps integer check (steps is null or steps >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_name text not null,
  sets integer check (sets is null or sets > 0),
  reps integer check (reps is null or reps > 0),
  weight_kg numeric(6,2) check (weight_kg is null or weight_kg >= 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0)
);

-- 7. Optional intermittent fasting sessions
create table if not exists public.fasting_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  preset text not null default '16:8',
  planned_hours numeric(4,1) not null check (planned_hours > 0 and planned_hours <= 48),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  note text,
  created_at timestamptz not null default now()
);

-- 8. Sleep & recovery logs
create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bedtime timestamptz not null,
  wake_time timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 1440),
  quality integer not null default 3 check (quality between 1 and 5),
  note text,
  created_at timestamptz not null default now()
);

-- 9. User reminders
create table if not exists public.user_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_type text not null check (reminder_type in ('meal', 'hydration', 'weight', 'workout', 'sleep', 'habit')),
  label text not null,
  enabled boolean not null default true,
  time_local time not null,
  days_of_week integer[] not null default '{1,2,3,4,5,6,7}',
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists foods_name_idx on public.foods(canonical_name);
create index if not exists foods_category_idx on public.foods(category);
create index if not exists body_measurements_user_logged_idx on public.body_measurements(user_id, logged_at desc);
create index if not exists workouts_user_logged_idx on public.workouts(user_id, logged_at desc);
create index if not exists fasting_sessions_user_started_idx on public.fasting_sessions(user_id, started_at desc);
create index if not exists sleep_logs_user_wake_idx on public.sleep_logs(user_id, wake_time desc);
create index if not exists user_reminders_user_idx on public.user_reminders(user_id);

-- Row Level Security
alter table public.user_preferences enable row level security;
alter table public.foods enable row level security;
alter table public.food_servings enable row level security;
alter table public.body_measurements enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.fasting_sessions enable row level security;
alter table public.sleep_logs enable row level security;
alter table public.user_reminders enable row level security;

create policy "Users manage their own preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Authenticated users read public foods and own custom foods"
  on public.foods for select
  using (is_public = true or created_by = auth.uid());

create policy "Users manage their own custom foods"
  on public.foods for insert
  with check (is_public = false and created_by = auth.uid());

create policy "Users update their own custom foods"
  on public.foods for update
  using (is_public = false and created_by = auth.uid())
  with check (is_public = false and created_by = auth.uid());

create policy "Users delete their own custom foods"
  on public.foods for delete
  using (is_public = false and created_by = auth.uid());

create policy "Users read servings for readable foods"
  on public.food_servings for select
  using (exists (
    select 1 from public.foods f
    where f.id = food_id and (f.is_public = true or f.created_by = auth.uid())
  ));

create policy "Users manage servings for own custom foods"
  on public.food_servings for all
  using (exists (
    select 1 from public.foods f
    where f.id = food_id and f.is_public = false and f.created_by = auth.uid()
  ))
  with check (exists (
    select 1 from public.foods f
    where f.id = food_id and f.is_public = false and f.created_by = auth.uid()
  ));

create policy "Users manage their own body measurements"
  on public.body_measurements for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own workouts"
  on public.workouts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage exercises in their own workouts"
  on public.workout_exercises for all
  using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()))
  with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

create policy "Users manage their own fasting sessions"
  on public.fasting_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own sleep logs"
  on public.sleep_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own reminders"
  on public.user_reminders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
