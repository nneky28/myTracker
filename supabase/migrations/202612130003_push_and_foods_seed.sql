-- MyFit Companion: Web Push subscriptions, Meal Planner table, and curated Nigerian food seed
-- Safe to run after 202612130002_full_wellness_schema.sql

-- 1. Push subscriptions for background PWA notifications
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;

drop policy if exists "Users manage their own push subscriptions" on public.push_subscriptions;
create policy "Users manage their own push subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Meal plans (Layer 3 / Phase 3)
create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack', 'other')),
  food_name text not null,
  serving_label text not null,
  quantity numeric(8,2) not null default 1 check (quantity > 0),
  grams_equivalent numeric(8,2) not null default 100,
  calories_kcal numeric(8,2) not null default 0,
  protein_g numeric(8,2) not null default 0,
  carbs_g numeric(8,2) not null default 0,
  fat_g numeric(8,2) not null default 0,
  fibre_g numeric(8,2) not null default 0,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists meal_plans_user_date_idx on public.meal_plans(user_id, plan_date);
alter table public.meal_plans enable row level security;

drop policy if exists "Users manage their own meal plans" on public.meal_plans;
create policy "Users manage their own meal plans"
  on public.meal_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Seed core curated Nigerian & international foods into public.foods (idempotent by canonical_name)
insert into public.foods (
  canonical_name, aliases, category, cuisine, preparation_method, description,
  calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g,
  data_source, verification_status, confidence_level, is_public, reviewed_at
)
select * from (values
  ('Jollof rice', array['party jollof','nigerian jollof','jollof'], 'Rice and grains', 'Nigerian', 'Stewed in tomato, pepper & oil base', 'Home-cooked Nigerian jollof rice with moderate oil.', 162, 3.1, 26.8, 4.6, 1.4, 'West African Food Composition & MyFit review', 'recipe_estimate', 'medium', true, date '2026-12-01'),
  ('Nigerian fried rice', array['fried rice','mixed vegetable fried rice'], 'Rice and grains', 'Nigerian', 'Stir-fried with vegetables & seasoning', 'Parboiled rice stir-fried with carrots, green peas, and sweetcorn.', 174, 3.8, 27.2, 5.5, 1.6, 'MyFit Nigerian Recipe Catalogue', 'recipe_estimate', 'medium', true, date '2026-12-01'),
  ('Ofada rice (boiled)', array['ofada','local brown rice'], 'Rice and grains', 'Nigerian', 'Boiled plain', 'Unpolished Nigerian heritage rice rich in fibre.', 123, 2.9, 25.6, 1.0, 1.9, 'West African Food Composition Table (FAO)', 'verified', 'high', true, date '2026-12-01'),
  ('Eba (garri swallow)', array['garri','yellow eba','white eba'], 'Swallows', 'Nigerian', 'Garri turned in hot water', 'Traditional cassava swallow (~220g per medium wrap).', 144, 0.6, 34.8, 0.2, 1.8, 'West African Food Composition Table (FAO)', 'verified', 'high', true, date '2026-12-01'),
  ('Amala (yam flour swallow)', array['elubo','yam flour'], 'Swallows', 'Nigerian', 'Yam flour turned in boiling water', 'Smooth dark swallow made from dried yam flour.', 118, 1.6, 27.4, 0.2, 2.3, 'West African Food Composition Table (FAO)', 'verified', 'high', true, date '2026-12-01'),
  ('Pounded yam', array['iyan','poundo yam'], 'Swallows', 'Nigerian', 'Boiled and pounded white yam', 'Classic Nigerian swallow.', 136, 1.8, 31.8, 0.2, 2.1, 'West African Food Composition Table (FAO)', 'verified', 'high', true, date '2026-12-01'),
  ('Egusi soup', array['melon seed soup','egusi'], 'Soups and stews', 'Nigerian', 'Ground melon seeds with palm oil & greens', 'Rich melon-seed soup (log meat/fish separately).', 178, 7.4, 6.2, 14.1, 2.4, 'West African Food Composition & MyFit review', 'recipe_estimate', 'medium', true, date '2026-12-01'),
  ('Efo riro', array['spinach stew','efo'], 'Soups and stews', 'Nigerian', 'Leafy greens simmered in pepper & palm oil', 'Nutrient-rich Nigerian vegetable stew.', 112, 4.2, 6.4, 8.1, 2.9, 'MyFit Nigerian Recipe Catalogue', 'recipe_estimate', 'medium', true, date '2026-12-01'),
  ('Okra soup (okro)', array['okro','ilasa'], 'Soups and stews', 'Nigerian', 'Chopped okra simmered in stock', 'Light, fibre-rich okra soup.', 68, 3.1, 6.5, 3.4, 3.2, 'MyFit Nigerian Recipe Catalogue', 'recipe_estimate', 'medium', true, date '2026-12-01'),
  ('Moi moi (steamed bean pudding)', array['moin moin','moimoi'], 'Beans and legumes', 'Nigerian', 'Steamed blended peeled beans', 'High-protein steamed Nigerian bean pudding.', 156, 8.6, 17.5, 5.8, 4.1, 'West African Food Composition & MyFit review', 'recipe_estimate', 'high', true, date '2026-12-01'),
  ('Nigerian beans porridge (ewa riro)', array['ewa','stewed beans'], 'Beans and legumes', 'Nigerian', 'Honey/brown beans stewed with palm oil', 'Filling Nigerian beans porridge rich in protein & fibre.', 148, 7.5, 20.1, 4.3, 5.4, 'West African Food Composition Table (FAO)', 'recipe_estimate', 'high', true, date '2026-12-01'),
  ('Grilled chicken', array['chicken','roasted chicken'], 'Proteins', 'Nigerian', 'Grilled or air-fried with spices', 'Lean spiced grilled chicken.', 172, 28.5, 0.5, 5.8, 0.0, 'USDA FoodData Central', 'verified', 'high', true, date '2026-12-01'),
  ('Titus fish (mackerel, grilled/boiled)', array['mackerel','titus','fish'], 'Proteins', 'Nigerian', 'Grilled or stewed', 'Omega-3 rich mackerel.', 205, 19.3, 0.0, 13.9, 0.0, 'USDA FoodData Central', 'verified', 'high', true, date '2026-12-01'),
  ('Roasted plantain (boli)', array['bole','boli','grilled plantain'], 'Snacks and local foods', 'Nigerian', 'Charcoal- or oven-roasted without oil', 'Naturally sweet roasted plantain.', 145, 1.3, 36.4, 0.4, 2.5, 'West African Food Composition Table (FAO)', 'verified', 'high', true, date '2026-12-01'),
  ('Watermelon', array['melon'], 'Fruits', 'Nigerian', 'Fresh cut', 'Hydrating, low-calorie fruit.', 30, 0.6, 7.6, 0.2, 0.4, 'USDA FoodData Central', 'verified', 'high', true, date '2026-12-01')
) as v(
  canonical_name, aliases, category, cuisine, preparation_method, description,
  calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g,
  data_source, verification_status, confidence_level, is_public, reviewed_at
)
where not exists (
  select 1 from public.foods f where f.canonical_name = v.canonical_name and f.is_public = true
);
