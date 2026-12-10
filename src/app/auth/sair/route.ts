import { NextResponse, type NextRequest } from "next/server";
import { criarCliente } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await criarCliente();
  await supabase.auth.signOut();
  const destino = request.nextUrl.clone();
  destino.pathname = "/entrar";
  destino.search = "";
  return NextResponse.redirect(destino, { status: 303 });
}
