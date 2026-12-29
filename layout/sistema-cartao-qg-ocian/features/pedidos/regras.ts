/**
 * Regras dos pedidos feitos pelo site. Sem banco, para serem fáceis de testar.
 *
 * O cliente escolhe sabores; cada sabor pertence a um tipo do cartão (R$ 10 ou
 * R$ 8). Na entrega, as quantidades somadas por tipo viram compras no cartão.
 */
import { ErroDeRegra, PRODUTOS, type ProdutoId, QUANTIDADE_MAXIMA } from "@/features/fidelidade/regras";

export const NOME_SABOR_MAXIMO = 40;
export const ITENS_MAXIMOS = 30;

export type StatusPedido = "novo" | "entregue" | "cancelado";

export type Sabor = { id: string; nome: string; produto: ProdutoId; disponivel: boolean };

export type ItemPedido = { saborId: string; nome: string; produto: ProdutoId; quantidade: number };

export function limparNomeSabor(nome: string) {
  const limpo = nome.replace(/\s+/g, " ").trim();
  if (!limpo) throw new ErroDeRegra("Digite o nome do sabor.");
  if (limpo.length > NOME_SABOR_MAXIMO) {
    throw new ErroDeRegra(`O nome pode ter no máximo ${NOME_SABOR_MAXIMO} letras.`);
  }
  return limpo;
}

/**
 * Confere o pedido contra o cardápio atual: sabor que existe, está disponível
 * e quantidade aceita. O nome e o tipo vêm do cardápio, nunca do navegador.
 */
export function montarItens(pedido: { saborId: string; quantidade: number }[], cardapio: Sabor[]) {
  if (!pedido.length) throw new ErroDeRegra("Escolha pelo menos um geladinho.");
  if (pedido.length > ITENS_MAXIMOS) throw new ErroDeRegra("Pedido grande demais.");
  const porId = new Map(cardapio.map((s) => [s.id, s]));
  const vistos = new Set<string>();
  const itens = pedido.map(({ saborId, quantidade }): ItemPedido => {
    const sabor = porId.get(saborId);
    if (!sabor || !sabor.disponivel) {
      throw new ErroDeRegra("Um dos sabores acabou de ficar indisponível. Revise o pedido.");
    }
    if (vistos.has(saborId)) throw new ErroDeRegra("Sabor repetido no pedido.");
    vistos.add(saborId);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QUANTIDADE_MAXIMA) {
      throw new ErroDeRegra(`A quantidade deve ser de 1 a ${QUANTIDADE_MAXIMA}.`);
    }
    return { saborId, nome: sabor.nome, produto: sabor.produto, quantidade };
  });
  // Cada tipo vira uma compra só no cartão, que aceita até QUANTIDADE_MAXIMA.
  for (const [produto, soma] of Object.entries(quantidadesPorTipo(itens))) {
    if (soma > QUANTIDADE_MAXIMA) {
      const nome = PRODUTOS[produto as ProdutoId].nome;
      throw new ErroDeRegra(`No máximo ${QUANTIDADE_MAXIMA} unidades de ${nome} por pedido.`);
    }
  }
  return itens;
}

/** Quantos geladinhos de cada tipo: é o que entra no cartão na entrega. */
export function quantidadesPorTipo(itens: ItemPedido[]) {
  const soma: Partial<Record<ProdutoId, number>> = {};
  for (const item of itens) soma[item.produto] = (soma[item.produto] ?? 0) + item.quantidade;
  return soma;
}

export const totalDoPedido = (itens: ItemPedido[]) =>
  itens.reduce((total, item) => total + item.quantidade * PRODUTOS[item.produto].preco, 0);
