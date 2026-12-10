-- Testes de acesso (RLS) e das funções do painel.
-- Rodar com scripts/testar-banco.sh, depois das migrações e do seed.
\set ON_ERROR_STOP on

create or replace function pg_temp.confere(p_nome text, p_ok boolean) returns void
language plpgsql as $$
begin
  if p_ok is distinct from true then
    raise exception 'FALHOU: %', p_nome;
  end if;
  raise notice 'ok: %', p_nome;
end;
$$;

-- Usuários: os convites do seed + um de outro município
insert into public.municipalities (id, name, state) values
  ('00000000-0000-4000-8000-000000000002', 'Outro Município', 'CE');
insert into public.health_units (id, municipality_id, name) values
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000002', 'UBS Outra');
insert into public.invites (email, municipality_id, health_unit_id, full_name, role) values
  ('coordenacao@outro.exemplo.gov.br', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000021', 'Pessoa de Outro Município', 'coordenacao');

insert into auth.users (id, email) values
  ('10000000-0000-4000-8000-000000000001', 'gestao@exemplo.gov.br'),
  ('10000000-0000-4000-8000-000000000002', 'Coordenacao.Centro@exemplo.gov.br'),
  ('10000000-0000-4000-8000-000000000003', 'coordenacao.vilanova@exemplo.gov.br'),
  ('10000000-0000-4000-8000-000000000004', 'recepcao.centro@exemplo.gov.br'),
  ('10000000-0000-4000-8000-000000000005', 'coordenacao@outro.exemplo.gov.br');

select pg_temp.confere('convite gera perfil (e-mail sem diferenciar maiúsculas)',
  (select count(*) from public.profiles) = 5);

do $$
begin
  insert into auth.users (email) values ('sem.convite@exemplo.gov.br');
  raise exception 'FALHOU: cadastro sem convite deveria ser recusado';
exception when insufficient_privilege then
  raise notice 'ok: cadastro sem convite é recusado';
end;
$$;

-- ---------------------------------------------------------------- anônimo
set role anon;
select pg_temp.confere('anônimo não vê cidadãos', (select count(*) from public.citizens) = 0);
reset role;

-- ---------------------------------------------------------------- coordenação UBS Centro
set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', false);

select pg_temp.confere('coordenação Centro vê só cidadãos da UBS Centro',
  (select count(*) from public.citizens) = 60
  and (select count(*) from public.citizens where health_unit_id <> '00000000-0000-4000-8000-000000000011') = 0);
select pg_temp.confere('coordenação Centro vê as duas UBS do município (lista)',
  (select count(*) from public.health_units) = 2);
select pg_temp.confere('coordenação não vê convites', (select count(*) from public.invites) = 0);
select pg_temp.confere('visão de campanhas respeita a UBS', (select count(*) from public.campaign_overview) = 1);

-- Importação na própria UBS
select pg_temp.confere('importa planilha na própria UBS',
  (public.importar_agendamentos(
    '00000000-0000-4000-8000-000000000011', 'teste.csv',
    '[{"id_municipio":"T-1","nome_completo":"Pessoa Teste Um","data_nascimento":"1980-05-01","telefone_1":"+5589900000001","telefone_2":"+5589900000002","cns":"","data_hora":"2099-03-03T09:00","tipo_atendimento":"consulta","especialidade":"Clínica geral"},
      {"id_municipio":"T-2","nome_completo":"Pessoa Teste Dois","data_nascimento":"1975-01-20","telefone_1":"+5589900000003","telefone_2":"","cns":"","data_hora":"2099-03-03T09:30","tipo_atendimento":"exame","especialidade":""}]'::jsonb, 1
  )->>'linhas')::int = 2);
select pg_temp.confere('hora local da planilha vira horário do município',
  (select scheduled_at from public.appointments a join public.citizens c on c.id = a.citizen_id where c.external_id = 'T-1')
    = timestamptz '2099-03-03 09:00-03');

-- Reimportar a mesma linha não duplica agendamento nem telefone
select public.importar_agendamentos(
  '00000000-0000-4000-8000-000000000011', 'teste-de-novo.csv',
  '[{"id_municipio":"T-1","nome_completo":"Pessoa Teste Um","data_nascimento":"1980-05-01","telefone_1":"+5589900000001","telefone_2":"","cns":"","data_hora":"2099-03-03T09:00","tipo_atendimento":"consulta","especialidade":"Clínica geral"}]'::jsonb
);
select pg_temp.confere('reimportação não duplica',
  (select count(*) from public.appointments a join public.citizens c on c.id = a.citizen_id where c.external_id = 'T-1') = 1
  and (select count(*) from public.citizen_contacts k join public.citizens c on c.id = k.citizen_id where c.external_id = 'T-1') = 2);

do $$
begin
  perform public.importar_agendamentos(
    '00000000-0000-4000-8000-000000000012', 'outra-ubs.csv',
    '[{"id_municipio":"X-1","nome_completo":"Pessoa","data_nascimento":"1980-05-01","telefone_1":"+5589900000009","telefone_2":"","cns":"","data_hora":"2099-03-03T09:00","tipo_atendimento":"consulta","especialidade":""}]'::jsonb);
  raise exception 'FALHOU: coordenação Centro não pode importar na Vila Nova';
exception when insufficient_privilege then
  raise notice 'ok: coordenação Centro não importa na Vila Nova';
end;
$$;

-- Campanha: recusa vira "bloqueado" e cada pessoa entra uma vez
insert into public.contact_preferences (citizen_id, municipality_id, health_unit_id)
select id, municipality_id, health_unit_id from public.citizens where external_id = 'T-2';

