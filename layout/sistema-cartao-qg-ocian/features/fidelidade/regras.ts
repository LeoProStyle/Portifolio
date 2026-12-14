/**
 * Regras do cartão. Sem banco e sem framework, para serem fáceis de testar.
 *
 * O saldo é um número só: quantos geladinhos daquele tipo ainda não foram
 * trocados. Dele saem os selos (o resto) e os vouchers (cada dezena completa):
 * 23 = 2 vouchers e 3 selos. Assim, a sobra nunca se perde e o estorno é
 * apenas a conta inversa.
 */
export const META = 10;
export const QUANTIDADE_MAXIMA = 100;

export const PRODUTOS = {
  g10: { id: "g10", nome: "Geladinho de R$\u00a010", preco: 10 },
  g8: { id: "g8", nome: "Geladinho de R$\u00a08", preco: 8 },
} as const;

export type ProdutoId = keyof typeof PRODUTOS;
export const PRODUTO_IDS = Object.keys(PRODUTOS) as ProdutoId[];
export type Saldos = Record<ProdutoId, number>;
export const SALDOS_ZERADOS: Saldos = { g10: 0, g8: 0 };

export class ErroDeRegra extends Error {}

export const selos = (saldo: number) => saldo % META;
export const vouchers = (saldo: number) => Math.floor(saldo / META);

export function lancarCompra(saldo: number, quantidade: number) {
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QUANTIDADE_MAXIMA) {
    throw new ErroDeRegra(`A quantidade deve ser de 1 a ${QUANTIDADE_MAXIMA}.`);
  }
  return saldo + quantidade;
}

export function usarVoucher(saldo: number) {
  if (vouchers(saldo) < 1) throw new ErroDeRegra("Este cliente não tem voucher deste geladinho.");
  return saldo - META;
}

export function estornar(saldo: number, variacao: number) {
  const novo = saldo - variacao;
  if (novo < 0) {
    throw new ErroDeRegra(
      "Esta compra já virou voucher usado. Estorne primeiro o uso do voucher.",
    );
  }
  return novo;
}
