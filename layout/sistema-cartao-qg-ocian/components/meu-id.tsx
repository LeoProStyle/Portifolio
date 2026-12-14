"use client";
import { useRef } from "react";

export function MeuId({ svg, codigo }: { svg: string; codigo: string }) {
  const janela = useRef<HTMLDialogElement>(null);
  return (
    <section className="painel text-center">
      <h2 className="text-2xl">Meu ID</h2>
      <p className="mt-2 font-titulo text-6xl leading-none font-extrabold tracking-widest tabular-nums" data-testid="meu-id">
        {codigo}
      </p>
      <p className="mt-3">Informe este número ao comprar seu geladinho.</p>
      <button
        type="button"
        className="mt-1 min-h-11 font-semibold underline underline-offset-4"
        onClick={() => janela.current?.showModal()}
      >
        Mostrar QR Code
      </button>
      <dialog
        ref={janela}
        aria-label="Meu QR Code"
        className="m-auto w-[min(92vw,24rem)] rounded-3xl bg-papel p-6 text-center text-tinta"
      >
        <p className="text-lg font-semibold">Mostre no balcão</p>
        {/* SVG gerado no servidor a partir do ID do próprio cliente. */}
        <div className="mx-auto my-4 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <button type="button" className="botao-claro w-full" onClick={() => janela.current?.close()}>
          Fechar
        </button>
      </dialog>
    </section>
  );
}
