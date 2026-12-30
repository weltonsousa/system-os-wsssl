import { NextResponse } from "next/server";
import { resumoFinanceiro } from "@/lib/financeiro-resumo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await resumoFinanceiro());
  } catch (error) {
    console.error("Erro ao montar o resumo financeiro:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
