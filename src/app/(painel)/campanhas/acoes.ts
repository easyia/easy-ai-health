"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { comFuso, hojeNoFuso } from "@/lib/formato";
import { lerPlanilha } from "@/lib/planilha/ler";
import { PlanilhaInvalida, validarPlanilha, type Problema } from "@/lib/planilha/validar";
import { obterSessao } from "@/lib/sessao";

export type EstadoImportacao = {
  erro?: string;
  importacao?: { id: string; arquivo: string; linhas: number };
  rejeitadas?: Problema[];
  avisos?: Problema[];
};

export async function importarPlanilha(_: EstadoImportacao, dados: FormData): Promise<EstadoImportacao> {
  const { supabase, ubs, podeGerir, municipio } = await obterSessao();
  if (!podeGerir) return { erro: "Seu perfil não pode importar planilhas." };

  const unidade = ubs.find((u) => u.id === dados.get("ubs"));
  const arquivo = dados.get("arquivo");
  if (!unidade) return { erro: "Escolha a UBS da planilha." };
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha o arquivo da planilha." };

  let resultado;
  try {
    const tabela = await lerPlanilha(arquivo.name, new Uint8Array(await arquivo.arrayBuffer()));
    resultado = validarPlanilha(tabela, { ubs: unidade.name, hoje: hojeNoFuso(municipio.fuso) });
  } catch (e) {
    if (e instanceof PlanilhaInvalida) return { erro: e.message };
    throw e;
  }
  if (resultado.validas.length === 0) {
    return { erro: "Nenhuma linha válida para importar.", rejeitadas: resultado.rejeitadas, avisos: resultado.avisos };
  }

  const { data, error } = await supabase.rpc("importar_agendamentos", {
    p_health_unit_id: unidade.id,
    p_file_name: arquivo.name.slice(0, 200),
    p_rows: resultado.validas,
    p_rejected: resultado.rejeitadas.length,
  });
  if (error || !data) {
    return { erro: "O banco recusou a importação. Confira se a planilha é da sua UBS e tente de novo." };
  }
  const retorno = data as { import_id: string; linhas: number };
  revalidatePath("/", "layout");
  return {
    importacao: { id: retorno.import_id, arquivo: arquivo.name, linhas: retorno.linhas },
    rejeitadas: resultado.rejeitadas,
    avisos: resultado.avisos,
  };
}

export type EstadoCampanha = { erro?: string };

const regras = z
  .object({
    importacao: z.string().uuid("Escolha a lista de cidadãos."),
    tipo: z.enum(["confirmacao", "higienizacao"]),
    nome: z.string().trim().min(3, "Dê um nome para a campanha.").max(120),
    janelaInicio: z.string().regex(/^\d{2}:\d{2}$/),
    janelaFim: z.string().regex(/^\d{2}:\d{2}$/),
    dias: z.array(z.coerce.number().int().min(1).max(7)).min(1, "Escolha pelo menos um dia da semana."),
    tentativas: z.coerce.number().int().min(1).max(10),
    intervalo: z.coerce.number().int().min(15),
    simultaneas: z.coerce.number().int().min(1).max(90),
    limite: z.string().transform((v, ctx) => {
      const centavos = Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100);
      if (!Number.isFinite(centavos) || centavos <= 0) {
        ctx.addIssue({ code: "custom", message: "Informe um limite de custo maior que zero." });
        return z.NEVER;
      }
      return centavos;
    }),
    telefone2: z.boolean(),
    inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Informe quando a campanha começa."),
  })
  .refine((r) => r.janelaInicio < r.janelaFim, { message: "O horário final precisa ser depois do inicial." })
  .refine((r) => r.janelaInicio >= "08:00" && r.janelaFim <= "20:00", {
    message: "Ligue só entre 08:00 e 20:00.",
  });

export async function criarCampanha(_: EstadoCampanha, dados: FormData): Promise<EstadoCampanha> {
  const { supabase, podeGerir, municipio } = await obterSessao();
  if (!podeGerir) return { erro: "Seu perfil não pode criar campanhas." };

  const campos = regras.safeParse({
    importacao: dados.get("importacao"),
    tipo: dados.get("tipo"),
    nome: dados.get("nome"),
    janelaInicio: dados.get("janelaInicio"),
    janelaFim: dados.get("janelaFim"),
    dias: dados.getAll("dias"),
    tentativas: dados.get("tentativas"),
    intervalo: dados.get("intervalo"),
    simultaneas: dados.get("simultaneas"),
    limite: String(dados.get("limite") ?? ""),
    telefone2: dados.get("telefone2") === "on",
    inicio: dados.get("inicio"),
  });
  if (!campos.success) return { erro: campos.error.issues[0].message };
  const r = campos.data;

  const { error } = await supabase.rpc("criar_campanha", {
    p_import_id: r.importacao,
    p_name: r.nome,
    p_kind: r.tipo,
    p_window_start: r.janelaInicio,
    p_window_end: r.janelaFim,
    p_weekdays: r.dias,
    p_max_attempts: r.tentativas,
    p_retry_interval_minutes: r.intervalo,
    p_max_concurrent: r.simultaneas,
    p_cost_limit_cents: r.limite,
    p_use_secondary_phone: r.telefone2,
    p_starts_at: comFuso(r.inicio, municipio.fuso),
  });
  if (error) return { erro: "Não foi possível criar a campanha. Confira as regras e tente de novo." };

  revalidatePath("/", "layout");
  redirect("/campanhas?criada=1");
}

export async function mudarSituacao(campanhaId: string, situacao: "pausada" | "em_andamento" | "cancelada") {
  const { supabase, podeGerir, usuario, municipio } = await obterSessao();
  if (!podeGerir) return;
  const permitidas = {
    pausada: ["agendada", "em_andamento"],
    em_andamento: ["pausada"],
    cancelada: ["rascunho", "agendada", "pausada"],
  } as const;
  await supabase
    .from("campaigns")
    .update({ status: situacao })
    .eq("id", campanhaId)
    .in("status", [...permitidas[situacao]]);
  await supabase.from("audit_logs").insert({
    municipality_id: municipio.id,
    actor_id: usuario.id,
    action: `campanha_${situacao}`,
    entity: "campaigns",
    entity_id: campanhaId,
  });
  revalidatePath("/campanhas");
}
