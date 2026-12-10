import type { Metadata } from "next";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

const ERROS: Record<string, string> = {
  link: "O link de acesso expirou ou já foi usado. Peça um novo.",
  sem_perfil: "Seu usuário ainda não tem acesso ao painel. Fale com a coordenação da sua UBS.",
};

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const { erro } = await searchParams;
  const mensagem = typeof erro === "string" ? ERROS[erro] : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-borda bg-superficie p-8">
        <p className="text-2xl font-semibold text-primaria">easy health.</p>
        <p className="mb-6 text-xs text-texto-suave">Secretaria Municipal de Saúde</p>
        {mensagem && (
          <div className="mb-4 flex flex-col gap-2 rounded-lg bg-alerta-suave px-3 py-2 text-sm text-alerta">
            <p>{mensagem}</p>
            {erro === "sem_perfil" && (
              <form action="/auth/sair" method="post">
                <button className="font-medium underline">Sair desta conta</button>
              </form>
            )}
          </div>
        )}
        <FormularioEntrar />
        <p className="mt-6 text-xs text-texto-suave">
          Acesso restrito à equipe convidada pela Secretaria. Os dados seguem a LGPD: a prefeitura é a
          controladora e cada pessoa só vê a própria UBS.
        </p>
      </div>
    </main>
  );
}
