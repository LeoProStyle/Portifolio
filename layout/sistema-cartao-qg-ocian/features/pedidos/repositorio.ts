import "server-only";
import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { ErroDeRegra, type ProdutoId } from "@/features/fidelidade/regras";
import { registrarCompra } from "@/features/fidelidade/repositorio";
import { getDb } from "@/lib/db";
import {
  type ItemPedido,
  type Sabor,
  type StatusPedido,
  limparNomeSabor,
  montarItens,
  quantidadesPorTipo,
  totalDoPedido,
} from "./regras";

type SaborDoc = { _id: string; nome: string; produto: ProdutoId; disponivel: boolean; criadoEm: Date };

type PedidoDoc = {
  /** Gerado no aparelho do cliente: confirmar duas vezes não cria dois pedidos. */
  _id: string;
  clienteId: string;
  itens: ItemPedido[];
  total: number;
  status: StatusPedido;
  criadoEm: Date;
  finalizadoEm?: Date;
  gestorId?: string;
  /** Um ID de lançamento por tipo, criado junto com o pedido: a entrega nunca lança duas vezes. */
  movimentoIds: Partial<Record<ProdutoId, string>>;
};

export type Pedido = Omit<PedidoDoc, "_id"> & { id: string };

const sabores = () => getDb().collection<SaborDoc>("sabores");
const pedidos = () => getDb().collection<PedidoDoc>("pedidos");

/** "Morango" e "morango " são o mesmo sabor. */
const SEM_CAIXA = { locale: "pt", strength: 1 };

const paraSabor = ({ _id, nome, produto, disponivel }: SaborDoc): Sabor => ({ id: _id, nome, produto, disponivel });
const paraPedido = ({ _id, ...resto }: PedidoDoc): Pedido => ({ id: _id, ...resto });

export async function criarIndicesPedidos() {
  await sabores().createIndex({ produto: 1, nome: 1 }, { unique: true, collation: SEM_CAIXA });
  await pedidos().createIndex({ status: 1, criadoEm: -1 });
  await pedidos().createIndex({ clienteId: 1, criadoEm: -1 });
}

// ---------- Cardápio ----------

export async function listarSabores(filtro: { soDisponiveis?: boolean } = {}) {
  const docs = await sabores()
    .find(filtro.soDisponiveis ? { disponivel: true } : {})
    .collation(SEM_CAIXA)
    .sort({ nome: 1 })
    .toArray();
  return docs.map(paraSabor);
}

export async function criarSabor(nome: string, produto: ProdutoId) {
  const limpo = limparNomeSabor(nome);
  const repetido = await sabores().findOne({ produto, nome: limpo }, { collation: SEM_CAIXA });
  if (repetido) throw new ErroDeRegra("Este sabor já está no cardápio.");
  try {
    const doc: SaborDoc = { _id: randomUUID(), nome: limpo, produto, disponivel: true, criadoEm: new Date() };
    await sabores().insertOne(doc);
    return paraSabor(doc);
  } catch (erro) {
    if (erro instanceof MongoServerError && erro.code === 11000) {
      throw new ErroDeRegra("Este sabor já está no cardápio.");
    }
    throw erro;
  }
}

export async function mudarDisponibilidade(saborId: string, disponivel: boolean) {
  const { matchedCount } = await sabores().updateOne({ _id: saborId }, { $set: { disponivel } });
  if (!matchedCount) throw new ErroDeRegra("Sabor não encontrado. Atualize a página.");
}

/** Pedidos antigos guardam o nome do sabor, então apagar não estraga o histórico. */
export async function removerSabor(saborId: string) {
  await sabores().deleteOne({ _id: saborId });
}

// ---------- Pedidos ----------

