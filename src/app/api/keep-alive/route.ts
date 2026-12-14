import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";

// Chamada uma vez por dia pelo Vercel Cron (vercel.json) para o
// Supabase não pausar o projeto por inatividade no plano gratuito.
// Só lê; não grava nada no banco.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 1) Requisição à API do Supabase (conta como atividade do projeto)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  const { error: apiError } = await supabase
    .from("status_servico")
    .select("*", { count: "exact", head: true });

  // 2) Consulta leve direto no banco
  let dbOk = true;
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (e) {
    dbOk = false;
    console.error("keep-alive: erro na consulta ao banco", e);
  }

  if (apiError) console.error("keep-alive: erro na API do Supabase", apiError);

  return NextResponse.json({
    ok: !apiError && dbOk,
    at: new Date().toISOString(),
  });
}
