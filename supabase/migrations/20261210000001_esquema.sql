-- Easy Health: esquema inicial do piloto.
-- Toda linha pertence a um município; as que dizem respeito a uma UBS levam
-- também health_unit_id, para que o RLS isole UBS sem joins.


-- ---------------------------------------------------------------------------
-- Estrutura do município
-- ---------------------------------------------------------------------------

create table public.municipalities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  state char(2) not null,
  timezone text not null default 'America/Sao_Paulo',
  created_at timestamptz not null default now()
);

create table public.health_units (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  name text not null,
  code text,
  created_at timestamptz not null default now(),
  unique (municipality_id, name)
);
create index on public.health_units (municipality_id);

-- Papéis: gestao vê todas as UBS do município; os demais só a sua UBS.
create type public.user_role as enum ('admin', 'gestao', 'coordenacao', 'recepcao', 'enfermagem');

-- Convite: só quem foi convidado consegue entrar (o perfil nasce do convite).
create table public.invites (
  email text primary key check (email = lower(email)),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid references public.health_units (id) on delete cascade,
  full_name text not null,
  role public.user_role not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid references public.health_units (id) on delete set null,
  full_name text not null,
  role public.user_role not null,
  created_at timestamptz not null default now()
);
create index on public.profiles (municipality_id);

-- ---------------------------------------------------------------------------
-- Cidadãos, contatos e agendamentos (vêm da planilha da UBS)
-- ---------------------------------------------------------------------------

create table public.imports (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  file_name text not null,
  row_count integer not null default 0,
  rejected_count integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.imports (municipality_id, health_unit_id);

create table public.citizens (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  external_id text not null,
  full_name text not null,
  birth_date date not null,
  cns text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (municipality_id, external_id)
);
create index on public.citizens (municipality_id, health_unit_id);

create type public.contact_status as enum (
  'pendente', 'validado', 'desatualizado', 'terceiro', 'invalido', 'nao_atendeu', 'recusa', 'revisao_manual'
);

create table public.citizen_contacts (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  citizen_id uuid not null references public.citizens (id) on delete cascade,
  phone text not null check (phone ~ '^\+55[0-9]{10,11}$'),
  position smallint not null default 1 check (position in (1, 2)),
  status public.contact_status not null default 'pendente',
  -- Número que um terceiro informou na ligação. Nunca substitui o cadastro oficial sozinho.
  reported_phone text,
  updated_at timestamptz not null default now(),
  unique (citizen_id, phone)
);
create index on public.citizen_contacts (municipality_id, health_unit_id);

create type public.appointment_kind as enum ('consulta', 'exame', 'procedimento');
create type public.appointment_result as enum ('pendente', 'confirmado', 'reagendar', 'cancelar', 'sem_contato');

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  citizen_id uuid not null references public.citizens (id) on delete cascade,
  import_id uuid references public.imports (id) on delete set null,
  scheduled_at timestamptz not null,
  kind public.appointment_kind not null,
  specialty text,
  result public.appointment_result not null default 'pendente',
  slot_released_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (citizen_id, scheduled_at)
);
create index on public.appointments (municipality_id, health_unit_id, scheduled_at);
create index on public.appointments (import_id);

-- Recusa de contato: vale para todas as campanhas do município.
create table public.contact_preferences (
  citizen_id uuid primary key references public.citizens (id) on delete cascade,
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  opted_out_at timestamptz not null default now(),
  reason text
);

-- ---------------------------------------------------------------------------
-- Campanhas e ligações
-- ---------------------------------------------------------------------------

create type public.campaign_kind as enum ('confirmacao', 'higienizacao');
create type public.campaign_status as enum ('rascunho', 'agendada', 'em_andamento', 'pausada', 'concluida', 'cancelada');

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  import_id uuid references public.imports (id) on delete set null,
  name text not null,
  kind public.campaign_kind not null,
  status public.campaign_status not null default 'rascunho',
  window_start time not null default '08:00',
  window_end time not null default '18:00',
  -- 1 = segunda ... 7 = domingo (ISO)
  weekdays smallint[] not null default '{1,2,3,4,5}',
  max_attempts smallint not null default 3 check (max_attempts between 1 and 10),
  retry_interval_minutes integer not null default 120 check (retry_interval_minutes >= 15),
  max_concurrent smallint not null default 10 check (max_concurrent between 1 and 90),
  cost_limit_cents integer not null check (cost_limit_cents > 0),
  use_secondary_phone boolean not null default true,
  agent_id text,
  starts_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (window_start < window_end)
);
create index on public.campaigns (municipality_id, health_unit_id, status);

create type public.recipient_status as enum ('na_fila', 'em_ligacao', 'concluido', 'sem_contato', 'bloqueado');

create table public.campaign_recipients (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  citizen_id uuid not null references public.citizens (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  status public.recipient_status not null default 'na_fila',
  attempts smallint not null default 0,
  next_attempt_at timestamptz,
  -- Uma pessoa recebe no máximo uma linha por campanha: impede ligações duplicadas.
  unique (campaign_id, citizen_id)
);
create index on public.campaign_recipients (campaign_id, status, next_attempt_at);

create type public.call_status as enum ('iniciada', 'atendida', 'nao_atendeu', 'ocupado', 'falhou');

create table public.call_attempts (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  recipient_id uuid not null references public.campaign_recipients (id) on delete cascade,
  phone text not null,
  conversation_id text unique,
  status public.call_status not null default 'iniciada',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer,
  cost_cents integer not null default 0
);
create index on public.call_attempts (municipality_id, started_at);
create index on public.call_attempts (recipient_id);

create table public.interaction_results (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  call_attempt_id uuid not null unique references public.call_attempts (id) on delete cascade,
  appointment_result public.appointment_result,
  contact_status public.contact_status,
  -- Resumo curto e sem dado clínico, só para a equipe agir.
  summary text,
  needs_human boolean not null default false,
  created_at timestamptz not null default now()
);

create type public.task_kind as enum ('urgencia', 'reagendamento', 'terceiro', 'demanda_clinica', 'revisao_manual');
create type public.task_status as enum ('aberta', 'em_andamento', 'resolvida');

create table public.follow_up_tasks (
  id uuid primary key default gen_random_uuid(),
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  health_unit_id uuid not null references public.health_units (id) on delete cascade,
  citizen_id uuid not null references public.citizens (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  campaign_id uuid references public.campaigns (id) on delete set null,
  kind public.task_kind not null,
  summary text not null,
  status public.task_status not null default 'aberta',
  assigned_to uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index on public.follow_up_tasks (municipality_id, health_unit_id, status);

-- ---------------------------------------------------------------------------
-- Auditoria
-- ---------------------------------------------------------------------------

create table public.audit_logs (
  id bigint generated always as identity primary key,
  municipality_id uuid not null references public.municipalities (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.audit_logs (municipality_id, created_at desc);

-- updated_at automático
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger citizens_touch before update on public.citizens
  for each row execute function public.touch_updated_at();
create trigger citizen_contacts_touch before update on public.citizen_contacts
  for each row execute function public.touch_updated_at();
create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();
