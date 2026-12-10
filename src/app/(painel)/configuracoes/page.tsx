import type { Metadata } from "next";
import { Badge, CabecalhoPagina, Cartao, Celula, Tabela } from "@/components/ui";
import { PAPEL } from "@/lib/rotulos";
import { obterSessao } from "@/lib/sessao";

export const metadata: Metadata = { title: "Configurações" };

const REGRAS = [
  ["Horário de ligação", "Somente entre 08:00 e 20:00, nos dias escolhidos em cada campanha"],
  ["Gravação de áudio", "Desligada. Guardamos só o resultado e um resumo curto, sem dado clínico"],
  ["Recusa de contato", "Quem pede para não receber ligações nunca mais entra em campanha"],
  ["Identificação", "O agente se apresenta como serviço da Secretaria e confirma a data de nascimento antes de falar da consulta"],
  ["Urgência", "Se a pessoa relatar sintoma grave, o agente orienta ligar 192 e abre pendência de urgência"],
  ["Acesso", "Cada pessoa da equipe só vê a própria UBS; gestão vê o município. Toda ação fica na auditoria"],
];

export default async function Configuracoes() {
  const { supabase, municipio, ubs } = await obterSessao();
  const { data: equipe } = await supabase
    .from("profiles")
    .select("id, full_name, role, health_units(name)")
    .order("full_name");

  return (
    <>
      <CabecalhoPagina titulo="Configurações" subtitulo="Município, UBS, equipe e regras de contato" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Cartao titulo="Município">
          <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
            <dt className="text-texto-suave">Nome</dt>
            <dd>
              {municipio.nome} · {municipio.uf}
            </dd>
            <dt className="text-texto-suave">Fuso horário</dt>
            <dd>{municipio.fuso}</dd>
            <dt className="text-texto-suave">UBS no piloto</dt>
            <dd>{ubs.map((u) => u.name).join(", ")}</dd>
            <dt className="text-texto-suave">Telefonia</dt>
            <dd>
              <Badge tom="alerta">Ainda não conectada</Badge>
            </dd>
          </dl>
        </Cartao>

        <Cartao titulo="Regras de contato e LGPD" subtitulo="Valem para todas as campanhas">
          <dl className="flex flex-col gap-3 text-sm">
            {REGRAS.map(([titulo, texto]) => (
              <div key={titulo}>
                <dt className="font-medium">{titulo}</dt>
                <dd className="text-texto-suave">{texto}</dd>
              </div>
            ))}
          </dl>
        </Cartao>
      </div>

      <h2 className="mt-6 mb-2 text-[15px] font-semibold">Equipe</h2>
      <Tabela cabecalho={["Nome", "Perfil", "UBS"]}>
        {(equipe ?? []).map((p) => (
          <tr key={p.id}>
            <Celula>{p.full_name}</Celula>
            <Celula>{PAPEL[p.role]}</Celula>
            <Celula>{p.health_units?.name ?? "Todas"}</Celula>
          </tr>
        ))}
      </Tabela>
      <p className="mt-2 text-xs text-texto-suave">
        Novas pessoas entram por convite da Secretaria. Peça à equipe da Easy AI para cadastrar o e-mail e o perfil.
      </p>
    </>
  );
}
