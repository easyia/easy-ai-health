import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Enums } from "./supabase/database.types";
import { criarCliente } from "./supabase/server";

export type Papel = Enums<"user_role">;

export type Sessao = Awaited<ReturnType<typeof obterSessao>>;

/** Quem está usando o painel, o município e as UBS que ele pode ver. Uma vez por requisição. */
export const obterSessao = cache(async () => {
  const supabase = await criarCliente();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) redirect("/entrar");

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, full_name, role, health_unit_id, municipality_id, municipalities(name, state, timezone), health_units(name)")
    .eq("id", id)
    .maybeSingle();
  if (!perfil || !perfil.municipalities) redirect("/entrar?erro=sem_perfil");

  const { data: unidades } = await supabase.from("health_units").select("id, name").order("name");
  const veTodas = perfil.role === "gestao" || perfil.role === "admin" || !perfil.health_unit_id;
  const ubs = (unidades ?? []).filter((u) => veTodas || u.id === perfil.health_unit_id);

  return {
    supabase,
    usuario: {
      id: perfil.id,
      nome: perfil.full_name,
      papel: perfil.role,
      ubsId: perfil.health_unit_id,
      ubsNome: perfil.health_units?.name ?? null,
    },
    municipio: {
      id: perfil.municipality_id,
      nome: perfil.municipalities.name,
      uf: perfil.municipalities.state,
      fuso: perfil.municipalities.timezone,
    },
    ubs,
    /** Coordenação e gestão importam planilhas e criam campanhas. */
    podeGerir: ["admin", "gestao", "coordenacao"].includes(perfil.role),
  };
});
