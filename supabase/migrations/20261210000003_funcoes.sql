-- Easy Health: operações do painel e visões para os indicadores.

-- ---------------------------------------------------------------------------
-- Importação da planilha da UBS (linhas já validadas pelo servidor)
-- Roda com as permissões de quem chamou: o RLS continua valendo.
-- ---------------------------------------------------------------------------

create function public.importar_agendamentos(
  p_health_unit_id uuid,
  p_file_name text,
  p_rows jsonb,
  p_rejected integer default 0
) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_municipality uuid := public.current_municipality_id();
  v_tz text;
  v_import uuid;
  v_citizen uuid;
  r jsonb;
  v_count integer := 0;
begin
  if v_municipality is null or not public.can_manage(v_municipality, p_health_unit_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'planilha_vazia' using errcode = '22023';
  end if;

  select m.timezone into v_tz from public.municipalities m where m.id = v_municipality;

  insert into public.imports (municipality_id, health_unit_id, file_name, row_count, rejected_count, created_by)
  values (v_municipality, p_health_unit_id, p_file_name, jsonb_array_length(p_rows), p_rejected, (select auth.uid()))
  returning id into v_import;

  for r in select value from jsonb_array_elements(p_rows) loop
    insert into public.citizens (municipality_id, health_unit_id, external_id, full_name, birth_date, cns)
    values (
      v_municipality, p_health_unit_id, r->>'id_municipio', r->>'nome_completo',
      (r->>'data_nascimento')::date, nullif(r->>'cns', '')
    )
    on conflict (municipality_id, external_id) do update
      set full_name = excluded.full_name,
          birth_date = excluded.birth_date,
          cns = coalesce(excluded.cns, public.citizens.cns)
    returning id into v_citizen;

    insert into public.citizen_contacts (municipality_id, health_unit_id, citizen_id, phone, position)
    values (v_municipality, p_health_unit_id, v_citizen, r->>'telefone_1', 1)
    on conflict (citizen_id, phone) do update set position = 1;

    if coalesce(r->>'telefone_2', '') <> '' then
      insert into public.citizen_contacts (municipality_id, health_unit_id, citizen_id, phone, position)
      values (v_municipality, p_health_unit_id, v_citizen, r->>'telefone_2', 2)
      on conflict (citizen_id, phone) do nothing;
    end if;

    insert into public.appointments (
      municipality_id, health_unit_id, citizen_id, import_id, scheduled_at, kind, specialty
    ) values (
      v_municipality, p_health_unit_id, v_citizen, v_import,
      ((r->>'data_hora')::timestamp at time zone v_tz),
      (r->>'tipo_atendimento')::public.appointment_kind,
      nullif(r->>'especialidade', '')
    )
    on conflict (citizen_id, scheduled_at) do update
      set import_id = excluded.import_id,
          kind = excluded.kind,
          specialty = excluded.specialty;

    v_count := v_count + 1;
  end loop;

  insert into public.audit_logs (municipality_id, actor_id, action, entity, entity_id, details)
  values (v_municipality, (select auth.uid()), 'importar_planilha', 'imports', v_import,
          jsonb_build_object('arquivo', p_file_name, 'linhas', v_count, 'rejeitadas', p_rejected));

  return jsonb_build_object('import_id', v_import, 'linhas', v_count);
end;
$$;

-- ---------------------------------------------------------------------------
-- Criação de campanha a partir de uma importação
-- Quem recusou contato entra como "bloqueado" e nunca recebe ligação.
-- ---------------------------------------------------------------------------

create function public.criar_campanha(
  p_import_id uuid,
  p_name text,
  p_kind public.campaign_kind,
  p_window_start time,
  p_window_end time,
  p_weekdays smallint[],
  p_max_attempts smallint,
  p_retry_interval_minutes integer,
  p_max_concurrent smallint,
  p_cost_limit_cents integer,
  p_use_secondary_phone boolean,
  p_starts_at timestamptz
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_import public.imports;
  v_campaign uuid;
begin
  select * into v_import from public.imports where id = p_import_id;
  if not found or not public.can_manage(v_import.municipality_id, v_import.health_unit_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;

  insert into public.campaigns (
    municipality_id, health_unit_id, import_id, name, kind, status,
    window_start, window_end, weekdays, max_attempts, retry_interval_minutes,
    max_concurrent, cost_limit_cents, use_secondary_phone, starts_at, created_by
  ) values (
    v_import.municipality_id, v_import.health_unit_id, p_import_id, p_name, p_kind, 'agendada',
    p_window_start, p_window_end, p_weekdays, p_max_attempts, p_retry_interval_minutes,
    p_max_concurrent, p_cost_limit_cents, p_use_secondary_phone, p_starts_at, (select auth.uid())
  ) returning id into v_campaign;

  -- Uma linha por pessoa: na confirmação, vale o agendamento futuro mais próximo.
  insert into public.campaign_recipients (
    municipality_id, health_unit_id, campaign_id, citizen_id, appointment_id, status, next_attempt_at
  )
  select distinct on (a.citizen_id)
    a.municipality_id, a.health_unit_id, v_campaign, a.citizen_id,
    case when p_kind = 'confirmacao' then a.id end,
    case when cp.citizen_id is null then 'na_fila'::public.recipient_status else 'bloqueado' end,
    p_starts_at
  from public.appointments a
  left join public.contact_preferences cp on cp.citizen_id = a.citizen_id
  where a.import_id = p_import_id
    and (p_kind <> 'confirmacao' or (a.result = 'pendente' and a.scheduled_at > now()))
  order by a.citizen_id, a.scheduled_at;

  insert into public.audit_logs (municipality_id, actor_id, action, entity, entity_id, details)
  values (v_import.municipality_id, (select auth.uid()), 'criar_campanha', 'campaigns', v_campaign,
          jsonb_build_object('nome', p_name, 'tipo', p_kind));

  return v_campaign;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ações da equipe: só alteram os campos necessários
-- ---------------------------------------------------------------------------

create function public.liberar_vaga(p_appointment_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_appt public.appointments;
begin
  select * into v_appt from public.appointments where id = p_appointment_id;
  if not found or not public.can_see(v_appt.municipality_id, v_appt.health_unit_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if v_appt.result <> 'cancelar' then
    raise exception 'agendamento_nao_cancelado' using errcode = '22023';
  end if;
  update public.appointments set slot_released_at = coalesce(slot_released_at, now()) where id = p_appointment_id;
  insert into public.audit_logs (municipality_id, actor_id, action, entity, entity_id)
  values (v_appt.municipality_id, (select auth.uid()), 'liberar_vaga', 'appointments', p_appointment_id);
end;
$$;

create function public.atualizar_pendencia(p_task_id uuid, p_acao text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_task public.follow_up_tasks;
begin
  select * into v_task from public.follow_up_tasks where id = p_task_id;
  if not found or not public.can_see(v_task.municipality_id, v_task.health_unit_id) then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_acao = 'assumir' then
    update public.follow_up_tasks
      set assigned_to = (select auth.uid()), status = 'em_andamento'
      where id = p_task_id and status <> 'resolvida';
  elsif p_acao = 'resolver' then
    update public.follow_up_tasks
      set status = 'resolvida', resolved_at = now(), assigned_to = coalesce(assigned_to, (select auth.uid()))
      where id = p_task_id;
  else
    raise exception 'acao_invalida' using errcode = '22023';
  end if;
  insert into public.audit_logs (municipality_id, actor_id, action, entity, entity_id)
  values (v_task.municipality_id, (select auth.uid()), p_acao || '_pendencia', 'follow_up_tasks', p_task_id);
end;
$$;

revoke execute on function public.importar_agendamentos(uuid, text, jsonb, integer) from public, anon;
revoke execute on function public.criar_campanha(uuid, text, public.campaign_kind, time, time, smallint[], smallint, integer, smallint, integer, boolean, timestamptz) from public, anon;
revoke execute on function public.liberar_vaga(uuid) from public, anon;
revoke execute on function public.atualizar_pendencia(uuid, text) from public, anon;
grant execute on function public.importar_agendamentos(uuid, text, jsonb, integer) to authenticated;
grant execute on function public.criar_campanha(uuid, text, public.campaign_kind, time, time, smallint[], smallint, integer, smallint, integer, boolean, timestamptz) to authenticated;
grant execute on function public.liberar_vaga(uuid) to authenticated;
grant execute on function public.atualizar_pendencia(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Visões (respeitam o RLS de quem consulta)
-- ---------------------------------------------------------------------------

create view public.campaign_overview with (security_invoker = true) as
select
  c.id, c.municipality_id, c.health_unit_id, hu.name as health_unit_name,
  c.name, c.kind, c.status, c.starts_at, c.created_at, c.cost_limit_cents,
  count(r.id) as recipients,
  count(r.id) filter (where r.status in ('concluido', 'sem_contato', 'bloqueado')) as finished,
  coalesce((
    select sum(a.cost_cents) from public.call_attempts a
    join public.campaign_recipients r2 on r2.id = a.recipient_id
    where r2.campaign_id = c.id
  ), 0) as cost_cents
from public.campaigns c
join public.health_units hu on hu.id = c.health_unit_id
left join public.campaign_recipients r on r.campaign_id = c.id
group by c.id, hu.name;

create view public.calls_per_day with (security_invoker = true) as
select
  a.municipality_id, a.health_unit_id,
  (a.started_at at time zone m.timezone)::date as day,
  count(*) as calls,
  count(*) filter (where a.status = 'atendida') as answered,
  sum(a.cost_cents) as cost_cents
from public.call_attempts a
join public.municipalities m on m.id = a.municipality_id
group by a.municipality_id, a.health_unit_id, (a.started_at at time zone m.timezone)::date;
