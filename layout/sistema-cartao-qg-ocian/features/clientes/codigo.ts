// O ID é falado no balcão: 5 números, sorteados. Não é sequencial para que um
// dígito errado quase nunca caia no cartão de outra pessoa.
const MENOR = 10000;
const MAIOR = 99999;

export function gerarCodigo() {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return String(MENOR + (n % (MAIOR - MENOR + 1)));
}

/** Aceita o ID puro ou o endereço completo que vem no QR Code. */
export function lerCodigo(texto: string) {
  const ultimo = texto.trim().split(/[?#]/)[0].split("/").filter(Boolean).at(-1) ?? "";
  return /^[1-9]\d{4}$/.test(ultimo) ? ultimo : null;
}
