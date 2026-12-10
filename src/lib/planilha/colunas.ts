// Contrato da planilha (PRD do piloto, seção "Planilha de entrada e saída").

export const COLUNAS_ENTRADA = [
  "id_municipio",
  "nome_completo",
  "data_nascimento",
  "telefone_1",
  "telefone_2",
  "cns",
  "ubs",
  "data_consulta",
  "hora_consulta",
  "tipo_atendimento",
  "especialidade",
] as const;

export type ColunaEntrada = (typeof COLUNAS_ENTRADA)[number];

export const COLUNAS_OBRIGATORIAS: ColunaEntrada[] = [
  "id_municipio",
  "nome_completo",
  "data_nascimento",
  "telefone_1",
  "data_consulta",
  "hora_consulta",
  "tipo_atendimento",
];

export const COLUNAS_SAIDA = [
  ...COLUNAS_ENTRADA,
  "resultado_agendamento",
  "status_contato",
  "telefone_que_funcionou",
  "tentativas",
  "ultima_tentativa",
  "precisa_de_pessoa",
  "observacao",
] as const;

export type ColunaSaida = (typeof COLUNAS_SAIDA)[number];

// Nomes que as UBS costumam usar no lugar do nome oficial da coluna.
const APELIDOS: Record<string, ColunaEntrada> = {
  id: "id_municipio",
  codigo: "id_municipio",
  prontuario: "id_municipio",
  nome: "nome_completo",
  paciente: "nome_completo",
  nascimento: "data_nascimento",
  data_de_nascimento: "data_nascimento",
  dt_nascimento: "data_nascimento",
  telefone: "telefone_1",
  celular: "telefone_1",
  telefone1: "telefone_1",
  telefone2: "telefone_2",
  telefone_secundario: "telefone_2",
  cartao_sus: "cns",
  cartao_nacional_de_saude: "cns",
  unidade: "ubs",
  data: "data_consulta",
  data_do_atendimento: "data_consulta",
  data_agendamento: "data_consulta",
  hora: "hora_consulta",
  horario: "hora_consulta",
  tipo: "tipo_atendimento",
};

export function nomeDaColuna(titulo: string): ColunaEntrada | null {
  const base = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  if ((COLUNAS_ENTRADA as readonly string[]).includes(base)) return base as ColunaEntrada;
  return APELIDOS[base] ?? null;
}
