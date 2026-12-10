import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { SUPABASE_KEY, SUPABASE_URL, conferirAmbiente } from "./env";

/** Cliente do Supabase com a sessão de quem está usando o painel. Crie um por requisição. */
export async function criarCliente() {
  conferirAmbiente();
  const loja = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll(cookiesParaGravar) {
        try {
          cookiesParaGravar.forEach(({ name, value, options }) => loja.set(name, value, options));
        } catch {
          // Componentes de servidor não gravam cookies; o proxy renova a sessão.
        }
      },
    },
  });
}
