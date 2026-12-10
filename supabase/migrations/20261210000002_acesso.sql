-- Easy Health: quem vê e quem altera o quê (RLS) e o perfil criado a partir do convite.
--
-- Regras:
--   * Todo usuário só enxerga o próprio município.
--   * gestao e admin enxergam todas as UBS do município; os demais só a própria UBS
--     (ou todas, se o perfil não tiver UBS definida).
--   * Importar planilha e criar campanha: admin, gestao e coordenacao.
--   * Pendências e liberação de vaga: qualquer pessoa da equipe com acesso à UBS,
--     sempre por função (RPC), que só altera os campos necessários.
--   * Ligações e resultados são gravados pelo servidor (service_role), nunca pelo navegador.

-- ---------------------------------------------------------------------------
-- Funções auxiliares (security definer para não depender do RLS de profiles)
-- ---------------------------------------------------------------------------

create function public.current_municipality_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.municipality_id from public.profiles p where p.id = (select auth.uid())
$$;

create function public.can_see(p_municipality uuid, p_health_unit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.municipality_id = p_municipality
      and (p.role in ('admin', 'gestao') or p.health_unit_id is null or p.health_unit_id = p_health_unit)
  )
$$;

create function public.can_manage(p_municipality uuid, p_health_unit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.municipality_id = p_municipality
      and p.role in ('admin', 'gestao', 'coordenacao')
      and (p.role in ('admin', 'gestao') or p.health_unit_id is null or p.health_unit_id = p_health_unit)
  )
$$;

revoke execute on function public.current_municipality_id() from public, anon;
revoke execute on function public.can_see(uuid, uuid) from public, anon;
revoke execute on function public.can_manage(uuid, uuid) from public, anon;
grant execute on function public.current_municipality_id() to authenticated;
grant execute on function public.can_see(uuid, uuid) to authenticated;
grant execute on function public.can_manage(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Perfil nasce do convite; sem convite, não há conta
-- ---------------------------------------------------------------------------

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.invites;
begin
  select * into v_invite from public.invites where email = lower(new.email);
  if not found then
    raise exception 'convite_nao_encontrado' using errcode = '42501';
  end if;
  insert into public.profiles (id, municipality_id, health_unit_id, full_name, role)
  values (new.id, v_invite.municipality_id, v_invite.health_unit_id, v_invite.full_name, v_invite.role);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.municipalities enable row level security;
alter table public.health_units enable row level security;
alter table public.invites enable row level security;
alter table public.profiles enable row level security;
alter table public.imports enable row level security;
alter table public.citizens enable row level security;
alter table public.citizen_contacts enable row level security;
alter table public.appointments enable row level security;
alter table public.contact_preferences enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_recipients enable row level security;
alter table public.call_attempts enable row level security;
alter table public.interaction_results enable row level security;
alter table public.follow_up_tasks enable row level security;
alter table public.audit_logs enable row level security;

-- invites: sem política = nenhum acesso pelo navegador (só SQL/servidor).

create policy "ver o próprio município" on public.municipalities
  for select to authenticated using (id = (select public.current_municipality_id()));

create policy "ver UBS do município" on public.health_units
  for select to authenticated using (municipality_id = (select public.current_municipality_id()));

create policy "ver equipe do município" on public.profiles
  for select to authenticated using (municipality_id = (select public.current_municipality_id()));

-- Tabelas por UBS: leitura para quem tem acesso à UBS
create policy "ver importações" on public.imports
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver cidadãos" on public.citizens
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver contatos" on public.citizen_contacts
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver agendamentos" on public.appointments
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver recusas" on public.contact_preferences
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver campanhas" on public.campaigns
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver destinatários" on public.campaign_recipients
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver ligações" on public.call_attempts
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver resultados" on public.interaction_results
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));
create policy "ver pendências" on public.follow_up_tasks
  for select to authenticated using (public.can_see(municipality_id, health_unit_id));

-- Escrita pela coordenação (importação e campanhas)
create policy "importar" on public.imports
  for insert to authenticated with check (public.can_manage(municipality_id, health_unit_id));
create policy "cadastrar cidadãos" on public.citizens
  for insert to authenticated with check (public.can_manage(municipality_id, health_unit_id));
create policy "atualizar cidadãos" on public.citizens
  for update to authenticated
  using (public.can_manage(municipality_id, health_unit_id))
  with check (public.can_manage(municipality_id, health_unit_id));
create policy "cadastrar contatos" on public.citizen_contacts
  for insert to authenticated with check (public.can_manage(municipality_id, health_unit_id));
create policy "atualizar contatos" on public.citizen_contacts
  for update to authenticated
  using (public.can_manage(municipality_id, health_unit_id))
  with check (public.can_manage(municipality_id, health_unit_id));
create policy "cadastrar agendamentos" on public.appointments
  for insert to authenticated with check (public.can_manage(municipality_id, health_unit_id));
create policy "atualizar agendamentos" on public.appointments
  for update to authenticated
  using (public.can_manage(municipality_id, health_unit_id))
  with check (public.can_manage(municipality_id, health_unit_id));
create policy "registrar recusa" on public.contact_preferences
  for insert to authenticated with check (public.can_see(municipality_id, health_unit_id));
create policy "criar campanhas" on public.campaigns
  for insert to authenticated with check (public.can_manage(municipality_id, health_unit_id));
create policy "atualizar campanhas" on public.campaigns
  for update to authenticated
  using (public.can_manage(municipality_id, health_unit_id))
  with check (public.can_manage(municipality_id, health_unit_id));
create policy "incluir destinatários" on public.campaign_recipients
  for insert to authenticated with check (public.can_manage(municipality_id, health_unit_id));

-- Auditoria: coordenação e gestão leem; cada usuário só registra em nome próprio
create policy "ler auditoria" on public.audit_logs
  for select to authenticated using (
    municipality_id = (select public.current_municipality_id())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('admin', 'gestao', 'coordenacao')
    )
  );
create policy "registrar auditoria" on public.audit_logs
  for insert to authenticated with check (
    actor_id = (select auth.uid()) and municipality_id = (select public.current_municipality_id())
  );
