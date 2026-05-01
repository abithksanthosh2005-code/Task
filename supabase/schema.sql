-- TaskFlow Supabase schema setup
-- Run this in Supabase SQL Editor for your current project.

create extension if not exists pgcrypto;

-- SECURITY DEFINER helpers to avoid recursive RLS checks
create or replace function public.is_project_member(_project_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = _project_id
      and pm.user_id = _user_id
  );
$$;

create or replace function public.is_project_admin(_project_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = _project_id
      and pm.user_id = _user_id
      and pm.role = 'admin'
  );
$$;

create or replace function public.is_project_creator(_project_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = _project_id
      and p.created_by = _user_id
  );
$$;

-- Generic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Keep a profile row in sync for each auth user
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
    coalesce(new.raw_user_meta_data ->> 'full_name', null)
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    updated_at = now();

  return new;
end;
$$;

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  description text,
  status text not null default 'active'
    check (status in ('active', 'completed', 'archived')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- Project members
create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  unique (project_id, user_id)
);

-- Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text,
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'review', 'done')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- Helpful indexes
create index if not exists idx_project_members_user_id on public.project_members(user_id);
create index if not exists idx_project_members_project_id on public.project_members(project_id);
create index if not exists idx_tasks_project_id on public.tasks(project_id);
create index if not exists idx_tasks_assigned_to on public.tasks(assigned_to);
create index if not exists idx_tasks_due_date on public.tasks(due_date);
create index if not exists idx_projects_created_by on public.projects(created_by);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;

-- Drop old policies (idempotent reruns)
drop policy if exists profiles_select_authenticated on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;

drop policy if exists projects_select_member_or_creator on public.projects;
drop policy if exists projects_insert_creator_only on public.projects;
drop policy if exists projects_update_admin_or_creator on public.projects;
drop policy if exists projects_delete_admin_or_creator on public.projects;

drop policy if exists project_members_select_same_project_member on public.project_members;
drop policy if exists project_members_insert_admin_or_creator_self_admin on public.project_members;
drop policy if exists project_members_update_admin_only on public.project_members;
drop policy if exists project_members_delete_admin_or_self on public.project_members;

drop policy if exists tasks_select_project_member on public.tasks;
drop policy if exists tasks_insert_project_member on public.tasks;
drop policy if exists tasks_update_project_member on public.tasks;
drop policy if exists tasks_delete_admin_or_creator on public.tasks;

-- profiles policies
create policy profiles_select_authenticated
on public.profiles
for select
to authenticated
using (auth.uid() is not null);

create policy profiles_insert_own
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

create policy profiles_update_own
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- projects policies
create policy projects_select_member_or_creator
on public.projects
for select
to authenticated
using (
  created_by = auth.uid() or public.is_project_member(id, auth.uid())
);

create policy projects_insert_creator_only
on public.projects
for insert
to authenticated
with check (created_by = auth.uid());

create policy projects_update_admin_or_creator
on public.projects
for update
to authenticated
using (
  created_by = auth.uid() or public.is_project_admin(id, auth.uid())
)
with check (
  created_by = auth.uid() or public.is_project_admin(id, auth.uid())
);

create policy projects_delete_admin_or_creator
on public.projects
for delete
to authenticated
using (
  created_by = auth.uid() or public.is_project_admin(id, auth.uid())
);

-- project_members policies
create policy project_members_select_same_project_member
on public.project_members
for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_project_member(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
);

create policy project_members_insert_admin_or_creator_self_admin
on public.project_members
for insert
to authenticated
with check (
  (
    public.is_project_admin(project_id, auth.uid())
    or public.is_project_creator(project_id, auth.uid())
  )
  or (
    user_id = auth.uid()
    and role = 'admin'
    and public.is_project_creator(project_id, auth.uid())
  )
);

create policy project_members_update_admin_only
on public.project_members
for update
to authenticated
using (
  public.is_project_admin(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
)
with check (
  public.is_project_admin(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
);

create policy project_members_delete_admin_or_self
on public.project_members
for delete
to authenticated
using (
  user_id = auth.uid()
  or public.is_project_admin(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
);

-- tasks policies
create policy tasks_select_project_member
on public.tasks
for select
to authenticated
using (
  public.is_project_member(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
);

create policy tasks_insert_project_member
on public.tasks
for insert
to authenticated
with check (
  created_by = auth.uid()
  and (
    public.is_project_member(project_id, auth.uid())
    or public.is_project_creator(project_id, auth.uid())
  )
);

create policy tasks_update_project_member
on public.tasks
for update
to authenticated
using (
  public.is_project_member(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
)
with check (
  public.is_project_member(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
);

create policy tasks_delete_admin_or_creator
on public.tasks
for delete
to authenticated
using (
  created_by = auth.uid()
  or public.is_project_admin(project_id, auth.uid())
  or public.is_project_creator(project_id, auth.uid())
);

-- If PostgREST cache seems stale after running this script:
-- select pg_notify('pgrst', 'reload schema');
