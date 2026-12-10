import type { Metadata } from "next";
import { Badge, Barra, BotaoLink, Botao, CabecalhoPagina, Celula, DuasLinhas, Tabela, Vazio } from "@/components/ui";
import { fmtData, fmtMoeda, fmtNumero, fmtPercentual } from "@/lib/formato";
import { CAMPANHA, TIPO_CAMPANHA } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";
import { mudarSituacao } from "./acoes";

export const metadata: Metadata = { title: "Campanhas" };

export default async function Campanhas({ searchParams }: PageProps<"/campanhas">) {
  const { supabase, municipio, podeGerir } = await obterSessao();
  const { criada } = await searchParams;
  const { data: campanhas } = await supabase
    .from("campaign_overview")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <>
      <CabecalhoPagina
        titulo="Campanhas"
        subtitulo="Listas de ligação com horário, tentativas e limite de custo"
        acoes={podeGerir && <BotaoLink href="/campanhas/nova" variante="primario">Nova campanha</BotaoLink>}
      />
      {criada && (
        <p role="status" className="mb-4 rounded-lg bg-primaria-suave px-4 py-3 text-sm text-primaria-escura">
          Campanha criada e agendada. As ligações começam no horário marcado quando a telefonia estiver ligada.
        </p>
      )}
      {!campanhas?.length ? (
        <Vazio>Nenhuma campanha ainda. Importe a planilha da UBS para criar a primeira.</Vazio>
      ) : (
        <Tabela cabecalho={["Campanha", "UBS", "Situação", "Progresso", "Custo", "Início", "Ações"]}>
          {campanhas.map((c) => (
            <tr key={c.id}>
              <Celula>
                <DuasLinhas principal={c.name} secundaria={c.kind ? TIPO_CAMPANHA[c.kind] : ""} />
              </Celula>
              <Celula>{c.health_unit_name}</Celula>
              <Celula>{c.status && <Badge tom={CAMPANHA[c.status].tom}>{CAMPANHA[c.status].texto}</Badge>}</Celula>
              <Celula className="w-48">
                <div className="mb-1 flex justify-between text-xs text-texto-suave">
                  <span>
                    {fmtNumero(c.finished)} de {fmtNumero(c.recipients)}
                  </span>
                  <span>{fmtPercentual(c.finished ?? 0, c.recipients ?? 0)}</span>
                </div>
                <Barra valor={c.finished ?? 0} total={c.recipients ?? 0} />
              </Celula>
              <Celula>
                <DuasLinhas principal={fmtMoeda(c.cost_cents)} secundaria={`limite ${fmtMoeda(c.cost_limit_cents)}`} />
              </Celula>
              <Celula>{c.starts_at ? fmtData(c.starts_at, municipio.fuso) : "—"}</Celula>
              <Celula>
                <div className="flex gap-2">
                  <BotaoLink href={`/campanhas/${c.id}/exportar`} pequeno prefetch={false}>
                    Exportar
                  </BotaoLink>
                  {podeGerir && c.id && (c.status === "em_andamento" || c.status === "agendada") && (
                    <form action={mudarSituacao.bind(null, c.id, "pausada")}>
                      <Botao pequeno>Pausar</Botao>
                    </form>
                  )}
                  {podeGerir && c.id && c.status === "pausada" && (
                    <form action={mudarSituacao.bind(null, c.id, "em_andamento")}>
                      <Botao pequeno variante="primario">Retomar</Botao>
                    </form>
                  )}
                </div>
              </Celula>
            </tr>
          ))}
        </Tabela>
      )}
    </>
  );
}
