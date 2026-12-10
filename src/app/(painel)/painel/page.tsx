import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Barra, BotaoLink, CabecalhoPagina, Cartao, Kpi, Vazio } from "@/components/ui";
import { fmtNumero, fmtPercentual, hojeNoFuso, somarDias, tempoDesde } from "@/lib/formato";
import { PENDENCIA, TIPO_CAMPANHA } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";

export const metadata: Metadata = { title: "Painel" };

export default async function Painel() {
  const { supabase, municipio, ubs } = await obterSessao();
  const hoje = hojeNoFuso(municipio.fuso);
  const inicio = somarDias(hoje, -29);

  const contar = (resultado: "confirmado" | "reagendar" | "cancelar" | "sem_contato") =>
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("result", resultado);

  const [porDia, confirmados, reagendar, cancelados, semContato, vagas, validados, trabalhados, campanhas, pendencias] =
    await Promise.all([
      supabase.from("calls_per_day").select("day, calls, answered").gte("day", inicio).order("day"),
      contar("confirmado"),
      contar("reagendar"),
      contar("cancelar"),
      contar("sem_contato"),
      supabase.from("appointments").select("id", { count: "exact", head: true }).not("slot_released_at", "is", null),
      supabase.from("citizen_contacts").select("id", { count: "exact", head: true }).eq("status", "validado"),
      supabase.from("citizen_contacts").select("id", { count: "exact", head: true }).neq("status", "pendente"),
      supabase.from("campaign_overview").select("id, name, kind, health_unit_name, recipients, finished").eq("status", "em_andamento"),
      supabase
        .from("follow_up_tasks")
        .select("id, kind, summary, created_at, citizens(full_name)", { count: "exact" })
        .neq("status", "resolvida")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  // A visão traz uma linha por UBS e dia: soma por dia.
  const dias = new Map<string, number>();
  for (const l of porDia.data ?? []) if (l.day) dias.set(l.day, (dias.get(l.day) ?? 0) + (l.calls ?? 0));
  const serie = [...dias.entries()].slice(-10);
  const maior = Math.max(1, ...serie.map(([, n]) => n));
  const ligacoes = [...dias.values()].reduce((a, b) => a + b, 0);

  const resultados = [
    { texto: "Confirmado", n: confirmados.count ?? 0, cor: "bg-primaria" },
    { texto: "Reagendar", n: reagendar.count ?? 0, cor: "bg-info" },
    { texto: "Cancelado", n: cancelados.count ?? 0, cor: "bg-alerta" },
    { texto: "Sem contato", n: semContato.count ?? 0, cor: "bg-borda" },
  ];
  const consultasTrabalhadas = resultados.reduce((a, r) => a + r.n, 0);

  return (
    <>
      <CabecalhoPagina
        titulo="Painel"
        subtitulo={`${ubs.map((u) => u.name).join(" e ")} · últimos 30 dias`}
        acoes={<BotaoLink href="/relatorios">Exportar relatório</BotaoLink>}
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi rotulo="Ligações realizadas" valor={fmtNumero(ligacoes)} detalhe="últimos 30 dias" />
        <Kpi
          rotulo="Consultas confirmadas"
          valor={fmtNumero(confirmados.count)}
          detalhe={`${fmtPercentual(confirmados.count ?? 0, consultasTrabalhadas)} das consultas trabalhadas`}
        />
        <Kpi
          rotulo="Contatos validados"
          valor={fmtNumero(validados.count)}
          detalhe={`${fmtPercentual(validados.count ?? 0, trabalhados.count ?? 0)} dos contatos trabalhados`}
        />
        <Kpi rotulo="Vagas liberadas" valor={fmtNumero(vagas.count)} detalhe="cancelamentos devolvidos à agenda" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_320px]">
        <Cartao titulo="Ligações por dia" subtitulo="Ligações feitas dentro do horário permitido">
          {serie.length === 0 ? (
            <Vazio>Nenhuma ligação nos últimos 30 dias.</Vazio>
          ) : (
            <div className="flex h-52 items-end gap-3">
              {serie.map(([dia, n]) => (
                <div key={dia} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] text-texto-suave">{n}</span>
                  <div className="w-full rounded-t bg-primaria" style={{ height: `${Math.max(4, (n / maior) * 150)}px` }} />
                  <span className="text-[11px] text-texto-suave">
                    {dia.slice(8, 10)}/{dia.slice(5, 7)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Cartao>

        <Cartao titulo="Campanhas em andamento" subtitulo={`${campanhas.data?.length ?? 0} ativas`}>
          <div className="flex flex-col gap-4">
            {(campanhas.data ?? []).map((c) => (
              <Link key={c.id} href="/campanhas" className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>
                    {c.kind ? TIPO_CAMPANHA[c.kind].split(" ")[0] : c.name} · {c.health_unit_name}
                  </span>
                  <span className="font-semibold text-primaria">{fmtPercentual(c.finished ?? 0, c.recipients ?? 0)}</span>
                </div>
                <Barra valor={c.finished ?? 0} total={c.recipients ?? 0} />
              </Link>
            ))}
            {campanhas.data?.length === 0 && <p className="text-sm text-texto-suave">Nenhuma campanha ligando agora.</p>}
          </div>
        </Cartao>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[320px_1fr]">
        <Cartao titulo="Resultado das ligações" subtitulo={`${fmtNumero(consultasTrabalhadas)} consultas trabalhadas`}>
          <div className="flex flex-col gap-4">
            {resultados.map((r) => (
              <div key={r.texto} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{r.texto}</span>
                  <span className="font-semibold">{fmtNumero(r.n)}</span>
                </div>
                <Barra valor={r.n} total={consultasTrabalhadas} cor={r.cor} />
              </div>
            ))}
          </div>
        </Cartao>

        <Cartao
          titulo="Pendências abertas"
          subtitulo={`${pendencias.count ?? 0} aguardando a equipe`}
          acoes={<BotaoLink href="/pendencias" pequeno>Ver todas</BotaoLink>}
        >
          <div className="divide-y divide-borda">
            {(pendencias.data ?? []).map((p) => (
              <div key={p.id} className="grid grid-cols-[170px_1fr_70px] items-center gap-3 py-3 text-sm">
                <Badge tom={PENDENCIA[p.kind].tom}>{PENDENCIA[p.kind].texto}</Badge>
                <div>
                  <p>{p.citizens?.full_name}</p>
                  <p className="text-xs text-texto-suave">{p.summary}</p>
                </div>
                <span className="text-right text-texto-suave">{tempoDesde(p.created_at)}</span>
              </div>
            ))}
            {pendencias.data?.length === 0 && <p className="py-3 text-sm text-texto-suave">Nenhuma pendência aberta.</p>}
          </div>
        </Cartao>
      </div>
    </>
  );
}
