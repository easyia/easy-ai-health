-- Easy Health: planilha de devolução da campanha (uma linha por pessoa).
-- Segue o contrato de saída do PRD e respeita o RLS de quem baixa.

create view public.campaign_export with (security_invoker = true) as
select
  r.campaign_id,
  r.municipality_id,
  r.health_unit_id,
  c.external_id as id_municipio,
  c.full_name as nome_completo,
  c.birth_date as data_nascimento,
  t1.phone as telefone_1,
  t2.phone as telefone_2,
  c.cns,
  hu.name as ubs,
  (a.scheduled_at at time zone m.timezone) as horario_local,
  a.kind as tipo_atendimento,
  a.specialty as especialidade,
  coalesce(a.result, ult.appointment_result) as resultado_agendamento,
  coalesce(ult.contact_status, t1.status) as status_contato,
  ok.phone as telefone_que_funcionou,
  coalesce(tent.total, 0) as tentativas,
  (tent.ultima at time zone m.timezone) as ultima_tentativa_local,
  (coalesce(ult.needs_human, false) or pend.aberta) as precisa_de_pessoa,
  ult.summary as observacao,
  r.status as situacao_na_campanha
from public.campaign_recipients r
join public.citizens c on c.id = r.citizen_id
join public.health_units hu on hu.id = r.health_unit_id
join public.municipalities m on m.id = r.municipality_id
left join public.appointments a on a.id = r.appointment_id
left join lateral (
  select cc.phone, cc.status from public.citizen_contacts cc
  where cc.citizen_id = c.id and cc.position = 1
  order by cc.updated_at desc limit 1
) t1 on true
left join lateral (
  select cc.phone from public.citizen_contacts cc
  where cc.citizen_id = c.id and cc.position = 2
  order by cc.updated_at desc limit 1
) t2 on true
left join lateral (
  select count(*) as total, max(ca.started_at) as ultima
  from public.call_attempts ca where ca.recipient_id = r.id
) tent on true
left join lateral (
  select ca.phone from public.call_attempts ca
  where ca.recipient_id = r.id and ca.status = 'atendida'
  order by ca.started_at desc limit 1
) ok on true
left join lateral (
  select ir.appointment_result, ir.contact_status, ir.summary, ir.needs_human
  from public.interaction_results ir
  join public.call_attempts ca on ca.id = ir.call_attempt_id
  where ca.recipient_id = r.id
  order by ca.started_at desc limit 1
) ult on true
left join lateral (
  select exists (
    select 1 from public.follow_up_tasks ft
    where ft.citizen_id = c.id and ft.campaign_id = r.campaign_id and ft.status <> 'resolvida'
  ) as aberta
) pend on true;
