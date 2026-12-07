-- ============================================================
-- Amaino Lab — Supabase PostgreSQL Schema & RLS Policies
-- Run this script inside Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Profiles Table (Trainees & Coaches)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default 'Athlete',
  role text not null default 'trainee' check (role in ('trainee', 'coach')),
  sex text not null default 'm' check (sex in ('m', 'f')),
  age int not null default 25,
  weight_kg numeric(6,2) not null default 75,
  height_cm numeric(6,2) not null default 175,
  goal text not null default 'bulk' check (goal in ('bulk', 'cut', 'maint')),
  act_multiplier numeric(4,3) not null default 1.55,
  target_kcal int not null default 2800,
  target_protein int not null default 165,
  target_carbs int not null default 340,
  target_fat int not null default 80,
  split_id text not null default 'ul4',
  equip text not null default 'all' check (equip in ('all', 'db', 'bw')),
  injury text not null default 'none' check (injury in ('none', 'shoulder', 'knee', 'back')),
  meso_week int not null default 1,
  sync_nutr boolean not null default true,
  time_crunch boolean not null default false,
  deload_today boolean not null default false,
  lang text not null default 'ar' check (lang in ('ar', 'en')),
  dark_theme boolean not null default true,
  water_cups int not null default 0,
  water_date text not null default '',
  onboarded boolean not null default false,
  sleep_hours numeric(4,2) not null default 7.5,
  day_idx int not null default 0,
  water_cups_by_date jsonb not null default '{}'::jsonb,
  custom_swaps jsonb not null default '{}'::jsonb,
  extra_day_exercises jsonb not null default '{}'::jsonb,
  coach_messages_local jsonb not null default '[]'::jsonb,
  coach_target_overrides jsonb,
  challenges jsonb not null default '{"noSugar":0,"steps10k":0,"proteinHit":0}'::jsonb,
  reminders jsonb not null default '{"enabled":false,"workoutTime":"18:00","waterEveryHours":2,"mealTime":"14:00"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workout Sessions
