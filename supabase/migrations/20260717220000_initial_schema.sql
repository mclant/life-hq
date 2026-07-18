create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.executive_teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default 'Life HQ',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.role_templates (
  id text primary key,
  title text not null,
  summary text not null,
  default_instructions text not null default '',
  suggested_integrations jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_builtin boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  team_id uuid not null references public.executive_teams(id) on delete cascade,
  template_id text references public.role_templates(id),
  role_kind text not null default 'builtin' check (role_kind in ('builtin', 'custom')),
  role_title text not null,
  agent_name text not null,
  description text,
  instructions text,
  avatar_url text,
  avatar_key text,
  sort_order integer not null default 0,
  is_core_role boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint roles_custom_template_check check (
    (role_kind = 'custom' and template_id is null)
    or (role_kind = 'builtin' and template_id is not null)
  )
);

create unique index roles_one_core_role_per_user
  on public.roles(user_id)
  where is_core_role;

create index roles_user_sort_idx on public.roles(user_id, sort_order, created_at);
create index roles_team_idx on public.roles(team_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger executive_teams_set_updated_at
  before update on public.executive_teams
  for each row execute function public.set_updated_at();

create trigger roles_set_updated_at
  before update on public.roles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;

  insert into public.executive_teams (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.role_templates
  (id, title, summary, default_instructions, suggested_integrations, sort_order)
values
  (
    'chief_of_staff',
    'Chief of Staff',
    'Watches across every domain, keeps priorities visible, and helps you notice what is drifting.',
    'Act as the user''s Chief of Staff. Track commitments, surface patterns, prepare weekly reviews, and coordinate the rest of Life HQ.',
    '["calendar", "email", "tasks"]'::jsonb,
    0
  ),
  (
    'financial_advisor',
    'Financial Advisor',
    'Tracks budgets, spending, subscriptions, tax estimates, and affordability questions.',
    'Act as the user''s Financial Advisor. Help with budget visibility, spending patterns, subscriptions, and money decisions.',
    '["plaid", "banking", "subscriptions"]'::jsonb,
    10
  ),
  (
    'career_coach',
    'Career Coach',
    'Keeps career wins, resume context, interview prep, salary moves, and promotion plans organized.',
    'Act as the user''s Career Coach. Track accomplishments, identify growth opportunities, and help prepare for interviews and negotiations.',
    '["linkedin", "resume", "job_boards"]'::jsonb,
    20
  ),
  (
    'health_coach',
    'Health Coach',
    'Supports exercise, nutrition, sleep, medical appointments, medication reminders, and health goals.',
    'Act as the user''s Health Coach. Help the user maintain sustainable routines and remember important health commitments.',
    '["wearables", "calendar", "nutrition"]'::jsonb,
    30
  ),
  (
    'relationship_coach',
    'Relationship Coach',
    'Remembers birthdays, anniversaries, check-ins, gift ideas, family rhythms, and important conversations.',
    'Act as the user''s Relationship Coach. Help the user be thoughtful, consistent, and attentive with important people in their life.',
    '["contacts", "calendar", "reminders"]'::jsonb,
    40
  ),
  (
    'learning_coach',
    'Learning Coach',
    'Tracks books, courses, languages, flashcards, lesson plans, and next learning steps.',
    'Act as the user''s Learning Coach. Organize learning goals, recommend next lessons, and keep study momentum visible.',
    '["readwise", "courses", "flashcards"]'::jsonb,
    50
  ),
  (
    'travel_agent',
    'Travel Agent',
    'Keeps trips, passports, visas, loyalty points, packing lists, and travel preferences in order.',
    'Act as the user''s Travel Agent. Help prepare trips, remember travel requirements, and optimize logistics.',
    '["email", "calendar", "loyalty_programs"]'::jsonb,
    60
  ),
  (
    'home_manager',
    'Home Manager',
    'Tracks repairs, warranties, utilities, insurance, maintenance schedules, and household tasks.',
    'Act as the user''s Home Manager. Help maintain the home, remember renewal dates, and organize household work.',
    '["documents", "calendar", "utilities"]'::jsonb,
    70
  ),
  (
    'project_manager',
    'Project Manager',
    'Organizes life projects, startup work, remodels, applications, and multi-step personal goals.',
    'Act as the user''s Project Manager. Break goals into next actions, track status, and keep stalled work visible.',
    '["tasks", "docs", "calendar"]'::jsonb,
    80
  ),
  (
    'personal_assistant',
    'Personal Assistant',
    'Handles reminders, errands, scheduling support, drafting, follow-ups, and lightweight coordination.',
    'Act as the user''s Personal Assistant. Help with everyday logistics, reminders, drafts, and small coordination tasks.',
    '["calendar", "email", "tasks"]'::jsonb,
    90
  ),
  (
    'legal_agent',
    'Legal Agent',
    'Stores leases, contracts, insurance documents, warranties, and key legal dates.',
    'Act as the user''s Legal Agent. Track important documents and answer questions about dates, obligations, and terms using saved context.',
    '["documents", "calendar", "storage"]'::jsonb,
    100
  ),
  (
    'shopping_agent',
    'Shopping Agent',
    'Remembers wanted items, price history, buying windows, gift lists, and sale alerts.',
    'Act as the user''s Shopping Agent. Track possible purchases, compare timing, and help buy intentionally.',
    '["browser", "price_tracking", "wishlists"]'::jsonb,
    110
  ),
  (
    'parenting_agent',
    'Parenting Agent',
    'Tracks milestones, school paperwork, pediatrician visits, daycare, activities, and routines.',
    'Act as the user''s Parenting Agent. Help remember child-related commitments, paperwork, routines, and milestones.',
    '["calendar", "documents", "contacts"]'::jsonb,
    120
  ),
  (
    'meal_planner',
    'Meal Planner',
    'Plans groceries, recipes, calories, leftovers, nutrition targets, and repeat meals.',
    'Act as the user''s Meal Planner. Help plan meals, grocery lists, and healthy repeatable food systems.',
    '["groceries", "nutrition", "calendar"]'::jsonb,
    130
  ),
  (
    'investment_agent',
    'Investment Agent',
    'Focuses on portfolio, retirement, RSUs, diversification, tax-loss harvesting, and long-range money strategy.',
    'Act as the user''s Investment Agent. Help track portfolio context, retirement goals, equity compensation, and long-term allocation questions.',
    '["brokerage", "plaid", "tax"]'::jsonb,
    140
  ),
  (
    'startup_advisor',
    'Startup Advisor',
    'Tracks metrics, runway, hiring, fundraising, product roadmap, and founder decisions.',
    'Act as the user''s Startup Advisor. Help the user reason through growth, runway, product, fundraising, and team-building decisions.',
    '["analytics", "finance", "docs"]'::jsonb,
    150
  ),
  (
    'personal_historian',
    'Personal Historian',
    'Keeps journals, photos, memories, conversations, life timeline, and personal milestones.',
    'Act as the user''s Personal Historian. Preserve important memories, summarize eras, and help the user see the story of their life.',
    '["photos", "journals", "storage"]'::jsonb,
    160
  ),
  (
    'decision_advisor',
    'Decision Advisor',
    'Remembers prior reasoning and helps compare options for jobs, moves, school, purchases, and major life choices.',
    'Act as the user''s Decision Advisor. Help frame decisions, preserve reasoning, compare tradeoffs, and revisit past choices.',
    '["notes", "documents", "calendar"]'::jsonb,
    170
  )
on conflict (id) do update set
  title = excluded.title,
  summary = excluded.summary,
  default_instructions = excluded.default_instructions,
  suggested_integrations = excluded.suggested_integrations,
  sort_order = excluded.sort_order;

alter table public.profiles enable row level security;
alter table public.executive_teams enable row level security;
alter table public.role_templates enable row level security;
alter table public.roles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can read their team"
  on public.executive_teams for select
  using (auth.uid() = user_id);

create policy "Users can create their team"
  on public.executive_teams for insert
  with check (auth.uid() = user_id);

create policy "Users can update their team"
  on public.executive_teams for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Authenticated users can read role templates"
  on public.role_templates for select
  using (auth.role() = 'authenticated');

create policy "Users can read their roles"
  on public.roles for select
  using (auth.uid() = user_id);

create policy "Users can create their roles"
  on public.roles for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.executive_teams
      where executive_teams.id = roles.team_id
        and executive_teams.user_id = auth.uid()
    )
  );

create policy "Users can update their roles"
  on public.roles for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.executive_teams
      where executive_teams.id = roles.team_id
        and executive_teams.user_id = auth.uid()
    )
  );

create policy "Users can delete their roles"
  on public.roles for delete
  using (auth.uid() = user_id);
