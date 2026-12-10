import { COLUNAS_OBRIGATORIAS, nomeDaColuna, type ColunaEntrada } from "./colunas";
import {
  chave,
  cnsValido,
  normalizarData,
  normalizarHora,
  normalizarTelefone,
  normalizarTipo,
  texto,
  type Celula,
  type TipoAtendimento,
} from "./normalizar";

/** Linha pronta para a função importar_agendamentos do banco. */
export type LinhaImportacao = {
  id_municipio: string;
  nome_completo: string;
  data_nascimento: string;
  telefone_1: string;
  telefone_2: string;
  cns: string;
  data_hora: string; // horário local do município, aaaa-mm-ddTHH:MM:00
  tipo_atendimento: TipoAtendimento;
  especialidade: string;
};

export type Problema = { linha: number; mensagens: string[] };

export type ResultadoValidacao = {
  validas: LinhaImportacao[];
  rejeitadas: Problema[];
  avisos: Problema[];
};

export class PlanilhaInvalida extends Error {}

export const LIMITE_LINHAS = 5000;

type Opcoes = {
  /** Nome da UBS escolhida no painel; linhas de outra UBS são recusadas. */
  ubs: string;
  /** Data de hoje (aaaa-mm-dd) no fuso do município. */
  hoje: string;
};

function mesmaUbs(daLinha: string, escolhida: string): boolean {
  const a = chave(daLinha).replace(/^ubs\s+/, "");
  const b = chave(escolhida).replace(/^ubs\s+/, "");
  return a === b || a.includes(b) || b.includes(a);
}

/**
 * Valida a planilha inteira. A primeira linha é o cabeçalho.
 * Números de linha nas mensagens seguem a planilha (cabeçalho = linha 1).
 */
export function validarPlanilha(tabela: Celula[][], opcoes: Opcoes): ResultadoValidacao {
  const inicio = tabela.findIndex((linha) => linha.some((c) => texto(c) !== ""));
  if (inicio === -1) throw new PlanilhaInvalida("A planilha está vazia.");

  const posicao = new Map<ColunaEntrada, number>();
  tabela[inicio].forEach((titulo, i) => {
    const nome = nomeDaColuna(texto(titulo));
    if (nome && !posicao.has(nome)) posicao.set(nome, i);
  });
  const faltando = COLUNAS_OBRIGATORIAS.filter((c) => !posicao.has(c));
  if (faltando.length > 0) {
    throw new PlanilhaInvalida(`Faltam colunas obrigatórias: ${faltando.join(", ")}.`);
  }

  const dados = tabela.slice(inicio + 1);
  if (dados.length > LIMITE_LINHAS) {
    throw new PlanilhaInvalida(
      `A planilha tem ${dados.length} linhas. Envie no máximo ${LIMITE_LINHAS} por vez.`,
    );
  }

  const validas: LinhaImportacao[] = [];
  const rejeitadas: Problema[] = [];
  const avisos: Problema[] = [];
  const vistas = new Map<string, number>();

  dados.forEach((linha, i) => {
    const numero = inicio + i + 2;
    const celula = (coluna: ColunaEntrada): Celula => {
      const p = posicao.get(coluna);
      return p === undefined ? null : linha[p];
    };
    if (linha.every((c) => texto(c) === "")) return;

    const erros: string[] = [];
    const alertas: string[] = [];

    const id = texto(celula("id_municipio"));
    if (!id) erros.push("id_municipio vazio");

    const nome = texto(celula("nome_completo")).replace(/\s+/g, " ");
    if (nome.length < 3) erros.push("nome_completo vazio ou curto demais");

    const nascimento = normalizarData(celula("data_nascimento"));
    if (!nascimento) erros.push("data_nascimento inválida");
    else if (nascimento > opcoes.hoje) erros.push("data_nascimento no futuro");

    const tel1 = normalizarTelefone(celula("telefone_1"));
    if (!tel1) erros.push("telefone_1 inválido");
    else if (tel1.ajustado) alertas.push("telefone_1 sem o nono dígito: 9 acrescentado");

    let tel2 = "";
    if (texto(celula("telefone_2"))) {
      const t = normalizarTelefone(celula("telefone_2"));
      if (!t) alertas.push("telefone_2 inválido: ignorado");
      else if (t.e164 !== tel1?.e164) {
        tel2 = t.e164;
        if (t.ajustado) alertas.push("telefone_2 sem o nono dígito: 9 acrescentado");
      }
    }

    let cns = texto(celula("cns")).replace(/\D/g, "");
    if (cns && !cnsValido(cns)) {
      alertas.push("cns inválido: ignorado");
      cns = "";
    }

    const ubs = texto(celula("ubs"));
    if (ubs && !mesmaUbs(ubs, opcoes.ubs)) {
      erros.push(`ubs "${ubs}" diferente da UBS escolhida (${opcoes.ubs})`);
    }

    const data = normalizarData(celula("data_consulta"));
    if (!data) erros.push("data_consulta inválida");
    const hora = normalizarHora(celula("hora_consulta"));
    if (!hora) erros.push("hora_consulta inválida");

    const tipo = normalizarTipo(celula("tipo_atendimento"));
    if (!tipo) erros.push("tipo_atendimento deve ser consulta, exame ou procedimento");

    if (erros.length === 0 && data && hora) {
      const chaveLinha = `${id}|${data}T${hora}`;
      const anterior = vistas.get(chaveLinha);
      if (anterior) erros.push(`repete a linha ${anterior} (mesma pessoa e horário)`);
      else vistas.set(chaveLinha, numero);
    }

    if (alertas.length > 0) avisos.push({ linha: numero, mensagens: alertas });
    if (erros.length > 0) {
      rejeitadas.push({ linha: numero, mensagens: erros });
      return;
    }

    validas.push({
      id_municipio: id,
      nome_completo: nome,
      data_nascimento: nascimento!,
      telefone_1: tel1!.e164,
      telefone_2: tel2,
      cns,
      data_hora: `${data}T${hora}:00`,
      tipo_atendimento: tipo!,
      especialidade: texto(celula("especialidade")),
    });
  });

  return { validas, rejeitadas, avisos };
}
