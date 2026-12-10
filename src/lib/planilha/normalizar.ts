// Regras de limpeza das colunas da planilha da UBS.
// Cada função devolve o valor normalizado ou null quando não dá para aproveitar.

export type Celula = string | number | boolean | Date | null | undefined;

// DDDs em uso no Brasil (Anatel).
const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97,
  98, 99,
]);

export function texto(valor: Celula): string {
  if (valor === null || valor === undefined) return "";
  if (valor instanceof Date) return valor.toISOString();
  if (typeof valor === "number") {
    // Números grandes (telefone, CNS) não podem virar notação científica.
    return Number.isInteger(valor) ? valor.toFixed(0) : String(valor);
  }
  return String(valor).trim();
}

export function semAcento(valor: string): string {
  return valor.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Minúsculas, sem acento e com espaços simples: para comparar nomes. */
export function chave(valor: string): string {
  return semAcento(valor).toLowerCase().replace(/\s+/g, " ").trim();
}

export type Telefone = { e164: string; ajustado: boolean };

/**
 * Converte um telefone brasileiro em E.164 (+55DDDNÚMERO).
 * Aceita máscara, 0 na frente, +55 e celular antigo sem o 9 (que é acrescentado).
 */
export function normalizarTelefone(valor: Celula): Telefone | null {
  let digitos = texto(valor).replace(/\D/g, "");
  if (!digitos) return null;
  digitos = digitos.replace(/^0+/, "");
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) {
    digitos = digitos.slice(2);
  }
  if (digitos.length !== 10 && digitos.length !== 11) return null;

  const ddd = Number(digitos.slice(0, 2));
  if (!DDDS.has(ddd)) return null;
  let numero = digitos.slice(2);
  let ajustado = false;

  if (numero.length === 9) {
    if (numero[0] !== "9") return null;
  } else if (/^[6-9]/.test(numero)) {
    // Celular cadastrado antes da inclusão do nono dígito.
    numero = `9${numero}`;
    ajustado = true;
  } else if (!/^[2-5]/.test(numero)) {
    return null;
  }

  if (/^(\d)\1+$/.test(numero)) return null; // 99999-9999, 0000-0000...
  return { e164: `+55${ddd}${numero}`, ajustado };
}

// Datas no Excel são dias desde 30/12/1899.
const EPOCA_EXCEL = Date.UTC(1899, 11, 30);
const DIA_MS = 86_400_000;

function dataValida(ano: number, mes: number, dia: number): string | null {
  if (ano < 1900 || ano > 2100) return null;
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) {
    return null;
  }
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** Aceita dd/mm/aaaa, dd-mm-aaaa, aaaa-mm-dd, data do Excel ou número serial. Devolve aaaa-mm-dd. */
export function normalizarData(valor: Celula): string | null {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    return dataValida(valor.getUTCFullYear(), valor.getUTCMonth() + 1, valor.getUTCDate());
  }
  if (typeof valor === "number") {
    if (valor < 1 || valor > 80_000) return null;
    const d = new Date(EPOCA_EXCEL + Math.floor(valor) * DIA_MS);
    return dataValida(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  const t = texto(valor);
  let m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) {
    let ano = Number(m[3]);
    if (m[3].length === 2) ano += ano > 50 ? 1900 : 2000;
    return dataValida(ano, Number(m[2]), Number(m[1]));
  }
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/);
  if (m) return dataValida(Number(m[1]), Number(m[2]), Number(m[3]));
  return null;
}

/** Aceita 8:30, 08:30, 08h30, 8h, 08:30:00, hora do Excel ou fração do dia. Devolve HH:MM. */
export function normalizarHora(valor: Celula): string | null {
  let horas: number;
  let minutos: number;
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    horas = valor.getUTCHours();
    minutos = valor.getUTCMinutes() + (valor.getUTCSeconds() >= 30 ? 1 : 0);
  } else if (typeof valor === "number") {
    if (valor < 0 || valor >= 1) return null;
    const total = Math.round(valor * 24 * 60);
    horas = Math.floor(total / 60);
    minutos = total % 60;
  } else {
    const m = texto(valor)
      .toLowerCase()
      .match(/^(\d{1,2})(?:\s*[:h]\s*(\d{2})?)?(?::\d{2})?\s*(?:min)?$/);
    if (!m) return null;
    horas = Number(m[1]);
    minutos = m[2] ? Number(m[2]) : 0;
  }
  if (minutos === 60) {
    horas += 1;
    minutos = 0;
  }
  if (horas > 23 || minutos > 59) return null;
  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}`;
}

/** Cartão Nacional de Saúde: 15 dígitos, começa com 1, 2, 7, 8 ou 9 e soma ponderada múltipla de 11. */
export function cnsValido(cns: string): boolean {
  if (!/^[12789]\d{14}$/.test(cns)) return false;
  let soma = 0;
  for (let i = 0; i < 15; i++) soma += Number(cns[i]) * (15 - i);
  return soma % 11 === 0;
}

export type TipoAtendimento = "consulta" | "exame" | "procedimento";

export function normalizarTipo(valor: Celula): TipoAtendimento | null {
  const t = chave(texto(valor));
  if (!t) return null;
  if (t.startsWith("consult")) return "consulta";
  if (t.startsWith("exame")) return "exame";
  if (t.startsWith("procedimento")) return "procedimento";
  return null;
}
