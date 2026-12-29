import { randomUUID } from "node:crypto";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buscarSaldos, listarMovimentos } from "@/features/fidelidade/repositorio";
import { type Sabor, montarItens, quantidadesPorTipo, totalDoPedido } from "@/features/pedidos/regras";
import {
  cancelarPedido,
  contarPedidosAbertos,
  criarIndicesPedidos,
  criarPedido,
  criarSabor,
  entregarPedido,
  listarSabores,
  mudarDisponibilidade,
} from "@/features/pedidos/repositorio";
import { getMongo } from "@/lib/db";

describe("regras do pedido", () => {
  const cardapio: Sabor[] = [
    { id: "m", nome: "Morango", produto: "g10", disponivel: true },
    { id: "c", nome: "Coco", produto: "g8", disponivel: true },
    { id: "u", nome: "Uva", produto: "g8", disponivel: false },
  ];

  it("usa nome e tipo do cardápio, soma por tipo e calcula o total", () => {
    const itens = montarItens(
      [
        { saborId: "m", quantidade: 2 },
        { saborId: "c", quantidade: 3 },
      ],
      cardapio,
    );
    expect(itens[0]).toEqual({ saborId: "m", nome: "Morango", produto: "g10", quantidade: 2 });
    expect(quantidadesPorTipo(itens)).toEqual({ g10: 2, g8: 3 });
    expect(totalDoPedido(itens)).toBe(2 * 10 + 3 * 8);
  });

  it("recusa sabor indisponível, desconhecido, repetido ou quantidade errada", () => {
    expect(() => montarItens([{ saborId: "u", quantidade: 1 }], cardapio)).toThrow("indisponível");
    expect(() => montarItens([{ saborId: "x", quantidade: 1 }], cardapio)).toThrow("indisponível");
    expect(() =>
      montarItens(
        [
          { saborId: "m", quantidade: 1 },
          { saborId: "m", quantidade: 1 },
        ],
        cardapio,
      ),
    ).toThrow("repetido");
    expect(() => montarItens([{ saborId: "m", quantidade: 0 }], cardapio)).toThrow("quantidade");
    expect(() => montarItens([], cardapio)).toThrow("pelo menos um");
  });
});

describe("pedidos no banco", () => {
  let banco: MongoMemoryReplSet;
  beforeAll(async () => {
    banco = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    process.env.MONGODB_URI = banco.getUri();
    await criarIndicesPedidos();
  });
  afterAll(async () => {
    await getMongo().close();
    await banco.stop();
  });

  it("não aceita o mesmo sabor duas vezes, nem com letra diferente", async () => {
    await criarSabor("Limão", "g8");
    await expect(criarSabor("  limão ", "g8")).rejects.toThrow("já está");
    // Mesmo nome no outro tipo pode.
    await criarSabor("Limão", "g10");
  });

  it("o cliente só vê o que está disponível", async () => {
    const sabor = await criarSabor("Abacaxi", "g10");
    await mudarDisponibilidade(sabor.id, false);
    const nomes = (await listarSabores({ soDisponiveis: true })).map((s) => s.nome);
    expect(nomes).not.toContain("Abacaxi");
    expect((await listarSabores()).map((s) => s.nome)).toContain("Abacaxi");
  });

  it("confirmar duas vezes cria um pedido só; entregar lança no cartão uma vez", async () => {
    const morango = await criarSabor("Morango", "g10");
    const coco = await criarSabor("Coco", "g8");
    const dados = {
      pedidoId: randomUUID(),
      clienteId: "cliente-a",
      itens: [
        { saborId: morango.id, quantidade: 7 },
        { saborId: coco.id, quantidade: 4 },
      ],
    };
    const antes = await contarPedidosAbertos();
    await Promise.all([criarPedido(dados), criarPedido(dados)]);
    expect(await contarPedidosAbertos()).toBe(antes + 1);

    await Promise.all([entregarPedido(dados.pedidoId, "gestor"), entregarPedido(dados.pedidoId, "gestor")]);
    await entregarPedido(dados.pedidoId, "gestor");
    expect(await buscarSaldos("cliente-a")).toEqual({ g10: 7, g8: 4 });
    expect(await listarMovimentos({ clienteId: "cliente-a" }, 10)).toHaveLength(2);
    expect(await contarPedidosAbertos()).toBe(antes);
    await expect(cancelarPedido(dados.pedidoId, "gestor")).rejects.toThrow("não foi entregue");
  });

  it("pedido cancelado não vai para o cartão", async () => {
    const sabor = await criarSabor("Maracujá", "g10");
    const pedido = await criarPedido({
      pedidoId: randomUUID(),
      clienteId: "cliente-b",
      itens: [{ saborId: sabor.id, quantidade: 3 }],
    });
    await cancelarPedido(pedido.id, "gestor");
    await expect(entregarPedido(pedido.id, "gestor")).rejects.toThrow("cancelado");
    expect((await buscarSaldos("cliente-b")).g10).toBe(0);
  });

  it("outro cliente não reaproveita o número de um pedido", async () => {
    const sabor = await criarSabor("Goiaba", "g8");
    const pedidoId = randomUUID();
    await criarPedido({ pedidoId, clienteId: "dono", itens: [{ saborId: sabor.id, quantidade: 1 }] });
    await expect(
      criarPedido({ pedidoId, clienteId: "intruso", itens: [{ saborId: sabor.id, quantidade: 1 }] }),
    ).rejects.toThrow("inválido");
  });
});
