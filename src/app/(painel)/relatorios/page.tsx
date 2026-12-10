import type { Metadata } from "next";
import { BotaoLink, CabecalhoPagina, Cartao, Celula, DuasLinhas, Kpi, Tabela, Vazio } from "@/components/ui";
import { fmtDataSimples, fmtMoeda, fmtNumero, fmtPercentual, hojeNoFuso, somarDias } from "@/lib/formato";
import { TIPO_CAMPANHA } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";

export const metadata: Metadata = { title: "Relatórios" };

type Totais = { ligacoes: number; atendidas: number; custo: number; confirmados: number; cancelados: number; vagas: number; validados: number };
const vazio = (): Totais => ({ ligacoes: 0, atendidas: 0, custo: 0, confirmados: 0, cancelados: 0, vagas: 0, validados: 0 });

export default async function Relatorios() {
  const { supabase, municipio, ubs } = await obterSessao();
  const hoje = hojeNoFuso(municipio.fuso);
  const inicio = somarDias(hoje, -29);

  const [porDia, agendamentos, contatos, campanhas] = await Promise.all([
    supabase.from("calls_per_day").select("*").gte("day", inicio).order("day", { ascending: false }),
    supabase.from("appointments").select("health_unit_id, result, slot_released_at").neq("result", "pendente").limit(20000),
    supabase.from("citizen_contacts").select("health_unit_id").eq("status", "validado").limit(20000),
    supabase.from("campaign_overview").select("id, name, kind, health_unit_name, recipients, finished, cost_cents").order("created_at", { ascending: false }),
  ]);

  const porUbs = new Map<string, Totais>(ubs.map((u) => [u.id, vazio()]));
  const pegar = (id: string | null) => (id && porUbs.get(id)) || null;
  const dias = new Map<string, Totais>();
  for (const l of porDia.data ?? []) {
    const t = pegar(l.health_unit_id);
    const d = dias.get(l.day ?? "") ?? vazio();
    for (const alvo of [t, d]) {
      if (!alvo) continue;
      alvo.ligacoes += l.calls ?? 0;
      alvo.atendidas += l.answered ?? 0;
      alvo.custo += l.cost_cents ?? 0;
    }
    if (l.day) dias.set(l.day, d);
  }
  for (const a of agendamentos.data ?? []) {
    const t = pegar(a.health_unit_id);
    if (!t) continue;
    if (a.result === "confirmado") t.confirmados++;
    if (a.result === "cancelar") t.cancelados++;
    if (a.slot_released_at) t.vagas++;
  }
  for (const c of contatos.data ?? []) {
    const t = pegar(c.health_unit_id);
    if (t) t.validados++;
  }
  const geral = [...porUbs.values()].reduce((s, t) => {
    (Object.keys(s) as (keyof Totais)[]).forEach((k) => (s[k] += t[k]));
    return s;
  }, vazio());

  return (
    <>
      <CabecalhoPagina titulo="Relatórios" subtitulo={`${municipio.nome} · últimos 30 dias · por UBS`} />
      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi rotulo="Ligações" valor={fmtNumero(geral.ligacoes)} detalhe={`${fmtPercentual(geral.atendidas, geral.ligacoes)} atendidas`} />
        <Kpi rotulo="Custo das ligações" valor={fmtMoeda(geral.custo)} detalhe={geral.ligacoes ? `${fmtMoeda(geral.custo / geral.ligacoes)} por ligação` : undefined} />
        <Kpi rotulo="Consultas confirmadas" valor={fmtNumero(geral.confirmados)} />
        <Kpi rotulo="Vagas liberadas" valor={fmtNumero(geral.vagas)} detalhe={`de ${fmtNumero(geral.cancelados)} cancelamentos`} />
      </div>

      <h2 className="mb-2 text-[15px] font-semibold">Por UBS</h2>
      <Tabela cabecalho={["UBS", "Ligações", "Atendidas", "Custo", "Confirmados", "Vagas liberadas", "Contatos validados"]}>
        {ubs.map((u) => {
          const t = porUbs.get(u.id) ?? vazio();
          return (
            <tr key={u.id}>
              <Celula>{u.name}</Celula>
              <Celula>{fmtNumero(t.ligacoes)}</Celula>
              <Celula>
                {fmtNumero(t.atendidas)} <span className="text-xs text-texto-suave">({fmtPercentual(t.atendidas, t.ligacoes)})</span>
              </Celula>
              <Celula>{fmtMoeda(t.custo)}</Celula>
              <Celula>{fmtNumero(t.confirmados)}</Celula>
              <Celula>{fmtNumero(t.vagas)}</Celula>
              <Celula>{fmtNumero(t.validados)}</Celula>
            </tr>
          );
        })}
      </Tabela>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Cartao titulo="Planilhas de devolução" subtitulo="Uma linha por pessoa, no formato combinado com a UBS (CSV para Excel)">
          {!campanhas.data?.length ? (
            <Vazio>Nenhuma campanha ainda.</Vazio>
          ) : (
            <ul className="divide-y divide-borda">
              {campanhas.data.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <DuasLinhas
                    principal={c.name}
                    secundaria={`${c.kind ? TIPO_CAMPANHA[c.kind] : ""} · ${c.health_unit_name} · ${fmtNumero(c.finished)} de ${fmtNumero(c.recipients)} concluídos`}
                  />
                  <BotaoLink href={`/campanhas/${c.id}/exportar`} pequeno prefetch={false}>
                    Baixar CSV
                  </BotaoLink>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="Ligações por dia">
          {dias.size === 0 ? (
            <Vazio>Nenhuma ligação no período.</Vazio>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-[11px] text-texto-suave uppercase">
                <tr>
                  <th className="py-2">Dia</th>
                  <th>Ligações</th>
                  <th>Atendidas</th>
                  <th>Custo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borda">
                {[...dias.entries()].map(([dia, t]) => (
                  <tr key={dia}>
                    <td className="py-2">{fmtDataSimples(dia)}</td>
                    <td>{fmtNumero(t.ligacoes)}</td>
                    <td>{fmtNumero(t.atendidas)}</td>
                    <td>{fmtMoeda(t.custo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Cartao>
      </div>
    </>
  );
}
