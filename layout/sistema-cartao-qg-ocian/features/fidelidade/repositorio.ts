import "server-only";
import { randomUUID } from "node:crypto";
import type { ClientSession } from "mongodb";
import { getDb, getMongo } from "@/lib/db";
import {
  ErroDeRegra,
  type ProdutoId,
  SALDOS_ZERADOS,
  type Saldos,
  estornar,
  lancarCompra,
  usarVoucher,
  vouchers,
} from "./regras";

type CartaoDoc = { _id: string; saldos: Saldos; atualizadoEm: Date };

export type TipoMovimento = "compra" | "voucher" | "estorno";

type MovimentoDoc = {
  /** Gerado no aparelho do gestor: repetir o mesmo envio não lança duas vezes. */
  _id: string;
  clienteId: string;
  gestorId: string;
  tipo: TipoMovimento;
  produto: ProdutoId;
  /** Quanto o saldo mudou: +3 numa compra de 3, -10 no uso de um voucher. */
  variacao: number;
  vouchersGerados: number;
  criadoEm: Date;
  estornadoEm?: Date;
  estornoDe?: string;
};

export type Movimento = Omit<MovimentoDoc, "_id"> & { id: string };

const cartoes = () => getDb().collection<CartaoDoc>("cartoes");
const movimentos = () => getDb().collection<MovimentoDoc>("movimentos");

const paraMovimento = ({ _id, ...resto }: MovimentoDoc): Movimento => ({ id: _id, ...resto });

export async function criarIndicesFidelidade() {
  await movimentos().createIndex({ clienteId: 1, criadoEm: -1 });
  await movimentos().createIndex({ criadoEm: -1 });
}

export async function buscarSaldos(clienteId: string): Promise<Saldos> {
  const cartao = await cartoes().findOne({ _id: clienteId });
  return { ...SALDOS_ZERADOS, ...cartao?.saldos };
}

export async function buscarSaldosDeVarios(ids: string[]) {
  const docs = await cartoes().find({ _id: { $in: ids } }).toArray();
  return new Map(docs.map((d) => [d._id, { ...SALDOS_ZERADOS, ...d.saldos }]));
}

export async function listarMovimentos(filtro: { clienteId?: string }, limite: number) {
  const docs = await movimentos().find(filtro).sort({ criadoEm: -1 }).limit(limite).toArray();
  return docs.map(paraMovimento);
}

/** Muda o saldo dentro da transação; quem chama grava o histórico junto. */
async function mudarSaldo(
  clienteId: string,
  produto: ProdutoId,
  sessao: ClientSession,
  calcular: (saldo: number) => number,
) {
  const cartao = await cartoes().findOne({ _id: clienteId }, { session: sessao });
  const antes = cartao?.saldos[produto] ?? 0;
  const depois = calcular(antes);
  await cartoes().updateOne(
    { _id: clienteId },
    { $set: { [`saldos.${produto}`]: depois, atualizadoEm: new Date() } },
    { session: sessao },
  );
  return { antes, depois };
}

const garantirCartao = (clienteId: string) =>
  cartoes().updateOne(
    { _id: clienteId },
    { $setOnInsert: { saldos: SALDOS_ZERADOS, atualizadoEm: new Date() } },
    { upsert: true },
  );

type Operacao = {
  pedidoId: string;
  clienteId: string;
  gestorId: string;
  produto: ProdutoId;
};

async function registrar(
  tipo: "compra" | "voucher",
  { pedidoId, clienteId, gestorId, produto }: Operacao,
  calcular: (saldo: number) => number,
): Promise<Movimento> {
  await garantirCartao(clienteId);
  return getMongo().withSession((sessao) =>
    sessao.withTransaction(async () => {
      const repetido = await movimentos().findOne({ _id: pedidoId }, { session: sessao });
      if (repetido) return paraMovimento(repetido);

      const { antes, depois } = await mudarSaldo(clienteId, produto, sessao, calcular);
      const doc: MovimentoDoc = {
        _id: pedidoId,
        clienteId,
        gestorId,
        tipo,
        produto,
        variacao: depois - antes,
        vouchersGerados: Math.max(0, vouchers(depois) - vouchers(antes)),
        criadoEm: new Date(),
      };
      await movimentos().insertOne(doc, { session: sessao });
      return paraMovimento(doc);
    }),
  );
}

export const registrarCompra = (op: Operacao & { quantidade: number }) =>
  registrar("compra", op, (saldo) => lancarCompra(saldo, op.quantidade));

export const registrarUsoDeVoucher = (op: Operacao) => registrar("voucher", op, usarVoucher);

export async function estornarMovimento(movimentoId: string, gestorId: string) {
  return getMongo().withSession((sessao) =>
    sessao.withTransaction(async () => {
      const original = await movimentos().findOne({ _id: movimentoId }, { session: sessao });
      if (!original || original.tipo === "estorno") {
        throw new ErroDeRegra("Este lançamento não pode ser estornado.");
      }
      if (original.estornadoEm) throw new ErroDeRegra("Este lançamento já foi estornado.");

      const agora = new Date();
      await mudarSaldo(original.clienteId, original.produto, sessao, (saldo) =>
        estornar(saldo, original.variacao),
      );
      await movimentos().updateOne(
        { _id: movimentoId },
        { $set: { estornadoEm: agora } },
        { session: sessao },
      );
      const doc: MovimentoDoc = {
        _id: randomUUID(),
        clienteId: original.clienteId,
        gestorId,
        tipo: "estorno",
        produto: original.produto,
        variacao: -original.variacao,
        vouchersGerados: 0,
        criadoEm: agora,
        estornoDe: movimentoId,
      };
      await movimentos().insertOne(doc, { session: sessao });
      return paraMovimento(doc);
    }),
  );
}

export async function apagarDadosDoCliente(clienteId: string) {
  await movimentos().deleteMany({ clienteId });
  await cartoes().deleteOne({ _id: clienteId });
}
