-- Easy Health: dados FICTÍCIOS para demonstração e testes.
-- Nenhum nome, telefone ou data aqui pertence a uma pessoa real.
-- Datas são relativas a now(), para que o painel sempre mostre um período recente.

insert into public.municipalities (id, name, state, timezone) values
  ('00000000-0000-4000-8000-000000000001', 'Município Demonstração', 'PI', 'America/Fortaleza');

insert into public.health_units (id, municipality_id, name, code) values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'UBS Centro', 'DEMO-001'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', 'UBS Vila Nova', 'DEMO-002');

-- Convites fictícios (domínio reservado para exemplos). O primeiro login cria o perfil.
insert into public.invites (email, municipality_id, health_unit_id, full_name, role) values
  ('gestao@exemplo.gov.br', '00000000-0000-4000-8000-000000000001', null, 'Helena Prado', 'gestao'),
  ('coordenacao.centro@exemplo.gov.br', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 'Ana Ribeiro', 'coordenacao'),
  ('coordenacao.vilanova@exemplo.gov.br', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', 'Carlos Mendes', 'coordenacao'),
  ('recepcao.centro@exemplo.gov.br', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 'Júlia Santos', 'recepcao');

do $$
declare
  v_mun constant uuid := '00000000-0000-4000-8000-000000000001';
  v_units constant uuid[] := array['00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000012']::uuid[];
  first_names constant text[] := array['Maria Aparecida', 'José Carlos', 'Antônio', 'Francisca', 'Raimundo Nonato', 'Luzia', 'Pedro Henrique', 'Teresa', 'Sebastião', 'Ana Clara', 'Francisco', 'Joana', 'Manoel', 'Rita', 'Paulo', 'Conceição', 'Lucas', 'Benedita', 'João Pedro', 'Marta'];
  last_names constant text[] := array['Souza', 'Lima', 'Ferreira', 'Oliveira', 'Silva', 'Gomes', 'Costa', 'Rodrigues', 'Alves', 'Pereira', 'Carvalho', 'Araújo', 'Ribeiro', 'Sousa', 'Barbosa'];
  specialties constant text[] := array['Clínica geral', 'Odontologia', 'Pré-natal', 'Hipertensão e diabetes', 'Coleta de sangue', 'Eletrocardiograma'];
  v_import uuid;
  v_campaign uuid;
  v_citizen uuid;
  v_appt uuid;
  v_recipient uuid;
  v_attempt uuid;
  v_unit uuid;
  v_kind public.appointment_kind;
  v_outcome int;
  v_started timestamptz;
  i int;
  u int;
begin
  for u in 1..2 loop
    v_unit := v_units[u];
    insert into public.imports (municipality_id, health_unit_id, file_name, row_count, rejected_count)
    values (v_mun, v_unit, case u when 1 then 'agenda_ubs_centro_demo.xlsx' else 'agenda_ubs_vila_nova_demo.xlsx' end, 60, 2)
    returning id into v_import;

    insert into public.campaigns (municipality_id, health_unit_id, import_id, name, kind, status, cost_limit_cents, max_concurrent, starts_at)
    values (v_mun, v_unit, v_import, 'Confirmação de consultas · demonstração', 'confirmacao', 'em_andamento', 40000, 10, now() - interval '10 days')
    returning id into v_campaign;

    for i in 1..60 loop
      insert into public.citizens (municipality_id, health_unit_id, external_id, full_name, birth_date)
      values (
        v_mun, v_unit, format('DEMO-%s-%s', u, lpad(i::text, 4, '0')),
        first_names[1 + (i + u) % array_length(first_names, 1)] || ' ' || last_names[1 + (i * 7 + u) % array_length(last_names, 1)],
        date '1945-01-01' + ((i * 937 + u * 211) % 25000)
      ) returning id into v_citizen;

      insert into public.citizen_contacts (municipality_id, health_unit_id, citizen_id, phone, position)
      values (v_mun, v_unit, v_citizen, format('+55899999%s%s', u, lpad(i::text, 4, '0')), 1);

      v_kind := case when i % 5 = 0 then 'exame' else 'consulta' end;
      insert into public.appointments (municipality_id, health_unit_id, citizen_id, import_id, scheduled_at, kind, specialty)
      values (
        v_mun, v_unit, v_citizen, v_import,
        date_trunc('day', now()) + ((1 + i % 12) || ' days')::interval + ((8 + i % 9) || ' hours')::interval,
        v_kind, specialties[1 + i % array_length(specialties, 1)]
      ) returning id into v_appt;

      insert into public.campaign_recipients (municipality_id, health_unit_id, campaign_id, citizen_id, appointment_id, status)
      values (v_mun, v_unit, v_campaign, v_citizen, v_appt, 'na_fila')
      returning id into v_recipient;

      -- 3 de cada 4 pessoas já receberam ligação
      continue when i % 4 = 0;
      v_outcome := i % 10;
      v_started := now() - ((1 + i % 10) || ' days')::interval + ((i % 8) || ' hours')::interval;

      insert into public.call_attempts (municipality_id, health_unit_id, recipient_id, phone, status, started_at, ended_at, duration_seconds, cost_cents)
      values (
        v_mun, v_unit, v_recipient, format('+55899999%s%s', u, lpad(i::text, 4, '0')),
        case when v_outcome = 9 then 'nao_atendeu'::public.call_status else 'atendida' end,
        v_started, v_started + interval '2 minutes',
        case when v_outcome = 9 then 30 else 95 + i % 60 end,
        case when v_outcome = 9 then 12 else 85 + i % 40 end
      ) returning id into v_attempt;

      if v_outcome = 9 then
        update public.campaign_recipients set attempts = 1, status = 'na_fila', next_attempt_at = now() + interval '2 hours' where id = v_recipient;
        update public.citizen_contacts set status = 'nao_atendeu' where citizen_id = v_citizen;
        continue;
      end if;

      insert into public.interaction_results (municipality_id, health_unit_id, call_attempt_id, appointment_result, contact_status, summary, needs_human)
      values (
        v_mun, v_unit, v_attempt,
        case when v_outcome in (0, 1, 2, 3, 4) then 'confirmado'::public.appointment_result when v_outcome in (5, 6) then 'reagendar' when v_outcome = 7 then 'cancelar' else null end,
        case when v_outcome = 8 then 'terceiro'::public.contact_status else 'validado' end,
        case
          when v_outcome in (5, 6) then 'Pede outro horário na mesma semana'
          when v_outcome = 7 then 'Não poderá comparecer; vaga pode ser liberada'
          when v_outcome = 8 then 'Atendeu um familiar; informou outro número'
          else 'Presença confirmada'
        end,
        v_outcome in (5, 6, 8)
      );

      update public.campaign_recipients set attempts = 1, status = 'concluido' where id = v_recipient;
      update public.citizen_contacts
        set status = case when v_outcome = 8 then 'terceiro'::public.contact_status else 'validado' end,
            reported_phone = case when v_outcome = 8 then format('+55899888%s%s', u, lpad(i::text, 4, '0')) end
        where citizen_id = v_citizen;
      update public.appointments
        set result = case when v_outcome in (0, 1, 2, 3, 4) then 'confirmado'::public.appointment_result when v_outcome in (5, 6) then 'reagendar' when v_outcome = 7 then 'cancelar' else 'pendente' end,
            slot_released_at = case when v_outcome = 7 and i % 3 = 0 then now() - interval '1 day' end
        where id = v_appt;

      if v_outcome in (5, 6, 8) then
        insert into public.follow_up_tasks (municipality_id, health_unit_id, citizen_id, appointment_id, campaign_id, kind, summary, created_at)
        values (
          v_mun, v_unit, v_citizen, v_appt, v_campaign,
          case when v_outcome = 8 then 'terceiro'::public.task_kind else 'reagendamento' end,
          case when v_outcome = 8 then 'Familiar informou outro número' else 'Pede outro horário na mesma semana' end,
          v_started + interval '2 minutes'
        );
      end if;
    end loop;

    -- Um relato de urgência e uma dúvida clínica por UBS, para a fila de pendências
    select c.id into v_citizen from public.citizens c where c.health_unit_id = v_unit order by c.external_id limit 1 offset 1;
    insert into public.follow_up_tasks (municipality_id, health_unit_id, citizen_id, campaign_id, kind, summary, created_at)
    values
      (v_mun, v_unit, v_citizen, v_campaign, 'urgencia', 'Relatou falta de ar; orientado a ligar 192', now() - interval '12 minutes');
    select c.id into v_citizen from public.citizens c where c.health_unit_id = v_unit order by c.external_id limit 1 offset 5;
    insert into public.follow_up_tasks (municipality_id, health_unit_id, citizen_id, campaign_id, kind, summary, created_at)
    values
      (v_mun, v_unit, v_citizen, v_campaign, 'demanda_clinica', 'Dúvida sobre resultado de exame', now() - interval '5 hours');

    -- Uma recusa de contato registrada
    select c.id into v_citizen from public.citizens c where c.health_unit_id = v_unit order by c.external_id limit 1 offset 11;
    insert into public.contact_preferences (citizen_id, municipality_id, health_unit_id, reason)
    values (v_citizen, v_mun, v_unit, 'Pediu para não receber ligações automáticas');
    update public.citizen_contacts set status = 'recusa' where citizen_id = v_citizen;
    update public.campaign_recipients set status = 'bloqueado' where citizen_id = v_citizen;
  end loop;
end;
$$;
