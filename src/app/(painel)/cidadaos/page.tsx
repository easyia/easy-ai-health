import type { Metadata } from "next";
import Link from "next/link";
import { Abas, Badge, CabecalhoPagina, Celula, DuasLinhas, Tabela, Vazio, classeEntrada } from "@/components/ui";
import { fmtDataSimples, fmtNumero, telefone } from "@/lib/formato";
import { CONTATO } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";
import type { Enums } from "@/lib/supabase/database.types";

export const metadata: Metadata = { title: "Cidadãos" };

const POR_PAGINA = 50;

const FILTROS: Record<string, { texto: string; status?: Enums<"contact_status">[] }> = {
  todos: { texto: "Todos" },
  validados: { texto: "Telefone validado", status: ["validado"] },
  atencao: { texto: "Precisam de atenção", status: ["desatualizado", "terceiro", "invalido", "revisao_manual", "recusa"] },
  pendentes: { texto: "Não verificados", status: ["pendente", "nao_atendeu"] },
};

export default async function Cidadaos({ searchParams }: PageProps<"/cidadaos">) {
  const { supabase } = await obterSessao();
  const params = await searchParams;
  const filtro = typeof params.filtro === "string" && FILTROS[params.filtro] ? params.filtro : "todos";
  const busca = typeof params.q === "string" ? params.q.replace(/[^\p{L}\p{N} .-]/gu, "").trim().slice(0, 60) : "";
  const pagina = Math.max(1, Number(params.pagina) || 1);
  const status = FILTROS[filtro].status;

  let consulta = supabase
    .from("citizens")
    .select(
      `id, external_id, full_name, birth_date, health_units(name), contact_preferences(opted_out_at),
       ${status ? "citizen_contacts!inner" : "citizen_contacts"}(phone, position, status)`,
      { count: "exact" },
    )
    .order("full_name")
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (status) consulta = consulta.in("citizen_contacts.status", status);
  if (busca) consulta = consulta.or(`full_name.ilike.%${busca}%,external_id.ilike.%${busca}%`);
  const { data: cidadaos, count } = await consulta;

  const link = (mudancas: Record<string, string | number>) => {
    const p = new URLSearchParams({ filtro, ...(busca ? { q: busca } : {}), ...Object.fromEntries(Object.entries(mudancas).map(([k, v]) => [k, String(v)])) });
    return `/cidadaos?${p}`;
  };
  const total = count ?? 0;

  return (
    <>
      <CabecalhoPagina titulo="Cidadãos" subtitulo={`${fmtNumero(total)} pessoas nas listas importadas`} />
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <Abas itens={Object.entries(FILTROS).map(([chave, f]) => ({ href: link({ filtro: chave }), texto: f.texto, ativo: chave === filtro }))} />
        <form className="flex gap-2">
          <input type="hidden" name="filtro" value={filtro} />
          <input name="q" defaultValue={busca} placeholder="Buscar por nome ou código" className={`${classeEntrada} w-64`} />
        </form>
      </div>

      {!cidadaos?.length ? (
        <Vazio>Nenhuma pessoa encontrada.</Vazio>
      ) : (
        <Tabela cabecalho={["Cidadão", "Nascimento", "Telefone 1", "Telefone 2", "UBS", "Situação do contato"]}>
          {cidadaos.map((c) => {
            const t1 = c.citizen_contacts.find((t) => t.position === 1) ?? c.citizen_contacts[0];
            const t2 = c.citizen_contacts.find((t) => t.position === 2);
            return (
              <tr key={c.id}>
                <Celula>
                  <DuasLinhas principal={c.full_name} secundaria={`Código ${c.external_id}`} />
                </Celula>
                <Celula>{fmtDataSimples(c.birth_date)}</Celula>
                <Celula>{telefone(t1?.phone)}</Celula>
                <Celula>{telefone(t2?.phone)}</Celula>
                <Celula>{c.health_units?.name}</Celula>
                <Celula>
                  {c.contact_preferences ? (
                    <Badge tom="erro">Não ligar</Badge>
                  ) : t1 ? (
                    <Badge tom={CONTATO[t1.status].tom}>{CONTATO[t1.status].texto}</Badge>
                  ) : (
                    "—"
                  )}
                </Celula>
              </tr>
            );
          })}
        </Tabela>
      )}

      {total > POR_PAGINA && (
        <nav className="mt-4 flex items-center justify-end gap-3 text-sm">
          {pagina > 1 && <Link href={link({ pagina: pagina - 1 })} className="text-primaria hover:underline">Anterior</Link>}
          <span className="text-texto-suave">
            Página {pagina} de {Math.ceil(total / POR_PAGINA)}
          </span>
          {pagina * POR_PAGINA < total && <Link href={link({ pagina: pagina + 1 })} className="text-primaria hover:underline">Próxima</Link>}
        </nav>
      )}
    </>
  );
}
