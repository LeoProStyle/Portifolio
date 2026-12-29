import type { Metadata } from "next";
import { LinhaSabor, NovoSabor } from "@/components/gestao-pedidos";
import { TopoGestor } from "@/components/topo-gestor";
import { PRODUTO_IDS, PRODUTOS } from "@/features/fidelidade/regras";
import { listarSabores } from "@/features/pedidos/repositorio";
import { exigirGestor } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cardápio" };

export default async function Cardapio() {
  await exigirGestor();
  const sabores = await listarSabores();

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <TopoGestor />
      <div>
        <h1 className="text-4xl">Cardápio</h1>
        <p className="mt-1 text-suave">
          Só os sabores marcados como disponíveis aparecem para quem pode pedir pelo site.
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <NovoSabor />
        <div className="space-y-6">
          {PRODUTO_IDS.map((produto) => {
            const lista = sabores.filter((s) => s.produto === produto);
            return (
              <section key={produto} className="painel">
                <h2 className="text-2xl">{PRODUTOS[produto].nome}</h2>
                {lista.length ? (
                  <ul className="mt-2">
                    {lista.map((s) => (
                      <LinhaSabor key={s.id} sabor={s} />
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2">Nenhum sabor cadastrado ainda.</p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
