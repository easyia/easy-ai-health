import { NextResponse } from "next/server";
import { gerarCsv, type LinhaExportacao } from "@/lib/planilha/exportar";
import { criarCliente } from "@/lib/supabase/server";

/** Planilha de devolução da campanha, no contrato de saída do PRD. */
export async function GET(_: Request, ctx: RouteContext<"/campanhas/[id]/exportar">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Campanha inválida", { status: 400 });

  const supabase = await criarCliente();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return new NextResponse("Entre no painel para exportar", { status: 401 });

  const { data: campanha } = await supabase.from("campaigns").select("name, municipality_id").eq("id", id).maybeSingle();
  if (!campanha) return new NextResponse("Campanha não encontrada", { status: 404 });

  const { data, error } = await supabase
    .from("campaign_export")
    .select("*")
    .eq("campaign_id", id)
    .order("nome_completo");
  if (error) return new NextResponse("Não foi possível gerar a planilha", { status: 500 });

  await supabase.from("audit_logs").insert({
    municipality_id: campanha.municipality_id,
    actor_id: claims.claims.sub,
    action: "exportar_resultado",
    entity: "campaigns",
    entity_id: id,
    details: { linhas: data.length },
  });

  const nome = campanha.name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .toLowerCase();
  return new NextResponse(gerarCsv(data as LinhaExportacao[]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="resultado-${nome || "campanha"}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
