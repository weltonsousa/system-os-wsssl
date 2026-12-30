// Selo de status da OS, com a cor pela fase: inicial, em andamento ou concluída.
// Quando a fase não é conhecida, a cor sai do nome (os nomes de hoje: Pendente, Aberto, Fechado).
export type FaseStatus = "inicial" | "andamento" | "final";

const cores: Record<FaseStatus, string> = {
  inicial: "bg-amber-50 text-amber-700 ring-amber-600/20",
  andamento: "bg-sky-50 text-sky-700 ring-sky-600/20",
  final: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

const pontos: Record<FaseStatus, string> = {
  inicial: "bg-amber-500",
  andamento: "bg-sky-500",
  final: "bg-emerald-500",
};

export function faseDoStatus(status?: { nome_status?: string | null; inicial?: boolean | null; final?: boolean | null } | null): FaseStatus {
  if (status?.final) return "final";
  if (status?.inicial) return "inicial";
  const nome = (status?.nome_status ?? "").toLowerCase();
  if (/fechad|conclu|entreg|finaliz/.test(nome)) return "final";
  if (/pendent|aguard|novo/.test(nome)) return "inicial";
  return "andamento";
}

export default function StatusBadge({
  status,
  atrasada = false,
}: {
  status?: { nome_status?: string | null; inicial?: boolean | null; final?: boolean | null } | null;
  atrasada?: boolean;
}) {
  const fase = faseDoStatus(status);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cores[fase]}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${pontos[fase]}`} />
        {status?.nome_status ?? "Sem status"}
      </span>
      {atrasada && (
        <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset bg-rose-50 text-rose-700 ring-rose-600/20">
          Atrasada
        </span>
      )}
    </span>
  );
}
