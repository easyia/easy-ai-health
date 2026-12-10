"use server";

import { revalidatePath } from "next/cache";
import { obterSessao } from "@/lib/sessao";

export async function atualizarPendencia(tarefaId: string, acao: "assumir" | "resolver") {
  const { supabase } = await obterSessao();
  await supabase.rpc("atualizar_pendencia", { p_task_id: tarefaId, p_acao: acao });
  revalidatePath("/pendencias");
  revalidatePath("/painel");
}
