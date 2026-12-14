import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LinhaHistorico } from "@/components/historico";
import { LeitorQr } from "@/components/leitor-qr";
import { TopoGestor } from "@/components/topo-gestor";
import { lerCodigo } from "@/features/clientes/codigo";
import {
  buscarClientePorCodigo,
  buscarVarios,
  contarClientes,
  procurarClientes,
} from "@/features/clientes/repositorio";
import { META, PRODUTO_IDS, PRODUTOS, SALDOS_ZERADOS, selos, vouchers } from "@/features/fidelidade/regras";
import { buscarSaldosDeVarios, listarMovimentos } from "@/features/fidelidade/repositorio";
import { exigirGestor } from "@/lib/sessao";

export const metadata: Metadata = { title: "Painel do gestor" };

export default async function Painel({ searchParams }: PageProps<"/gestor">) {
  await exigirGestor();
  const { q } = await searchParams;
  const busca = typeof q === "string" ? q.trim() : "";

  const codigo = lerCodigo(busca);
  if (codigo && (await buscarClientePorCodigo(codigo))) redirect(`/gestor/cliente/${codigo}`);

  const [clientes, total, movimentos] = await Promise.all([
    procurarClientes(busca),
    contarClientes(),
    listarMovimentos({}, 10),
  ]);
  const [saldos, nomes] = await Promise.all([
    buscarSaldosDeVarios(clientes.map((c) => c.id)),
    buscarVarios(movimentos.map((m) => m.clienteId)),
  ]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <TopoGestor />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-5">
          <h1 className="text-4xl">Quem está comprando?</h1>
          <form className="painel" role="search" aria-label="Buscar por ID">
            <label className="font-semibold" htmlFor="id-cliente">
              ID do cliente
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="id-cliente"
                className="campo mt-0 min-w-0 text-2xl font-bold tracking-widest tabular-nums"
                name="q"
                inputMode="numeric"
                pattern="[0-9]{5}"
                title="Os 5 números do cartão"
                maxLength={5}
                autoComplete="off"
                autoFocus
                required
              />
              <button className="botao">Abrir</button>
            </div>
          </form>
          <LeitorQr />
          <form className="flex gap-2" role="search">
            <input
              className="campo mt-0 min-w-0"
              type="search"
              name="q"
              defaultValue={busca}
              placeholder="Ou busque nome ou email"
              aria-label="Buscar cliente por nome ou email"
            />
            <button className="botao-claro">Buscar</button>
          </form>
          <section className="painel">
            <h2 className="text-2xl">{busca ? `Resultado para “${busca}”` : "Clientes mais recentes"}</h2>
            <p className="text-suave">
              {total} {total === 1 ? "cliente cadastrado" : "clientes cadastrados"}
            </p>
            {clientes.length ? (
              <ul className="mt-2">
                {clientes.map((c) => {
                  const saldo = saldos.get(c.id) ?? SALDOS_ZERADOS;
                  const gratis = PRODUTO_IDS.reduce((soma, id) => soma + vouchers(saldo[id]), 0);
                  return (
                    <li key={c.id} className="border-b border-linha last:border-0">
                      <Link
                        href={`/gestor/cliente/${c.codigo}`}
                        className="flex items-center justify-between gap-4 py-3 hover:underline"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{c.nome}</span>
                          <span className="block truncate text-sm text-suave">ID {c.codigo}, {c.email}</span>
                        </span>
                        <span className="shrink-0 text-right text-sm tabular-nums">
                          {PRODUTO_IDS.map((id) => (
                            <span key={id} className="block">
                              R$ {PRODUTOS[id].preco}: {selos(saldo[id])}/{META}
                            </span>
                          ))}
                          {gratis > 0 && <span className="block font-bold">{gratis} grátis</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3">
                {busca
                  ? "Ninguém encontrado. Confira o ID no cartão ou busque pelo nome."
                  : "Nenhum cliente ainda. Peça para o cliente abrir o site e criar o cartão."}
              </p>
            )}
          </section>
        </div>
        <section className="painel">
          <h2 className="text-2xl">Últimos lançamentos</h2>
          {movimentos.length ? (
            <ul className="mt-2">
              {movimentos.map((m) => (
                <LinhaHistorico key={m.id} movimento={m} nome={nomes.get(m.clienteId)?.nome ?? "Conta apagada"} />
              ))}
            </ul>
          ) : (
            <p className="mt-2">As compras lançadas aparecem aqui.</p>
          )}
        </section>
      </div>
    </main>
  );
}
