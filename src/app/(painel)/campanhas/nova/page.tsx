import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BotaoLink, CabecalhoPagina } from "@/components/ui";
import { agoraLocal, fmtDiaHora } from "@/lib/formato";
import { obterSessao } from "@/lib/sessao";
import { NovaCampanha } from "./nova-campanha";

export const metadata: Metadata = { title: "Nova campanha" };

export default async function PaginaNovaCampanha() {
  const { supabase, ubs, podeGerir, municipio } = await obterSessao();
  if (!podeGerir) redirect("/campanhas");

  const { data: importacoes } = await supabase
    .from("imports")
    .select("id, file_name, row_count, rejected_count, created_at, health_units(name)")
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <>
      <CabecalhoPagina
        titulo="Nova campanha"
        subtitulo="Configure quem recebe a ligação, quando e com qual limite de custo."
        acoes={<BotaoLink href="/campanhas">Cancelar</BotaoLink>}
      />
      <NovaCampanha
        ubs={ubs}
        agora={agoraLocal(municipio.fuso)}
        importacoes={(importacoes ?? []).map((i) => ({
          id: i.id,
          rotulo: `${i.file_name} · ${i.row_count} cidadãos · ${i.health_units?.name ?? ""} · ${fmtDiaHora(i.created_at, municipio.fuso)}`,
          ubs: i.health_units?.name ?? "",
          linhas: i.row_count,
        }))}
      />
    </>
  );
}
