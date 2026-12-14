import { PRODUTOS } from "@/features/fidelidade/regras";
import type { Movimento } from "@/features/fidelidade/repositorio";

const data = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});
export const formatarData = (d: Date) => data.format(d);

export function descrever(m: Movimento) {
  const produto = PRODUTOS[m.produto].nome;
  if (m.tipo === "compra") return `Compra: ${m.variacao} × ${produto}`;
  if (m.tipo === "voucher") return `Voucher usado: ${produto}`;
  return m.variacao > 0 ? `Estorno de voucher: ${produto}` : `Estorno de compra: ${-m.variacao} × ${produto}`;
}

export function LinhaHistorico({
  movimento,
  nome,
  acao,
}: {
  movimento: Movimento;
  nome?: string;
  acao?: React.ReactNode;
}) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-linha py-3 last:border-0">
      <div className="min-w-0">
        {nome && <p className="truncate font-semibold">{nome}</p>}
        <p className={movimento.estornadoEm ? "text-suave line-through" : ""}>{descrever(movimento)}</p>
        <p className="text-sm text-suave">
          {formatarData(movimento.criadoEm)}
          {movimento.estornadoEm && " (estornado)"}
        </p>
      </div>
      {acao}
    </li>
  );
}
