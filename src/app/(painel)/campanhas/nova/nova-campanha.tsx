"use client";

import { useActionState, useState } from "react";
import { Botao, Campo, Cartao, classeEntrada, cx } from "@/components/ui";
import { criarCampanha, importarPlanilha, type EstadoCampanha, type EstadoImportacao } from "../acoes";

type Importacao = { id: string; rotulo: string; ubs: string; linhas: number };

const DIAS = [
  { valor: 1, texto: "Seg" },
  { valor: 2, texto: "Ter" },
  { valor: 3, texto: "Qua" },
  { valor: 4, texto: "Qui" },
  { valor: 5, texto: "Sex" },
  { valor: 6, texto: "Sáb" },
];

const TIPOS = [
  {
    valor: "confirmacao",
    titulo: "Confirmação de consultas",
    texto: "Confirma presença e registra reagendamentos e cancelamentos",
  },
  { valor: "higienizacao", titulo: "Atualização cadastral", texto: "Verifica se o telefone é da pessoa e se está ativo" },
] as const;

export function NovaCampanha({
  ubs,
  importacoes,
  agora,
}: {
  ubs: { id: string; name: string }[];
  importacoes: Importacao[];
  agora: string;
}) {
  const [importacao, acaoImportar, importando] = useActionState<EstadoImportacao, FormData>(importarPlanilha, {});
  const [campanha, acaoCriar, criando] = useActionState<EstadoCampanha, FormData>(criarCampanha, {});

  const nova = importacao.importacao;
  const lista: Importacao[] = nova
    ? [{ id: nova.id, rotulo: `${nova.arquivo} · ${nova.linhas} cidadãos · acabou de importar`, ubs: "", linhas: nova.linhas }, ...importacoes.filter((i) => i.id !== nova.id)]
    : importacoes;

  const [escolhida, setEscolhida] = useState(lista[0]?.id ?? "");
  const [ultimaNova, setUltimaNova] = useState<string | undefined>(undefined);
  if (nova && nova.id !== ultimaNova) {
    setUltimaNova(nova.id);
    setEscolhida(nova.id);
  }

  const [tipo, setTipo] = useState<"confirmacao" | "higienizacao">("confirmacao");
  const [simultaneas, setSimultaneas] = useState(10);
  const [limite, setLimite] = useState("150,00");
  const pessoas = lista.find((i) => i.id === escolhida)?.linhas ?? 0;
  const minutos = Math.ceil((pessoas * 2) / Math.max(1, simultaneas));

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-4">
        <Cartao titulo="1. Planilha da UBS" subtitulo="CSV ou Excel (.xlsx) com as colunas do modelo. Até 5.000 linhas.">
          <form action={acaoImportar} className="grid gap-4 md:grid-cols-[200px_1fr_auto] md:items-end">
            <Campo rotulo="UBS">
              <select name="ubs" required className={classeEntrada} defaultValue={ubs.length === 1 ? ubs[0].id : ""}>
                {ubs.length > 1 && <option value="">Escolha</option>}
                {ubs.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo rotulo="Arquivo">
              <input
                name="arquivo"
                type="file"
                required
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="text-sm file:mr-3 file:h-10 file:rounded-lg file:border file:border-borda file:bg-superficie file:px-3 file:text-sm"
              />
            </Campo>
            <Botao disabled={importando}>{importando ? "Conferindo..." : "Importar planilha"}</Botao>
          </form>
          <p className="mt-3 text-xs text-texto-suave">
            Não tem o modelo?{" "}
            <a href="/modelo-agendamentos.csv" download className="text-primaria hover:underline">
              Baixe a planilha modelo
            </a>
            .
          </p>
          {importacao.erro && <p role="alert" className="mt-3 rounded-lg bg-erro-suave px-3 py-2 text-sm text-erro">{importacao.erro}</p>}
          {nova && (
            <p role="status" className="mt-3 rounded-lg bg-primaria-suave px-3 py-2 text-sm text-primaria-escura">
              {nova.linhas} cidadãos importados de {nova.arquivo}
              {importacao.rejeitadas?.length ? ` · ${importacao.rejeitadas.length} linhas com problema ficaram de fora` : ""}.
            </p>
          )}
          <Problemas titulo="Linhas que ficaram de fora" itens={importacao.rejeitadas} tom="erro" />
          <Problemas titulo="Avisos (a linha entrou)" itens={importacao.avisos} tom="alerta" />
        </Cartao>

        <form id="form-campanha" action={acaoCriar} className="flex flex-col gap-4">
          <Cartao titulo="2. Objetivo e público">
            <div className="grid gap-3 md:grid-cols-2">
              {TIPOS.map((t) => (
                <label
                  key={t.valor}
                  className={cx(
                    "cursor-pointer rounded-xl border p-4",
                    tipo === t.valor ? "border-primaria bg-primaria-suave" : "border-borda",
                  )}
                >
                  <input type="radio" name="tipo" value={t.valor} checked={tipo === t.valor} onChange={() => setTipo(t.valor)} className="sr-only" />
                  <p className={cx("text-sm font-semibold", tipo === t.valor && "text-primaria-escura")}>{t.titulo}</p>
                  <p className="text-xs text-texto-suave">{t.texto}</p>
                </label>
              ))}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Campo rotulo="Lista de cidadãos">
                <select name="importacao" required value={escolhida} onChange={(e) => setEscolhida(e.target.value)} className={classeEntrada}>
                  {lista.length === 0 && <option value="">Importe uma planilha primeiro</option>}
                  {lista.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.rotulo}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Nome da campanha">
                <input
                  name="nome"
                  required
                  className={classeEntrada}
                  defaultValue={`${tipo === "confirmacao" ? "Confirmação" : "Atualização cadastral"} · ${agora.slice(8, 10)}/${agora.slice(5, 7)}`}
                  key={tipo}
                />
              </Campo>
            </div>
          </Cartao>

          <Cartao titulo="3. Regras de ligação" subtitulo="Valem para todas as tentativas desta campanha">
            <div className="grid gap-4 md:grid-cols-3">
              <Campo rotulo="Horário permitido" ajuda="Entre 08:00 e 20:00">
                <div className="flex items-center gap-2">
                  <input name="janelaInicio" type="time" defaultValue="08:00" min="08:00" max="20:00" required className={cx(classeEntrada, "w-full")} />
                  <span className="text-texto-suave">às</span>
                  <input name="janelaFim" type="time" defaultValue="18:00" min="08:00" max="20:00" required className={cx(classeEntrada, "w-full")} />
                </div>
              </Campo>
              <Campo rotulo="Dias">
                <div className="flex h-10 items-center gap-1">
                  {DIAS.map((d) => (
                    <label key={d.valor} className="flex cursor-pointer items-center gap-1 rounded-md border border-borda px-1.5 py-1 text-xs has-checked:border-primaria has-checked:bg-primaria-suave">
                      <input type="checkbox" name="dias" value={d.valor} defaultChecked={d.valor <= 5} className="sr-only" />
                      {d.texto}
                    </label>
                  ))}
                </div>
              </Campo>
              <Campo rotulo="Tentativas por pessoa">
                <input name="tentativas" type="number" min={1} max={10} defaultValue={3} required className={classeEntrada} />
              </Campo>
              <Campo rotulo="Intervalo entre tentativas">
                <select name="intervalo" defaultValue="120" className={classeEntrada}>
                  <option value="30">30 minutos</option>
                  <option value="60">1 hora</option>
                  <option value="120">2 horas</option>
                  <option value="240">4 horas</option>
                  <option value="1440">1 dia</option>
                </select>
              </Campo>
              <Campo rotulo="Chamadas simultâneas">
                <input
                  name="simultaneas"
                  type="number"
                  min={1}
                  max={90}
                  value={simultaneas}
                  onChange={(e) => setSimultaneas(Number(e.target.value) || 1)}
                  required
                  className={classeEntrada}
                />
              </Campo>
              <Campo rotulo="Limite de custo (R$)">
                <input name="limite" inputMode="decimal" value={limite} onChange={(e) => setLimite(e.target.value)} required className={classeEntrada} />
              </Campo>
              <Campo rotulo="Começa em">
                <input name="inicio" type="datetime-local" defaultValue={agora} required className={classeEntrada} />
              </Campo>
            </div>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <label className="flex items-center justify-between gap-4">
                <span>Usar o telefone_2 se o primeiro não atender</span>
                <input type="checkbox" name="telefone2" defaultChecked className="h-5 w-9 accent-primaria" />
              </label>
              <p className="text-xs text-texto-suave">
                Quem recusou contato em qualquer campanha entra como “Não ligar” e nunca recebe ligação.
              </p>
            </div>
          </Cartao>

          <Cartao titulo="Agente de voz">
            <p className="text-sm">{tipo === "confirmacao" ? "Confirmação de consultas" : "Atualização cadastral"} · v1</p>
            <p className="text-xs text-texto-suave">
              Voz em português do Brasil. Confirma a data de nascimento antes de falar da consulta e não dá orientação clínica.
              A ligação de verdade entra com a integração de telefonia.
            </p>
          </Cartao>

          {campanha.erro && <p role="alert" className="rounded-lg bg-erro-suave px-3 py-2 text-sm text-erro">{campanha.erro}</p>}
          <div className="flex justify-end xl:hidden">
            <Botao variante="primario" disabled={criando || !escolhida}>Agendar campanha</Botao>
          </div>
        </form>
      </div>

      <aside>
        <Cartao titulo="Estimativa" subtitulo="Simulação teórica, sem disparos reais" className="sticky top-6">
          <dl className="flex flex-col gap-3 text-sm">
            <Linha rotulo="Cidadãos" valor={String(pessoas)} />
            <Linha rotulo="Duração média" valor="2 min" />
            <Linha rotulo="Chamadas simultâneas" valor={String(simultaneas)} />
            <Linha rotulo="Tempo teórico" valor={`≈ ${minutos < 60 ? `${minutos} min` : `${Math.round(minutos / 6) / 10} h`}`} />
            <Linha rotulo="Custo máximo" valor={`R$ ${limite}`} />
          </dl>
          <p className="mt-4 text-xs text-texto-suave">
            Não considera rediscagens nem tempo de espera. A campanha para sozinha ao atingir o limite de custo.
          </p>
          <Botao type="submit" form="form-campanha" variante="primario" disabled={criando || !escolhida} className="mt-4 hidden w-full xl:flex">
            {criando ? "Agendando..." : "Agendar campanha"}
          </Botao>
        </Cartao>
      </aside>
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-texto-suave">{rotulo}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  );
}

function Problemas({
  titulo,
  itens,
  tom,
}: {
  titulo: string;
  itens?: { linha: number; mensagens: string[] }[];
  tom: "erro" | "alerta";
}) {
  if (!itens?.length) return null;
  return (
    <details className="mt-3 rounded-lg border border-borda p-3 text-sm" open={tom === "erro"}>
      <summary className={cx("cursor-pointer font-medium", tom === "erro" ? "text-erro" : "text-alerta")}>
        {titulo} ({itens.length})
      </summary>
      <ul className="mt-2 flex max-h-60 flex-col gap-1 overflow-y-auto text-xs">
        {itens.slice(0, 200).map((p) => (
          <li key={p.linha}>
            <span className="font-semibold">Linha {p.linha}:</span> {p.mensagens.join("; ")}
          </li>
        ))}
      </ul>
    </details>
  );
}
