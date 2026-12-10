import { COLUNAS_SAIDA, type ColunaSaida } from "./colunas";

/** Linha da visão campaign_export, como o Supabase devolve. */
export type LinhaExportacao = {
  id_municipio: string;
  nome_completo: string;
  data_nascimento: string | null;
  telefone_1: string | null;
  telefone_2: string | null;
  cns: string | null;
  ubs: string;
  horario_local: string | null;
  tipo_atendimento: string | null;
  especialidade: string | null;
  resultado_agendamento: string | null;
  status_contato: string | null;
  telefone_que_funcionou: string | null;
  tentativas: number;
  ultima_tentativa_local: string | null;
  precisa_de_pessoa: boolean;
  observacao: string | null;
};

/** +5589999991234 → (89) 99999-1234 */
export function telefoneNacional(e164: string | null): string {
  if (!e164) return "";
  const m = e164.match(/^\+55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164;
}

/** aaaa-mm-dd → dd/mm/aaaa */
export function dataBr(iso: string | null): string {
  if (!iso) return "";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** aaaa-mm-ddTHH:MM:SS → HH:MM */
export function horaBr(iso: string | null): string {
  if (!iso) return "";
  const m = iso.match(/[T ](\d{2}):(\d{2})/);
  return m ? `${m[1]}:${m[2]}` : "";
}

function celulaCsv(valor: string): string {
  // Evita que o Excel interprete texto como fórmula (injeção de CSV).
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

export function paraLinhaSaida(l: LinhaExportacao): Record<ColunaSaida, string> {
  return {
    id_municipio: l.id_municipio,
    nome_completo: l.nome_completo,
    data_nascimento: dataBr(l.data_nascimento),
    telefone_1: telefoneNacional(l.telefone_1),
    telefone_2: telefoneNacional(l.telefone_2),
    cns: l.cns ?? "",
    ubs: l.ubs,
    data_consulta: dataBr(l.horario_local),
    hora_consulta: horaBr(l.horario_local),
    tipo_atendimento: l.tipo_atendimento ?? "",
    especialidade: l.especialidade ?? "",
    resultado_agendamento: l.resultado_agendamento ?? "",
    status_contato: l.status_contato ?? "",
    telefone_que_funcionou: telefoneNacional(l.telefone_que_funcionou),
    tentativas: String(l.tentativas ?? 0),
    ultima_tentativa: l.ultima_tentativa_local
      ? `${dataBr(l.ultima_tentativa_local)} ${horaBr(l.ultima_tentativa_local)}`
      : "",
    precisa_de_pessoa: l.precisa_de_pessoa ? "sim" : "nao",
    observacao: l.observacao ?? "",
  };
}

/** CSV com ponto e vírgula e BOM, que o Excel em português abre direto. */
export function gerarCsv(linhas: LinhaExportacao[]): string {
  const cabecalho = COLUNAS_SAIDA.join(";");
  const corpo = linhas.map((l) => {
    const saida = paraLinhaSaida(l);
    return COLUNAS_SAIDA.map((c) => celulaCsv(saida[c])).join(";");
  });
  return `﻿${[cabecalho, ...corpo].join("\r\n")}\r\n`;
}
