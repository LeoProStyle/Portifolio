import { randomUUID } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarIndicesClientes, sortearCodigoLivre } from "@/features/clientes/repositorio";
import {
  buscarSaldos,
  estornarMovimento,
  listarMovimentos,
  registrarCompra,
  registrarUsoDeVoucher,
} from "@/features/fidelidade/repositorio";
import { getDb, getMongo } from "@/lib/db";

let banco: MongoMemoryReplSet;
beforeAll(async () => {
  banco = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = banco.getUri();
});
afterAll(async () => {
  await getMongo().close();
  await banco.stop();
});

const op = (clienteId: string, produto: "g10" | "g8" = "g10") => ({
  pedidoId: randomUUID(),
  clienteId,
  gestorId: "gestor",
  produto,
});

describe("lançamentos no banco", () => {
  it("R$ 10 e R$ 8 contam separados", async () => {
    await registrarCompra({ ...op("a"), quantidade: 6 });
    await registrarCompra({ ...op("a", "g8"), quantidade: 6 });
    expect(await buscarSaldos("a")).toEqual({ g10: 6, g8: 6 });
  });

  it("o mesmo envio repetido conta uma vez só", async () => {
    const pedido = { ...op("b"), quantidade: 2 };
    await Promise.all([registrarCompra(pedido), registrarCompra(pedido)]);
    await registrarCompra(pedido);
    expect((await buscarSaldos("b")).g10).toBe(2);
    expect(await listarMovimentos({ clienteId: "b" }, 10)).toHaveLength(1);
  });

  it("compras ao mesmo tempo não se perdem", async () => {
    await Promise.all(Array.from({ length: 12 }, () => registrarCompra({ ...op("c"), quantidade: 1 })));
    expect((await buscarSaldos("c")).g10).toBe(12);
  });

  it("um voucher não é usado duas vezes ao mesmo tempo", async () => {
    await registrarCompra({ ...op("d"), quantidade: 10 });
    const usos = await Promise.allSettled([registrarUsoDeVoucher(op("d")), registrarUsoDeVoucher(op("d"))]);
    expect(usos.filter((u) => u.status === "fulfilled")).toHaveLength(1);
    expect((await buscarSaldos("d")).g10).toBe(0);
  });

  it("estorna uma vez só, na ordem certa", async () => {
    const compra = await registrarCompra({ ...op("e"), quantidade: 10 });
    const uso = await registrarUsoDeVoucher(op("e"));
    await expect(estornarMovimento(compra.id, "gestor")).rejects.toThrow("voucher usado");
    await estornarMovimento(uso.id, "gestor");
    await expect(estornarMovimento(uso.id, "gestor")).rejects.toThrow("já foi estornado");
    await estornarMovimento(compra.id, "gestor");
    expect((await buscarSaldos("e")).g10).toBe(0);
  });
});

it("nunca repete o ID de outra pessoa", async () => {
  await criarIndicesClientes();
  const usuarios = getDb().collection("user");
  await usuarios.insertOne({ email: "a@teste.com", codigo: "11111" });
  const sorteio = ["11111", "11111", "22222"];
  expect(await sortearCodigoLivre(() => sorteio.shift()!)).toBe("22222");
  await expect(usuarios.insertOne({ email: "b@teste.com", codigo: "11111" })).rejects.toThrow("E11000");
});