export async function criarPedido(dados: {
  pedidoId: string;
  clienteId: string;
  itens: { saborId: string; quantidade: number }[];
}) {
  const repetido = await pedidos().findOne({ _id: dados.pedidoId });
  if (repetido) {
    if (repetido.clienteId !== dados.clienteId) throw new ErroDeRegra("Pedido inválido.");
    return paraPedido(repetido);
  }
  const cardapio = await sabores()
    .find({ _id: { $in: dados.itens.map((i) => i.saborId) } })
    .toArray();
  const itens = montarItens(dados.itens, cardapio.map(paraSabor));
  const movimentoIds = Object.fromEntries(
    Object.keys(quantidadesPorTipo(itens)).map((produto) => [produto, randomUUID()]),
  );
  const doc: PedidoDoc = {
    _id: dados.pedidoId,
    clienteId: dados.clienteId,
    itens,
    total: totalDoPedido(itens),
    status: "novo",
    criadoEm: new Date(),
    movimentoIds,
  };
  try {
    await pedidos().insertOne(doc);
  } catch (erro) {
    // Dois envios iguais ao mesmo tempo: o segundo encontra o primeiro.
    if (erro instanceof MongoServerError && erro.code === 11000) {
      const salvo = await pedidos().findOne({ _id: dados.pedidoId });
      if (salvo?.clienteId === dados.clienteId) return paraPedido(salvo);
    }
    throw erro;
  }
  return paraPedido(doc);
}

export async function listarPedidos(filtro: { status?: StatusPedido; clienteId?: string }, limite: number) {
  const docs = await pedidos()
    .find({ ...filtro })
    .sort({ criadoEm: filtro.status === "novo" ? 1 : -1 })
    .limit(limite)
    .toArray();
  return docs.map(paraPedido);
}

/** Entregues e cancelados, do mais recente ao mais antigo. */
export async function listarPedidosFinalizados(limite: number) {
  const docs = await pedidos()
    .find({ status: { $in: ["entregue", "cancelado"] } })
    .sort({ finalizadoEm: -1 })
    .limit(limite)
    .toArray();
  return docs.map(paraPedido);
}

export const contarPedidosAbertos = () => pedidos().countDocuments({ status: "novo" });

/**
 * Marca como entregue e lança as compras no cartão. Primeiro troca o status
 * (só sai de "novo"), depois lança: se a internet cair no meio, repetir a
 * entrega completa o que faltou sem lançar duas vezes.
 */
export async function entregarPedido(pedidoId: string, gestorId: string) {
  const atual = await pedidos().findOne({ _id: pedidoId });
  if (!atual) throw new ErroDeRegra("Pedido não encontrado.");
  if (atual.status === "cancelado") throw new ErroDeRegra("Este pedido foi cancelado.");
  if (atual.status === "novo") {
    const { matchedCount } = await pedidos().updateOne(
      { _id: pedidoId, status: "novo" },
      { $set: { status: "entregue", finalizadoEm: new Date(), gestorId } },
    );
    if (!matchedCount) {
      const agora = await pedidos().findOne({ _id: pedidoId });
      if (agora?.status !== "entregue") throw new ErroDeRegra("Este pedido foi cancelado.");
    }
  }
  let vouchersGerados = 0;
  for (const [produto, quantidade] of Object.entries(quantidadesPorTipo(atual.itens))) {
    const tipo = produto as ProdutoId;
    const movimento = await registrarCompra({
      pedidoId: atual.movimentoIds[tipo] ?? randomUUID(),
      clienteId: atual.clienteId,
      gestorId,
      produto: tipo,
      quantidade,
    });
    vouchersGerados += movimento.vouchersGerados;
  }
  return { vouchersGerados };
}

export async function cancelarPedido(pedidoId: string, gestorId: string) {
  const { matchedCount } = await pedidos().updateOne(
    { _id: pedidoId, status: "novo" },
    { $set: { status: "cancelado", finalizadoEm: new Date(), gestorId } },
  );
  if (!matchedCount) throw new ErroDeRegra("Só dá para cancelar um pedido que ainda não foi entregue.");
}

export async function apagarPedidosDoCliente(clienteId: string) {
  await pedidos().deleteMany({ clienteId });
}
