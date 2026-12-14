"use client";

export default function Erro() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-4xl">Não conseguimos carregar</h1>
      <p>Seus selos estão guardados. Verifique a internet e tente de novo.</p>
      <button type="button" className="botao" onClick={() => window.location.reload()}>
        Tentar de novo
      </button>
    </main>
  );
}
