import type { Metadata } from "next";
import { Abas, Badge, Botao, BotaoLink, CabecalhoPagina, Celula, DuasLinhas, Kpi, Tabela, Vazio } from "@/components/ui";
import { diaDaSemana, fmtDiaHora, fmtNumero, hojeNoFuso, meiaNoite, somarDias } from "@/lib/formato";
import { ATENDIMENTO, RESULTADO } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";
import { liberarVaga } from "./acoes";

export const metadata: Metadata = { title: "Agendamentos" };

export default async function Agendamentos({ searchParams }: PageProps<"/agendamentos">) {
  const { supabase, municipio } = await obterSessao();
  const { periodo: pedido } = await searchParams;
  const hoje = hojeNoFuso(municipio.fuso);
  const amanha = somarDias(hoje, 1);
  // Semana de segunda a domingo.
  const segunda = somarDias(hoje, -((diaDaSemana(hoje) + 6) % 7));

  const periodos = {
    amanha: { texto: `Amanhã, ${amanha.slice(8, 10)}/${amanha.slice(5, 7)}`, de: amanha, ate: somarDias(amanha, 1) },
    semana: { texto: "Esta semana", de: hoje, ate: somarDias(segunda, 7) },
    proxima: { texto: "Próxima semana", de: somarDias(segunda, 7), ate: somarDias(segunda, 14) },
  };
  type Periodo = keyof typeof periodos;
  const periodo: Periodo = typeof pedido === "string" && pedido in periodos ? (pedido as Periodo) : "amanha";
  const intervalo = (p: Periodo) => [meiaNoite(periodos[p].de, municipio.fuso), meiaNoite(periodos[p].ate, municipio.fuso)];

  const contar = (p: Periodo, resultado?: "confirmado" | "reagendar" | "cancelar" | "sem_contato") => {
    const [de, ate] = intervalo(p);
    let q = supabase.from("appointments").select("id", { count: "exact", head: true }).gte("scheduled_at", de).lt("scheduled_at", ate);
    if (resultado) q = q.eq("result", resultado);
    return q;
  };
  const [de, ate] = intervalo(periodo);

  const [lista, nAmanha, nSemana, nProxima, confirmados, reagendar, cancelados, semContato] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, scheduled_at, kind, specialty, result, slot_released_at, citizens(full_name), health_units(name)")
      .gte("scheduled_at", de)
      .lt("scheduled_at", ate)
      .order("scheduled_at")
      .limit(300),
    contar("amanha"),
    contar("semana"),
    contar("proxima"),
    contar(periodo, "confirmado"),
    contar(periodo, "reagendar"),
    contar(periodo, "cancelar"),
    contar(periodo, "sem_contato"),
  ]);
  const totais: Record<Periodo, number | null> = { amanha: nAmanha.count, semana: nSemana.count, proxima: nProxima.count };

  return (
    <>
      <CabecalhoPagina
        titulo="Agendamentos"
        subtitulo="Consultas e exames importados das agendas das UBS"
        acoes={<BotaoLink href="/campanhas">Exportar resultado</BotaoLink>}
      />
      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi rotulo="Confirmados" valor={fmtNumero(confirmados.count)} detalhe="presença confirmada pelo cidadão" />
        <Kpi rotulo="Reagendar" valor={fmtNumero(reagendar.count)} detalhe="pedidos na fila de pendências" />
        <Kpi rotulo="Cancelados" valor={fmtNumero(cancelados.count)} detalhe="vagas que podem voltar à agenda" />
        <Kpi rotulo="Sem contato" valor={fmtNumero(semContato.count)} detalhe="após todas as tentativas" />
      </div>
      <Abas
        itens={(Object.keys(periodos) as Periodo[]).map((p) => ({
          href: `/agendamentos?periodo=${p}`,
          texto: `${periodos[p].texto} (${fmtNumero(totais[p])})`,
          ativo: p === periodo,
        }))}
      />
      {!lista.data?.length ? (
        <Vazio>Nenhum agendamento neste período.</Vazio>
      ) : (
        <Tabela cabecalho={["Cidadão", "Data e hora", "Atendimento", "UBS", "Resultado", "Ação"]}>
          {lista.data.map((a) => (
            <tr key={a.id}>
              <Celula>{a.citizens?.full_name}</Celula>
              <Celula>{fmtDiaHora(a.scheduled_at, municipio.fuso)}</Celula>
              <Celula>
                <DuasLinhas principal={ATENDIMENTO[a.kind]} secundaria={a.specialty} />
              </Celula>
              <Celula>{a.health_units?.name.replace(/^UBS\s+/i, "")}</Celula>
              <Celula>
                <Badge tom={RESULTADO[a.result].tom}>{RESULTADO[a.result].texto}</Badge>
              </Celula>
              <Celula>
                {a.result === "cancelar" && !a.slot_released_at ? (
                  <form action={liberarVaga.bind(null, a.id)}>
                    <Botao variante="primario" pequeno>Liberar vaga</Botao>
                  </form>
                ) : a.result === "cancelar" ? (
                  <span className="text-xs text-texto-suave">Vaga liberada</span>
                ) : a.result === "reagendar" ? (
                  <BotaoLink href="/pendencias" pequeno>Ver pendência</BotaoLink>
                ) : (
                  <span className="text-texto-suave">—</span>
                )}
              </Celula>
            </tr>
          ))}
        </Tabela>
      )}
    </>
  );
}
