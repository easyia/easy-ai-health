"use server";

import { revalidatePath } from "next/cache";
import { obterSessao } from "@/lib/sessao";

export async function liberarVaga(agendamentoId: string) {
  const { supabase } = await obterSessao();
  await supabase.rpc("liberar_vaga", { p_appointment_id: agendamentoId });
  revalidatePath("/agendamentos");
  revalidatePath("/painel");
}
