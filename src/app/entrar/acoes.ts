"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { criarCliente } from "@/lib/supabase/server";

export type EstadoEntrar = { erro?: string; aviso?: string };

const email = z.string().trim().toLowerCase().email("Informe um e-mail válido.");

export async function entrarComSenha(_: EstadoEntrar, dados: FormData): Promise<EstadoEntrar> {
  const campos = z
    .object({ email, senha: z.string().min(1, "Informe a senha.") })
    .safeParse({ email: dados.get("email"), senha: dados.get("senha") });
  if (!campos.success) return { erro: campos.error.issues[0].message };

  const supabase = await criarCliente();
  const { error } = await supabase.auth.signInWithPassword({
    email: campos.data.email,
    password: campos.data.senha,
  });
  if (error) return { erro: "E-mail ou senha incorretos." };
  redirect("/painel");
}

export async function enviarLink(_: EstadoEntrar, dados: FormData): Promise<EstadoEntrar> {
  const campo = email.safeParse(dados.get("email"));
  if (!campo.success) return { erro: campo.error.issues[0].message };

  const h = await headers();
  const origem = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await criarCliente();
  // Só quem tem convite consegue criar a conta: o banco recusa os demais.
  await supabase.auth.signInWithOtp({
    email: campo.data,
    options: { shouldCreateUser: true, emailRedirectTo: `${origem}/auth/confirmar` },
  });
  return { aviso: "Se este e-mail tiver convite, você vai receber um link para entrar. Confira a caixa de entrada." };
}
