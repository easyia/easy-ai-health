"use client";

import { useActionState, useState } from "react";
import { Botao, Campo, classeEntrada } from "@/components/ui";
import { entrarComSenha, enviarLink, type EstadoEntrar } from "./acoes";

export function FormularioEntrar() {
  const [modo, setModo] = useState<"senha" | "link">("senha");
  const [estadoSenha, acaoSenha, enviandoSenha] = useActionState<EstadoEntrar, FormData>(entrarComSenha, {});
  const [estadoLink, acaoLink, enviandoLink] = useActionState<EstadoEntrar, FormData>(enviarLink, {});
  const estado = modo === "senha" ? estadoSenha : estadoLink;

  return (
    <div className="flex flex-col gap-4">
      {modo === "senha" ? (
        <form action={acaoSenha} className="flex flex-col gap-4">
          <Campo rotulo="E-mail">
            <input name="email" type="email" autoComplete="email" required className={classeEntrada} />
          </Campo>
          <Campo rotulo="Senha">
            <input name="senha" type="password" autoComplete="current-password" required className={classeEntrada} />
          </Campo>
          <Botao variante="primario" disabled={enviandoSenha}>
            {enviandoSenha ? "Entrando..." : "Entrar"}
          </Botao>
        </form>
      ) : (
        <form action={acaoLink} className="flex flex-col gap-4">
          <Campo rotulo="E-mail" ajuda="Enviamos um link de acesso para o e-mail do seu convite.">
            <input name="email" type="email" autoComplete="email" required className={classeEntrada} />
          </Campo>
          <Botao variante="primario" disabled={enviandoLink}>
            {enviandoLink ? "Enviando..." : "Receber link por e-mail"}
          </Botao>
        </form>
      )}

      {estado.erro && <p role="alert" className="rounded-lg bg-erro-suave px-3 py-2 text-sm text-erro">{estado.erro}</p>}
      {estado.aviso && <p role="status" className="rounded-lg bg-primaria-suave px-3 py-2 text-sm text-primaria-escura">{estado.aviso}</p>}

      <button
        type="button"
        onClick={() => setModo(modo === "senha" ? "link" : "senha")}
        className="text-sm text-primaria hover:underline"
      >
        {modo === "senha" ? "Primeiro acesso ou sem senha? Receber link por e-mail" : "Entrar com e-mail e senha"}
      </button>
    </div>
  );
}