select (public.importar_agendamentos(
  '00000000-0000-4000-8000-000000000011', 'campanha.csv',
  '[{"id_municipio":"T-1","nome_completo":"Pessoa Teste Um","data_nascimento":"1980-05-01","telefone_1":"+5589900000001","telefone_2":"","cns":"","data_hora":"2099-03-03T09:00","tipo_atendimento":"consulta","especialidade":""},
    {"id_municipio":"T-1","nome_completo":"Pessoa Teste Um","data_nascimento":"1980-05-01","telefone_1":"+5589900000001","telefone_2":"","cns":"","data_hora":"2099-03-04T10:00","tipo_atendimento":"exame","especialidade":""},
    {"id_municipio":"T-2","nome_completo":"Pessoa Teste Dois","data_nascimento":"1975-01-20","telefone_1":"+5589900000003","telefone_2":"","cns":"","data_hora":"2099-03-03T09:30","tipo_atendimento":"exame","especialidade":""}]'::jsonb
)->>'import_id') as import_campanha \gset

select public.criar_campanha(
  :'import_campanha', 'Campanha de teste', 'confirmacao',
  '08:00', '18:00', '{1,2,3,4,5}', 3::smallint, 120, 10::smallint, 15000, true, now()
) as campanha \gset

select pg_temp.confere('campanha: uma linha por pessoa e recusa entra bloqueada',
  (select count(*) from public.campaign_recipients where campaign_id = :'campanha') = 2
  and (select count(*) from public.campaign_recipients where campaign_id = :'campanha' and status = 'bloqueado') = 1
  and (select a.scheduled_at from public.campaign_recipients r join public.appointments a on a.id = r.appointment_id
       join public.citizens c on c.id = r.citizen_id
       where r.campaign_id = :'campanha' and c.external_id = 'T-1') = timestamptz '2099-03-03 09:00-03');

reset role;

-- ---------------------------------------------------------------- recepção UBS Centro
set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', false);

do $$
begin
  insert into public.campaigns (municipality_id, health_unit_id, name, kind, cost_limit_cents)
  values ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 'X', 'confirmacao', 100);
  raise exception 'FALHOU: recepção não pode criar campanha';
exception when insufficient_privilege then
  raise notice 'ok: recepção não cria campanha';
end;
$$;

do $$
declare n int;
begin
  update public.appointments set result = 'confirmado';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FALHOU: recepção alterou % agendamentos diretamente', n;
  end if;
  raise notice 'ok: recepção não altera agendamentos diretamente';
end;
$$;

select pg_temp.confere('recepção libera vaga de agendamento cancelado da sua UBS',
  (
    select count(*) from (
      select public.liberar_vaga(a.id) from public.appointments a
      where a.result = 'cancelar' and a.slot_released_at is null limit 1
    ) x
  ) = 1);

select pg_temp.confere('recepção assume e resolve pendência da sua UBS',
  (
    with t as (select id from public.follow_up_tasks where status = 'aberta' limit 1),
    a as (select public.atualizar_pendencia(t.id, 'resolver') from t)
    select count(*) = 1 from a
  ));

reset role;

do $$
declare v_appt uuid;
begin
  select id into v_appt from public.appointments
    where health_unit_id = '00000000-0000-4000-8000-000000000012' and result = 'cancelar' limit 1;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
  perform public.liberar_vaga(v_appt);
  raise exception 'FALHOU: recepção Centro não pode liberar vaga da Vila Nova';
exception when insufficient_privilege then
  raise notice 'ok: recepção Centro não libera vaga da Vila Nova';
end;
$$;

-- ---------------------------------------------------------------- gestão
set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', false);
select pg_temp.confere('gestão vê as duas UBS', (select count(*) from public.citizens) = 122);
select pg_temp.confere('gestão lê auditoria', (select count(*) from public.audit_logs) >= 3);
select pg_temp.confere('ligações por dia aparecem na visão', (select sum(calls) from public.calls_per_day) > 0);
select pg_temp.confere('exportação tem uma linha por pessoa da campanha',
  (select count(*) from public.campaign_export e
   join public.campaigns c on c.id = e.campaign_id
   where c.health_unit_id = '00000000-0000-4000-8000-000000000011' and c.status = 'em_andamento') = 60);
select pg_temp.confere('exportação traz resultado de quem atendeu',
  exists (select 1 from public.campaign_export
          where tentativas > 0 and telefone_que_funcionou is not null and resultado_agendamento = 'confirmado'));
reset role;

-- ---------------------------------------------------------------- recepção na exportação
set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', false);
select pg_temp.confere('recepção Centro só exporta a própria UBS',
  (select count(distinct health_unit_id) from public.campaign_export) = 1
  and not exists (select 1 from public.campaign_export where health_unit_id = '00000000-0000-4000-8000-000000000012'));
reset role;

-- ---------------------------------------------------------------- outro município
set role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', false);
select pg_temp.confere('outro município não vê nada do município demonstração',
  (select count(*) from public.citizens) = 0
  and (select count(*) from public.campaign_overview) = 0
  and (select count(*) from public.health_units) = 1);
do $$
begin
  insert into public.audit_logs (municipality_id, actor_id, action, entity)
  values ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000005', 'x', 'y');
  raise exception 'FALHOU: não pode gravar auditoria em outro município';
exception when insufficient_privilege then
  raise notice 'ok: não grava auditoria em outro município';
end;
$$;
reset role;

\echo 'Todos os testes de acesso passaram.'
