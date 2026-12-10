import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  matcher: [
    // Tudo, menos arquivos estáticos e o modelo de planilha.
    "/((?!_next/static|_next/image|favicon.ico|modelo-agendamentos.csv|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
