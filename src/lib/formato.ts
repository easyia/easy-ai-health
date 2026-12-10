// Formatação em português e no fuso do município.

const numero = new Intl.NumberFormat("pt-BR");
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const fmtNumero = (n: number | null | undefined) => numero.format(n ?? 0);
export const fmtMoeda = (centavos: number | null | undefined) => moeda.format((centavos ?? 0) / 100);
export const fmtPercentual = (parte: number, total: number) =>
  total > 0 ? `${Math.round((parte / total) * 100)}%` : "0%";

function partes(iso: string, fuso: string) {
  const f = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return p as Record<"day" | "month" | "year" | "hour" | "minute", string>;
}

/** 03/03 · 09:00 */
export function fmtDiaHora(iso: string, fuso: string) {
  const p = partes(iso, fuso);
  return `${p.day}/${p.month} · ${p.hour}:${p.minute}`;
}

/** 03/03/2027 */
export function fmtData(iso: string, fuso: string) {
  const p = partes(iso, fuso);
  return `${p.day}/${p.month}/${p.year}`;
}

/** aaaa-mm-dd (data sem horário, como vem do banco) → dd/mm/aaaa */
export function fmtDataSimples(data: string | null) {
  if (!data) return "";
  const [a, m, d] = data.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

/** Data de hoje (aaaa-mm-dd) no fuso do município. */
export function hojeNoFuso(fuso: string, agora = new Date()) {
  const p = partes(agora.toISOString(), fuso);
  return `${p.year}-${p.month}-${p.day}`;
}

export function somarDias(data: string, dias: number) {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Instante (ISO com deslocamento) da meia-noite local de uma data no fuso do município. */
export function meiaNoite(data: string, fuso: string) {
  const nome = new Intl.DateTimeFormat("en-US", { timeZone: fuso, timeZoneName: "longOffset" })
    .formatToParts(new Date(`${data}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName")?.value;
  const deslocamento = nome && nome !== "GMT" ? nome.replace("GMT", "") : "+00:00";
  return `${data}T00:00:00${deslocamento}`;
}

/** Dia da semana: 0 = domingo. */
export function diaDaSemana(data: string) {
  return new Date(`${data}T12:00:00Z`).getUTCDay();
}

export function tempoDesde(iso: string, agora = new Date()) {
  const minutos = Math.max(0, Math.round((agora.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `${horas} h`;
  return `${Math.round(horas / 24)} d`;
}

export function telefone(e164: string | null | undefined) {
  if (!e164) return "—";
  const m = e164.match(/^\+55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164;
}

/** "2026-12-11T08:00" no fuso do município → ISO com deslocamento. */
export function comFuso(dataHoraLocal: string, fuso: string) {
  const inicio = meiaNoite(dataHoraLocal.slice(0, 10), fuso);
  return `${dataHoraLocal.slice(0, 16)}:00${inicio.slice(19)}`;
}

/** Agora no fuso do município, no formato do campo datetime-local. */
export function agoraLocal(fuso: string, agora = new Date()) {
  const p = new Intl.DateTimeFormat("sv-SE", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(agora);
  return p.replace(" ", "T");
}
