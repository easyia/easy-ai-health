"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

const ITENS = [
  { href: "/painel", texto: "Painel" },
  { href: "/campanhas", texto: "Campanhas" },
  { href: "/cidadaos", texto: "Cidadãos" },
  { href: "/agendamentos", texto: "Agendamentos" },
  { href: "/pendencias", texto: "Pendências" },
  { href: "/relatorios", texto: "Relatórios" },
  { href: "/configuracoes", texto: "Configurações" },
];

export function MenuLateral() {
  const caminho = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {ITENS.map((item) => {
        const ativo = caminho === item.href || caminho.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={cx(
              "rounded-lg px-3 py-2 text-sm",
              ativo ? "bg-primaria-suave font-medium text-primaria-escura" : "text-texto-suave hover:bg-neutro-suave hover:text-texto",
            )}
          >
            {item.texto}
          </Link>
        );
      })}
    </nav>
  );
}
