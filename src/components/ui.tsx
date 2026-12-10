import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Tom } from "@/lib/rotulos";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function CabecalhoPagina({
  titulo,
  subtitulo,
  acoes,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  acoes?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-texto-suave">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex gap-2">{acoes}</div>}
    </header>
  );
}

export function Cartao({
  titulo,
  subtitulo,
  acoes,
  children,
  className,
}: {
  titulo?: string;
  subtitulo?: ReactNode;
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("rounded-xl border border-borda bg-superficie p-5", className)}>
      {(titulo || acoes) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {titulo && <h2 className="text-[15px] font-semibold">{titulo}</h2>}
            {subtitulo && <p className="mt-0.5 text-xs text-texto-suave">{subtitulo}</p>}
          </div>
          {acoes}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="rounded-xl border border-borda bg-superficie p-4">
      <p className="text-sm text-texto-suave">{rotulo}</p>
      <p className="mt-1 text-[28px] leading-9 font-semibold">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-sucesso">{detalhe}</p>}
    </div>
  );
}

const TONS: Record<Tom, string> = {
  sucesso: "bg-sucesso-suave text-sucesso",
  alerta: "bg-alerta-suave text-alerta",
  erro: "bg-erro-suave text-erro",
  info: "bg-info-suave text-info",
  neutro: "bg-neutro-suave text-texto-suave",
};

export function Badge({ tom, children }: { tom: Tom; children: ReactNode }) {
  return (
    <span className={cx("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", TONS[tom])}>
      {children}
    </span>
  );
}

const BOTAO = {
  primario: "bg-primaria text-white hover:bg-primaria-escura disabled:opacity-60",
  secundario: "border border-borda bg-superficie text-texto hover:bg-neutro-suave disabled:opacity-60",
  perigo: "border border-erro-suave bg-superficie text-erro hover:bg-erro-suave disabled:opacity-60",
};

export function classeBotao(variante: keyof typeof BOTAO = "secundario", pequeno = false) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors",
    pequeno ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
    BOTAO[variante],
  );
}

export function Botao({
  variante = "secundario",
  pequeno,
  className,
  ...props
}: ComponentProps<"button"> & { variante?: keyof typeof BOTAO; pequeno?: boolean }) {
  return <button className={cx(classeBotao(variante, pequeno), className)} {...props} />;
}

export function BotaoLink({
  variante = "secundario",
  pequeno,
  className,
  ...props
}: ComponentProps<typeof Link> & { variante?: keyof typeof BOTAO; pequeno?: boolean }) {
  return <Link className={cx(classeBotao(variante, pequeno), className)} {...props} />;
}

export function Barra({ valor, total, cor = "bg-primaria" }: { valor: number; total: number; cor?: string }) {
  const largura = total > 0 ? Math.min(100, Math.round((valor / total) * 100)) : 0;
  return (
    <div className="h-1.5 w-full rounded-full bg-neutro-suave">
      <div className={cx("h-1.5 rounded-full", cor)} style={{ width: `${largura}%` }} />
    </div>
  );
}

export function Tabela({ cabecalho, children }: { cabecalho: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-borda bg-superficie">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-borda bg-fundo text-[11px] font-semibold tracking-wide text-texto-suave uppercase">
          <tr>
            {cabecalho.map((c) => (
              <th key={c} className="px-4 py-3 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">{children}</tbody>
      </table>
    </div>
  );
}

export function Celula({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cx("px-4 py-3 align-middle", className)}>{children}</td>;
}

export function DuasLinhas({ principal, secundaria }: { principal: ReactNode; secundaria?: ReactNode }) {
  return (
    <div>
      <div>{principal}</div>
      {secundaria && <div className="text-xs text-texto-suave">{secundaria}</div>}
    </div>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-borda p-8 text-center text-sm text-texto-suave">{children}</p>;
}

export function Abas({ itens }: { itens: { href: string; texto: string; ativo: boolean }[] }) {
  return (
    <nav className="mb-4 flex flex-wrap gap-2">
      {itens.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={cx(
            "rounded-full border px-3 py-1 text-xs font-medium",
            i.ativo ? "border-primaria-suave bg-primaria-suave text-primaria-escura" : "border-borda bg-superficie text-texto-suave hover:bg-neutro-suave",
          )}
        >
          {i.texto}
        </Link>
      ))}
    </nav>
  );
}

export function Campo({ rotulo, children, ajuda }: { rotulo: string; children: ReactNode; ajuda?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{rotulo}</span>
      {children}
      {ajuda && <span className="text-xs text-texto-suave">{ajuda}</span>}
    </label>
  );
}

export const classeEntrada =
  "h-10 rounded-lg border border-borda bg-superficie px-3 text-sm outline-none focus:border-primaria focus:ring-2 focus:ring-primaria-suave";
