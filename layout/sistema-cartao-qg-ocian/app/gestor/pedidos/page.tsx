import type { Metadata } from "next";
import Link from "next/link";
import { AcoesPedido } from "@/components/gestao-pedidos";
import { formatarData } from "@/components/historico";
import { TopoGestor } from "@/components/topo-gestor";
import { buscarVarios } from "@/features/clientes/repositorio";
import { PRODUTOS } from "@/features/fidelidade/regras";
import { type Pedido, listarPedidos, listarPedidosFinalizados } from "@/features/pedidos/repositorio";
import { exigirGestor } from "@/lib/sessao";

export const metadata: Metadata = { title: "Pedidos" };

const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Itens({ pedido }: { pedido: Pedido }) {
  return (
    <ul className="mt-2 space-y-1">
      {pedido.itens.map((item) => (
        <li key={item.saborId} className="break-words">
          <span className="font-bold tabular-nums">{item.quantidade} ×</span> {item.nome}{" "}
          <span className="text-sm text-suave">(R$ {PRODUTOS[item.produto].preco})</span>
        </li>
      ))}
    </ul>
  );
}

export default async function PaginaPedidos() {
  await exigirGestor();
  const [abertos, finalizados] = await Promise.all([
    listarPedidos({ status: "novo" }, 100),
    listarPedidosFinalizados(20),
  ]);
  const clientes = await buscarVarios([...abertos, ...finalizados].map((p) => p.clienteId));

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <TopoGestor />
      <h1 className="text-4xl">Pedidos</h1>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="space-y-4" aria-labelledby="titulo-abertos">
          <h2 id="titulo-abertos" className="text-2xl">
            Para entregar ({abertos.length})
          </h2>
          {abertos.length ? (
            abertos.map((p) => {
              const cliente = clientes.get(p.clienteId);
              const nome = cliente?.nome ?? "Conta apagada";
              return (
                <article key={p.id} className="painel border-l-8 border-tinta">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h3 className="text-xl break-words">
                      {cliente ? (
                        <Link href={`/gestor/cliente/${cliente.codigo}`} className="underline underline-offset-4">
                          {nome}
                        </Link>
                      ) : (
                        nome
                      )}
                    </h3>
                    <p className="text-sm text-suave">
                      {cliente && `ID ${cliente.codigo}, `}
                      {formatarData(p.criadoEm)}
                    </p>
                  </div>
                  <Itens pedido={p} />
                  <p className="mt-2 font-bold">Total: {reais(p.total)}</p>
                  <AcoesPedido pedidoId={p.id} clienteNome={nome} />
                </article>
              );
            })
          ) : (
            <p className="painel">
              Nenhum pedido em aberto. Quando chegar um, o menu mostra o número e o painel apita.
            </p>
          )}
        </section>
        <section className="painel" aria-labelledby="titulo-finalizados">
          <h2 id="titulo-finalizados" className="text-2xl">
            Últimos finalizados
          </h2>
          {finalizados.length ? (
            <ul className="mt-2">
              {finalizados.map((p) => (
                <li key={p.id} className="border-b border-linha py-3 last:border-0">
                  <p className="font-semibold break-words">{clientes.get(p.clienteId)?.nome ?? "Conta apagada"}</p>
                  <p className={p.status === "cancelado" ? "text-suave line-through" : ""}>
                    {p.itens.map((i) => `${i.quantidade} × ${i.nome}`).join(", ")}
                  </p>
                  <p className="text-sm text-suave">
                    {p.status === "entregue" ? "Entregue" : "Cancelado"} em{" "}
                    {formatarData(p.finalizadoEm ?? p.criadoEm)}, {reais(p.total)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2">Os pedidos entregues e cancelados aparecem aqui.</p>
          )}
        </section>
      </div>
    </main>
  );
}
