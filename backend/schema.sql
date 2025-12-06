create extension if not exists pgcrypto;

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  owner_id uuid,
  stage text,
  name text,
  email text,
  phone text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  lead_id uuid not null references leads(id) on delete cascade,
  program text,
  status text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create type task_type_enum as enum ('call','email','review');
create type task_status_enum as enum ('pending','in_progress','completed');

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  application_id uuid not null references applications(id) on delete cascade,
  type task_type_enum not null,
  status task_status_enum not null default 'pending',
  due_at timestamptz not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  check (due_at >= created_at)
);

-- Indexes for common queries
create index if not exists idx_leads_tenant_owner_stage on leads (tenant_id, owner_id, stage);
create index if not exists idx_applications_tenant_lead on applications (tenant_id, lead_id);
create index if not exists idx_tasks_tenant_due_status on tasks (tenant_id, due_at, status);
