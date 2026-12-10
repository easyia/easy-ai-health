import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { criarCliente } from "@/lib/supabase/server";

/** Destino do link de acesso enviado por e-mail. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const supabase = await criarCliente();

  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && tipo) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })).error;
  }

  const destino = url.clone();
  destino.search = "";
  destino.pathname = ok ? "/painel" : "/entrar";
  if (!ok) destino.searchParams.set("erro", "link");
  return NextResponse.redirect(destino);
}
