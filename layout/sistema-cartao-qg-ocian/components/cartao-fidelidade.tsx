import Image from "next/image";
import type { CSSProperties } from "react";
import { META, PRODUTOS, type ProdutoId, selos, vouchers } from "@/features/fidelidade/regras";

const CORES = {
  g10: { fundo: "bg-g10", suco: "var(--color-g10-suco)" },
  g8: { fundo: "bg-g8", suco: "var(--color-g8-suco)" },
} satisfies Record<ProdutoId, { fundo: string; suco: string }>;

/** Um saquinho de geladinho: cheio quando o selo foi ganho, vazio quando falta. */
function Geladinho({ cheio, suco, ordem }: { cheio: boolean; suco: string; ordem: number }) {
  return (
    <svg viewBox="0 0 24 76" className="h-auto w-full" aria-hidden="true">
      <path d="M7 2h10l-3 9h-4z" fill={cheio ? "#fff" : "none"} stroke="#102f3a" strokeOpacity={cheio ? 1 : 0.4} strokeWidth="2" strokeLinejoin="round" />
      <rect x="3" y="11" width="18" height="62" rx="8" fill={cheio ? "#fff" : "#fff6"} />
      {cheio && (
        <>
          <rect className="suco" style={{ "--i": ordem } as CSSProperties} x="3" y="16" width="18" height="57" rx="8" fill={suco} />
          <path d="M8 24v30" stroke="#fff" strokeOpacity=".6" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      <rect x="3" y="11" width="18" height="62" rx="8" fill="none" stroke="#102f3a" strokeOpacity={cheio ? 1 : 0.4} strokeWidth="2" strokeDasharray={cheio ? undefined : "4 3"} />
    </svg>
  );
}

export function CartaoFidelidade({
  produto,
  saldo,
  imagem,
}: {
  produto: ProdutoId;
  saldo: number;
  imagem?: string | null;
}) {
  const { nome } = PRODUTOS[produto];
  const { fundo, suco } = CORES[produto];
  const ganhos = selos(saldo);
  const faltam = META - ganhos;
  return (
    <section className={`${fundo} rounded-3xl p-5 text-tinta`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {imagem && (
            <Image src={imagem} alt="" width={48} height={48} unoptimized className="size-12 rounded-xl object-cover" />
          )}
          <h2 className="text-2xl">{nome}</h2>
        </div>
        <p className="shrink-0 font-titulo text-3xl leading-none font-extrabold tabular-nums">
          {ganhos}
          <span className="text-lg">/{META}</span>
        </p>
      </div>
      <div
        role="img"
        aria-label={`${ganhos} de ${META} selos`}
        className="mt-4 grid grid-cols-10 gap-1.5 sm:gap-2"
      >
        {Array.from({ length: META }, (_, i) => (
          <Geladinho key={i} cheio={i < ganhos} suco={suco} ordem={i} />
        ))}
      </div>
      <p className="mt-4 font-medium">
        {faltam === 1 ? "Falta 1 para ganhar o próximo grátis." : `Faltam ${faltam} para ganhar 1 grátis.`}
      </p>
    </section>
  );
}

/** Vale de troca, mostrado só quando existe voucher disponível. */
export function Voucher({ produto, saldo }: { produto: ProdutoId; saldo: number }) {
  const total = vouchers(saldo);
  if (!total) return null;
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-tinta p-5 text-white">
      <p className="font-titulo text-5xl leading-none font-extrabold tabular-nums">{total}</p>
      <div className="border-l-2 border-dashed border-white/40 pl-4">
        <p className="text-lg font-bold">
          {PRODUTOS[produto].nome} grátis
        </p>
        <p className="text-white/80">Informe seu ID no balcão para trocar.</p>
      </div>
    </div>
  );
}