create table if not exists public.workout_sessions (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  ts bigint not null,
  date_iso text not null,
  day_name text not null,
  split_id text not null,
  completed_sets int not null default 0,
  total_volume numeric(10,2) not null default 0,
  rir int not null default 2,
  pump text not null default 'good' check (pump in ('low', 'good', 'pain')),
  duration_sec int not null default 0,
  muscles text[] not null default '{}',
  exercise_logs jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists idx_workouts_user_ts on public.workout_sessions(user_id, ts desc);

-- 3. Meal Logs
create table if not exists public.meal_logs (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  date_iso text not null,
  name text not null,
  name_ar text not null default '',
  name_en text not null default '',
  cal int not null default 0,
  protein int not null default 0,
  carbs int not null default 0,
  fat int not null default 0,
  meal_type text not null default 'lunch' check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  servings numeric(5,2) not null default 1,
  barcode text default '',
  source text not null default 'manual' check (source in ('manual', 'preset', 'scanner', 'barcode', 'ai_cam', 'ai_label', 'budget', 'custom', 'auto')),
  updated_at timestamptz not null default now()
);
create index if not exists idx_meals_user_date on public.meal_logs(user_id, date_iso desc);

-- 3b. Custom User Foods & Local Barcodes
create table if not exists public.custom_foods (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  name_ar text not null,
  name_en text not null default '',
  serving_label text not null default '100g',
  cal int not null default 0,
  protein int not null default 0,
  carbs int not null default 0,
  fat int not null default 0,
  cost_egp int not null default 0,
  barcode text default '',
  updated_at timestamptz not null default now()
);
create index if not exists idx_custom_foods_user on public.custom_foods(user_id);

-- 4. Body Measurements & Weight Logs
create table if not exists public.body_logs (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  date_iso text not null,
  weight_kg numeric(6,2) not null,
  chest_cm numeric(6,2),
  waist_cm numeric(6,2),
  arm_cm numeric(6,2),
  updated_at timestamptz not null default now()
);
create index if not exists idx_body_logs_user_date on public.body_logs(user_id, date_iso asc);

-- 5. Exercise Personal Bests (e1RM)
create table if not exists public.exercise_bests (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id text not null,
  best_weight numeric(6,2) not null default 0,
  best_reps int not null default 0,
  e1rm numeric(8,2) not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists idx_bests_user on public.exercise_bests(user_id);

-- 6. Custom User Exercises
create table if not exists public.custom_exercises (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  split_id text not null,
  day_index int not null default 0,
  name text not null,
  name_ar text not null default '',
  name_en text not null default '',
  muscle_group text not null default 'Full Body',
  equipment text not null default 'Bodyweight',
  difficulty text not null default 'Intermediate',
  short_video_url text not null default '',
  execution_steps jsonb not null default '[]'::jsonb,
  form_cues jsonb not null default '[]'::jsonb,
  sets int not null default 3,
  reps text not null default '10-12',
  updated_at timestamptz not null default now()
);
create index if not exists idx_custom_ex_user on public.custom_exercises(user_id);

-- 6b. Built-in & Coach Custom Exercises Library (Amaino)
create table if not exists public.exercises (
  id text primary key,
  name_en text not null,
  name_ar text not null,
  muscle_group text not null,
  secondary_muscles text[] not null default '{}',
  equipment text not null,
  difficulty text not null default 'Intermediate' check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  image_url text not null default '',
  short_video_url text default '',
  execution_steps text[] not null default '{}',
  form_cues text[] not null default '{}',
  is_custom boolean not null default false,
  coach_id uuid references public.profiles(id) on delete cascade,
  assigned_client_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_exercises_muscle on public.exercises(muscle_group);
create index if not exists idx_exercises_coach on public.exercises(coach_id) where is_custom = true;

-- 7. Coach Clients (B2B Trainer Dashboard)
create table if not exists public.coach_clients (
  id text primary key,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  trainee_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null default '',
  status text not null default 'active' check (status in ('active', 'needs_attention', 'at_risk', 'paused')),
  goal text not null default 'bulk' check (goal in ('bulk', 'cut', 'maint')),
  target_kcal int not null default 2500,
  target_protein int not null default 165,
  target_carbs int not null default 280,
  target_fat int not null default 70,
  split_id text not null default 'ul4',
  notes text default '',
  tags text[] not null default '{}',
  current_weight_kg numeric(6,2) not null default 75,
  start_weight_kg numeric(6,2) not null default 75,
  waist_cm numeric(6,2),
  chest_cm numeric(6,2),
  arm_cm numeric(6,2),
  workout_done_today boolean not null default false,
  meals_logged_today boolean not null default false,
  today_kcal_logged int not null default 0,
  streak_days int not null default 0,
  weight_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists idx_coach_clients_coach on public.coach_clients(coach_id);

-- 8. Coach Program & Macro Assignments
create table if not exists public.coach_assignments (
  id text primary key,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  trainee_id uuid references public.profiles(id) on delete set null,
  client_id text not null references public.coach_clients(id) on delete cascade,
  split_id text not null,
  target_kcal int not null,
  target_protein int not null default 165,
  target_carbs int not null default 280,
  target_fat int not null default 70,
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_assignments_client on public.coach_assignments(client_id, created_at desc);

-- 9. Coach <-> Trainee Messages
create table if not exists public.coach_messages (
  id text primary key,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  trainee_id uuid references public.profiles(id) on delete set null,
  client_id text not null references public.coach_clients(id) on delete cascade,
  sender_role text not null check (sender_role in ('coach', 'trainee')),
  sender_name text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_client on public.coach_messages(client_id, created_at asc);

-- 10. Progress Photos Metadata
create table if not exists public.progress_photos (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  date_iso text not null,
  storage_path text not null default '',
  public_url text not null default '',
  updated_at timestamptz not null default now()
);
create index if not exists idx_photos_user on public.progress_photos(user_id, date_iso asc);

-- ============================================================
-- Auto-create Profile Row on New Auth Signup & Link Existing Coach Client by Email
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'Athlete'), '@', 1)),
    case when (new.raw_user_meta_data->>'role') = 'coach' then 'coach' else 'trainee' end
  )
  on conflict (id) do nothing;

  update public.coach_clients
  set trainee_id = new.id
  where lower(email) = lower(coalesce(new.email, '')) and trainee_id is null;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- Helper Function: Check if Current User is a Coach
-- ============================================================
create or replace function public.is_coach()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'coach'
  );
$$;

-- ============================================================
-- Row Level Security (RLS) Policies
-- ============================================================
alter table public.profiles enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.meal_logs enable row level security;
alter table public.custom_foods enable row level security;
alter table public.body_logs enable row level security;
alter table public.exercise_bests enable row level security;
alter table public.custom_exercises enable row level security;
alter table public.exercises enable row level security;
alter table public.coach_clients enable row level security;
alter table public.coach_assignments enable row level security;
alter table public.coach_messages enable row level security;
alter table public.progress_photos enable row level security;

drop policy if exists "profiles_own_all" on public.profiles;
create policy "profiles_own_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_coach_read_trainees" on public.profiles;
create policy "profiles_coach_read_trainees" on public.profiles
  for select using (
    exists (
      select 1 from public.coach_clients c
      where c.coach_id = auth.uid() and c.trainee_id = profiles.id
    )
  );

drop policy if exists "workouts_own_all" on public.workout_sessions;
create policy "workouts_own_all" on public.workout_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workouts_coach_read" on public.workout_sessions;
create policy "workouts_coach_read" on public.workout_sessions
  for select using (
    exists (
      select 1 from public.coach_clients c
      where c.coach_id = auth.uid() and c.trainee_id = workout_sessions.user_id
    )
  );

drop policy if exists "exercises_base_public_read" on public.exercises;
create policy "exercises_base_public_read" on public.exercises
  for select using (is_custom = false);

drop policy if exists "exercises_coach_manage_custom" on public.exercises;
create policy "exercises_coach_manage_custom" on public.exercises
  for all using (is_custom = true and auth.uid() = coach_id and public.is_coach())
  with check (is_custom = true and auth.uid() = coach_id and public.is_coach());

drop policy if exists "exercises_trainee_read_coach_custom" on public.exercises;
create policy "exercises_trainee_read_coach_custom" on public.exercises
  for select using (
    is_custom = true
    and exists (
      select 1 from public.coach_clients c
      where c.coach_id = exercises.coach_id and c.trainee_id = auth.uid()
    )
  );

drop policy if exists "meals_own_all" on public.meal_logs;
create policy "meals_own_all" on public.meal_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "meals_coach_read" on public.meal_logs;
create policy "meals_coach_read" on public.meal_logs
  for select using (
    exists (
      select 1 from public.coach_clients c
      where c.coach_id = auth.uid() and c.trainee_id = meal_logs.user_id
    )
  );

drop policy if exists "custom_foods_own_all" on public.custom_foods;
create policy "custom_foods_own_all" on public.custom_foods
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "body_logs_own_all" on public.body_logs;
create policy "body_logs_own_all" on public.body_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "body_logs_coach_read" on public.body_logs;
create policy "body_logs_coach_read" on public.body_logs
  for select using (
    exists (
      select 1 from public.coach_clients c
      where c.coach_id = auth.uid() and c.trainee_id = body_logs.user_id
    )
  );

drop policy if exists "bests_own_all" on public.exercise_bests;
create policy "bests_own_all" on public.exercise_bests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "custom_ex_own_all" on public.custom_exercises;
create policy "custom_ex_own_all" on public.custom_exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "coach_clients_coach_only" on public.coach_clients;
create policy "coach_clients_coach_only" on public.coach_clients
  for all using (auth.uid() = coach_id and public.is_coach())
  with check (auth.uid() = coach_id and public.is_coach());

drop policy if exists "coach_assignments_coach_all" on public.coach_assignments;
create policy "coach_assignments_coach_all" on public.coach_assignments
  for all using (auth.uid() = coach_id and public.is_coach())
  with check (auth.uid() = coach_id and public.is_coach());

drop policy if exists "coach_assignments_trainee_read" on public.coach_assignments;
create policy "coach_assignments_trainee_read" on public.coach_assignments
  for select using (auth.uid() = trainee_id);

drop policy if exists "coach_messages_coach_all" on public.coach_messages;
create policy "coach_messages_coach_all" on public.coach_messages
  for all using (auth.uid() = coach_id and public.is_coach())
  with check (auth.uid() = coach_id and public.is_coach());

drop policy if exists "coach_messages_trainee_rw" on public.coach_messages;
create policy "coach_messages_trainee_rw" on public.coach_messages
  for select using (auth.uid() = trainee_id);

drop policy if exists "coach_messages_trainee_insert" on public.coach_messages;
create policy "coach_messages_trainee_insert" on public.coach_messages
  for insert with check (auth.uid() = trainee_id and sender_role = 'trainee');

drop policy if exists "photos_own_all" on public.progress_photos;
create policy "photos_own_all" on public.progress_photos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- Storage Bucket for Progress Photos
-- ============================================================
insert into storage.buckets (id, name, public)
values ('progress-photos', 'progress-photos', false)
on conflict (id) do nothing;

drop policy if exists "progress_photos_bucket_own" on storage.objects;
create policy "progress_photos_bucket_own" on storage.objects
  for all using (
    bucket_id = 'progress-photos' and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'progress-photos' and auth.uid()::text = (storage.foldername(name))[1]
  );
