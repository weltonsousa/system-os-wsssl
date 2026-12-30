// Gráfico de barras simples em SVG (sem biblioteca), para o faturamento mês a mês.
// O último mês fica em destaque; passar o mouse mostra o valor de cada barra.
import { formatarMoeda } from "@/lib/financeiro";

type Ponto = { chave: string; rotulo: string; valor: number; quantidade?: number };

function teto(maximo: number) {
  if (maximo <= 0) return 1000;
  const ordem = Math.pow(10, Math.floor(Math.log10(maximo)));
  const passos = [1, 2, 2.5, 5, 10];
  for (const p of passos) if (p * ordem >= maximo) return p * ordem;
  return 10 * ordem;
}

function abreviar(valor: number) {
  if (valor >= 1000) return `${(valor / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
}

export default function GraficoBarras({ dados, altura = 220 }: { dados: Ponto[]; altura?: number }) {
  const largura = 720;
  const margem = { topo: 12, base: 28, esquerda: 52, direita: 8 };
  const max = teto(Math.max(...dados.map((d) => d.valor), 0));
  const areaAltura = altura - margem.topo - margem.base;
  const areaLargura = largura - margem.esquerda - margem.direita;
  const passo = areaLargura / dados.length;
  const larguraBarra = Math.min(36, passo * 0.6);
  const linhas = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} className="w-full h-auto" role="img" aria-label="Faturamento por mês">
      {linhas.map((f) => {
        const y = margem.topo + areaAltura * (1 - f);
        return (
          <g key={f}>
            <line x1={margem.esquerda} x2={largura - margem.direita} y1={y} y2={y} stroke="var(--color-slate-200)" strokeDasharray={f === 0 ? undefined : "3 4"} />
            <text x={margem.esquerda - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--color-slate-400)">
              {abreviar(max * f)}
            </text>
          </g>
        );
      })}
      {dados.map((d, i) => {
        const h = (d.valor / max) * areaAltura;
        const x = margem.esquerda + passo * i + (passo - larguraBarra) / 2;
        const y = margem.topo + areaAltura - h;
        const atual = i === dados.length - 1;
        return (
          <g key={d.chave}>
            <title>{`${d.rotulo}: ${formatarMoeda(d.valor)}${d.quantidade !== undefined ? ` em ${d.quantidade} OS` : ""}`}</title>
            <rect x={margem.esquerda + passo * i} y={margem.topo} width={passo} height={areaAltura} fill="transparent" />
            <rect
              x={x}
              y={h > 0 ? y : margem.topo + areaAltura - 1}
              width={larguraBarra}
              height={Math.max(h, 1)}
              rx={5}
              fill={atual ? "var(--color-brand-600)" : "var(--color-brand-200)"}
            />
            <text x={x + larguraBarra / 2} y={altura - 8} textAnchor="middle" fontSize="11" fill={atual ? "var(--color-slate-700)" : "var(--color-slate-400)"} fontWeight={atual ? 600 : 400}>
              {d.rotulo}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
