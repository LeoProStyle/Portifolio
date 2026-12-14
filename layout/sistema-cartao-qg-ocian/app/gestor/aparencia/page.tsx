import type { Metadata } from "next";
import { EnvioImagem } from "@/components/envio-imagem";
import { TopoGestor } from "@/components/topo-gestor";
import { PRODUTO_IDS, PRODUTOS } from "@/features/fidelidade/regras";
import { getImagens } from "@/features/marca/repositorio";
import { configR2 } from "@/lib/env";
import { exigirGestor } from "@/lib/sessao";

export const metadata: Metadata = { title: "Imagens" };

export default async function Aparencia() {
  await exigirGestor();
  const imagens = await getImagens();
  const ativo = !!configR2();
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <TopoGestor />
      <h1 className="text-4xl">Imagens da loja</h1>
      {!ativo && (
        <div role="status" className="rounded-2xl border-2 border-tinta bg-papel p-5">
          <p className="font-bold">O envio de imagens ainda não está ligado</p>
          <p className="mt-1">
            Preencha as cinco variáveis que começam com R2_ no .env.local (ou na Vercel) e reinicie.
          </p>
        </div>
      )}
      <div className="grid items-start gap-6 md:grid-cols-3">
        <EnvioImagem id="logo" titulo="Logo" dica="PNG com fundo transparente, até 3 MB." atual={imagens.logo} ativo={ativo} />
        {PRODUTO_IDS.map((id) => (
          <EnvioImagem key={id} id={id} titulo={PRODUTOS[id].nome} dica="Foto quadrada, até 3 MB." atual={imagens[id]} ativo={ativo} />
        ))}
      </div>
    </main>
  );
}
