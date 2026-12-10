import { MenuLateral } from "@/components/menu-lateral";
import { obterSessao } from "@/lib/sessao";
import { PAPEL } from "@/lib/rotulos";

export default async function LayoutPainel({ children }: LayoutProps<"/">) {
  const { usuario, municipio } = await obterSessao();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col justify-between border-r border-borda bg-superficie px-4 py-6">
        <div>
          <div className="mb-6 px-2">
            <p className="text-xl font-semibold text-primaria">easy health.</p>
            <p className="text-xs text-texto-suave">Secretaria Municipal de Saúde</p>
            <p className="text-xs text-texto-suave">
              {municipio.nome} · {municipio.uf}
            </p>
          </div>
          <MenuLateral />
        </div>
        <div className="rounded-lg bg-fundo p-3">
          <p className="text-sm font-semibold">{usuario.nome}</p>
          <p className="text-xs text-texto-suave">
            {PAPEL[usuario.papel]}
            {usuario.ubsNome ? ` · ${usuario.ubsNome}` : " · todas as UBS"}
          </p>
          <form action="/auth/sair" method="post" className="mt-2">
            <button className="text-xs font-medium text-primaria hover:underline">Sair</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-7">{children}</main>
    </div>
  );
}
