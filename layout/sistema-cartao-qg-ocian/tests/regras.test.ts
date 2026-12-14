import { describe, expect, it } from "vitest";
import { gerarCodigo, lerCodigo } from "@/features/clientes/codigo";
import { estornar, lancarCompra, selos, usarVoucher, vouchers } from "@/features/fidelidade/regras";
import { tipoDaImagem } from "@/features/marca/imagem";

describe("regras do cartão", () => {
  it("a décima compra gera 1 voucher e reinicia os selos", () => {
    const saldo = lancarCompra(9, 1);
    expect([vouchers(saldo), selos(saldo)]).toEqual([1, 0]);
  });
  it("a sobra continua: 8 + 5 = 1 voucher e 3 selos", () => {
    const saldo = lancarCompra(8, 5);
    expect([vouchers(saldo), selos(saldo)]).toEqual([1, 3]);
  });
  it("usar o voucher não mexe nos selos", () => {
    const saldo = usarVoucher(23);
    expect([vouchers(saldo), selos(saldo)]).toEqual([1, 3]);
  });
  it("recusa voucher inexistente e quantidades inválidas", () => {
    expect(() => usarVoucher(9)).toThrow();
    for (const q of [0, -1, 1.5, 101, NaN]) expect(() => lancarCompra(0, q)).toThrow();
  });
  it("estorna a compra, mas não se o voucher dela já foi usado", () => {
    expect(estornar(13, 5)).toBe(8);
    expect(() => estornar(3, 5)).toThrow();
  });
});

describe("ID do cliente", () => {
  it("lê o ID puro ou o endereço do QR", () => {
    const codigo = gerarCodigo();
    expect(lerCodigo(` ${codigo} `)).toBe(codigo);
    expect(lerCodigo(`https://loja.com/gestor/cliente/${codigo}?x=1`)).toBe(codigo);
    expect(codigo).toMatch(/^[1-9]\d{4}$/);
    for (const errado of ["1234", "123456", "01234", "12a45"]) expect(lerCodigo(errado)).toBeNull();
    expect(lerCodigo("https://loja.com/outra-coisa")).toBeNull();
  });
});

it("reconhece imagem pelos bytes", () => {
  expect(tipoDaImagem(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))?.ext).toBe("png");
  expect(tipoDaImagem(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
});
