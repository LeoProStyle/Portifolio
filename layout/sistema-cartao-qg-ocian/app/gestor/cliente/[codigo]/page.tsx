import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CartaoFidelidade } from "@/components/cartao-fidelidade";
import { PermissaoPedido } from "@/components/gestao-pedidos";
import { LinhaHistorico, descrever, formatarData } from "@/components/historico";
import { BotaoEstornar, Lancador } from "@/components/lancador";
import { RedefinirSenha } from "@/components/redefinir-senha";
import { TopoGestor } from "@/components/topo-gestor";
import { lerCodigo } from "@/features/clientes/codigo";
import { buscarClientePorCodigo } from "@/features/clientes/repositorio";
import { PRODUTO_IDS } from "@/features/fidelidade/regras";
import { buscarSaldos, listarMovimentos } from "@/features/fidelidade/repositorio";
import { getImagens } from "@/features/marca/repositorio";
import { exigirGestor } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cliente" };

export default async function PaginaCliente({ params }: PageProps<"/gestor/cliente/[codigo]">) {
  await exigirGestor();
  const codigo = lerCodigo((await params).codigo);
  const cliente = codigo && (await buscarClientePorCodigo(codigo));
  if (!cliente) notFound();

  const [saldos, movimentos, imagens] = await Promise.all([
    buscarSaldos(cliente.id),
    listarMovimentos({ clienteId: cliente.id }, 30),
    getImagens(),
  ]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <TopoGestor />
      <div>
        <Link href="/gestor" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Trocar de cliente
        </Link>
        <h1 className="text-4xl break-words">{cliente.nome}</h1>
        <p className="break-words text-suave">
          ID {cliente.codigo}, {cliente.email}, desde {formatarData(cliente.desde).split(",")[0]}
        </p>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-2">
        {PRODUTO_IDS.map((id) => (
          <div key={id}>
            <CartaoFidelidade produto={id} saldo={saldos[id]} imagem={imagens[id]} />
            <Lancador clienteId={cliente.id} clienteNome={cliente.nome} produto={id} saldo={saldos[id]} />
          </div>
        ))}
      </div>
      <section className="painel">
        <h2 className="text-2xl">Histórico</h2>
        {movimentos.length ? (
          <ul className="mt-2">
            {movimentos.map((m) => (
              <LinhaHistorico
                key={m.id}
                movimento={m}
                acao={
                  m.tipo !== "estorno" && !m.estornadoEm ? (
                    <BotaoEstornar movimentoId={m.id} descricao={descrever(m)} />
                  ) : null
                }
              />
            ))}
          </ul>
        ) : (
          <p className="mt-2">Nenhum lançamento ainda.</p>
        )}
      </section>
      <PermissaoPedido clienteId={cliente.id} podePedir={cliente.podePedir} />
      <RedefinirSenha clienteId={cliente.id} />
    </main>
  );
}
