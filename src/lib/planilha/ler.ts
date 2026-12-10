import Papa from "papaparse";
import { readSheet } from "read-excel-file/node";
import { PlanilhaInvalida } from "./validar";
import type { Celula } from "./normalizar";

export const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB

function decodificar(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // O Excel em português salva CSV em Windows-1252.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function lerCsv(bytes: Uint8Array): Celula[][] {
  const conteudo = decodificar(bytes).replace(/^﻿/, "");
  const resultado = Papa.parse<string[]>(conteudo, {
    delimitersToGuess: [";", ",", "\t", "|"],
    skipEmptyLines: "greedy",
  });
  const fatal = resultado.errors.find((e) => e.type === "Quotes");
  if (fatal) {
    throw new PlanilhaInvalida(`Não foi possível ler o CSV (linha ${fatal.row ?? "?"}): aspas sem fechar.`);
  }
  return resultado.data;
}

async function lerXlsx(bytes: Uint8Array): Promise<Celula[][]> {
  try {
    return await readSheet(Buffer.from(bytes));
  } catch {
    throw new PlanilhaInvalida("Não foi possível abrir o arquivo do Excel. Salve como .xlsx ou .csv e tente de novo.");
  }
}

/** Lê CSV ou XLSX e devolve as linhas da primeira aba, com o cabeçalho na primeira linha. */
export async function lerPlanilha(nome: string, bytes: Uint8Array): Promise<Celula[][]> {
  if (bytes.byteLength === 0) throw new PlanilhaInvalida("O arquivo está vazio.");
  if (bytes.byteLength > TAMANHO_MAXIMO) {
    throw new PlanilhaInvalida("O arquivo passa de 5 MB. Divida a planilha e envie por partes.");
  }
  const extensao = nome.toLowerCase().split(".").pop();
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK": .xlsx é um zip
  const xlsAntigo = bytes[0] === 0xd0 && bytes[1] === 0xcf;

  if (xlsAntigo || extensao === "xls") {
    throw new PlanilhaInvalida("Arquivos .xls antigos não são aceitos. Salve como .xlsx ou .csv.");
  }
  if (zip || extensao === "xlsx") return lerXlsx(bytes);
  if (extensao === "csv" || extensao === "txt") return lerCsv(bytes);
  throw new PlanilhaInvalida("Envie um arquivo .csv ou .xlsx.");
}
