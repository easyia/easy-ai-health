import type { Metadata } from "next";
import { Abas, Badge, Botao, CabecalhoPagina, Celula, DuasLinhas, Tabela, Vazio } from "@/components/ui";
import { fmtDiaHora, fmtNumero, telefone, tempoDesde } from "@/lib/formato";
import { PENDENCIA, SITUACAO_PENDENCIA } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";
import { atualizarPendencia } from "./acoes";

export const metadata: Metadata = { title: "Pendências" };

const PRIORIDADE = { urgencia: 0, demanda_clinica: 1, reagendamento: 2, terceiro: 3, revisao_manual: 4 };

export default async function Pendencias({ searchParams }: PageProps<"/pendencias">) {
  const { supabase, municipio } = await obterSessao();
  const { ver } = await searchParams;
  const resolvidas = ver === "resolvidas";

  let consulta = supabase
    .from("follow_up_tasks")
    .select(
      "id, kind, summary, status, created_at, resolved_at, health_units(name), profiles(full_name), citizens(full_name, citizen_contacts(phone, position))",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .limit(200);
  consulta = resolvidas ? consulta.eq("status", "resolvida") : consulta.neq("status", "resolvida");
  const { data: tarefas, count } = await consulta;
  const ordenadas = resolvidas ? tarefas ?? [] : [...(tarefas ?? [])].sort((a, b) => PRIORIDADE[a.kind] - PRIORIDADE[b.kind]);

  return (
    <>
      <CabecalhoPagina
        titulo="Pendências"
        subtitulo="O que a ligação não resolveu sozinha e precisa de uma pessoa da equipe"
      />
      <Abas
        itens={[
          { href: "/pendencias", texto: resolvidas ? "Abertas" : `Abertas (${fmtNumero(count)})`, ativo: !resolvidas },
          { href: "/pendencias?ver=resolvidas", texto: "Resolvidas", ativo: resolvidas },
        ]}
      />
      {ordenadas.length === 0 ? (
        <Vazio>{resolvidas ? "Nenhuma pendência resolvida ainda." : "Nenhuma pendência aberta. Bom trabalho!"}</Vazio>
      ) : (
        <Tabela cabecalho={["Tipo", "Cidadão", "Telefone", "UBS", "Situação", resolvidas ? "Resolvida em" : "Aberta há", "Ação"]}>
          {ordenadas.map((t) => {
            const contatos = t.citizens?.citizen_contacts ?? [];
            const fone = (contatos.find((c) => c.position === 1) ?? contatos[0])?.phone;
            return (
              <tr key={t.id}>
                <Celula>
                  <Badge tom={PENDENCIA[t.kind].tom}>{PENDENCIA[t.kind].texto}</Badge>
                </Celula>
                <Celula>
                  <DuasLinhas principal={t.citizens?.full_name} secundaria={t.summary} />
                </Celula>
                <Celula className="whitespace-nowrap">{telefone(fone)}</Celula>
                <Celula>{t.health_units?.name}</Celula>
                <Celula>
                  <DuasLinhas
                    principal={<Badge tom={SITUACAO_PENDENCIA[t.status].tom}>{SITUACAO_PENDENCIA[t.status].texto}</Badge>}
                    secundaria={t.profiles?.full_name}
                  />
                </Celula>
                <Celula className="whitespace-nowrap text-texto-suave">
                  {resolvidas && t.resolved_at ? fmtDiaHora(t.resolved_at, municipio.fuso) : tempoDesde(t.created_at)}
                </Celula>
                <Celula>
                  <div className="flex gap-2">
                    {t.status === "aberta" && (
                      <form action={atualizarPendencia.bind(null, t.id, "assumir")}>
                        <Botao pequeno>Assumir</Botao>
                      </form>
                    )}
                    {t.status !== "resolvida" && (
                      <form action={atualizarPendencia.bind(null, t.id, "resolver")}>
                        <Botao pequeno variante="primario">Resolver</Botao>
                      </form>
                    )}
                  </div>
                </Celula>
              </tr>
            );
          })}
        </Tabela>
      )}
    </>
  );
}
