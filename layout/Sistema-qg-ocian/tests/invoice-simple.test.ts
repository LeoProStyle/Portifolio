import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { BLANK_PARTY } from "@/lib/companies";
import { buildAccessKey, buildInvoiceXml, isValidAccessKey, simpleInvoiceItem, isSimpleInvoice } from "@/lib/fiscal";
import { saveInvoiceData, writeInvoice } from "@/lib/invoices";
import { InvoiceInput } from "@/lib/validation";
import type { InvoiceDTO } from "@/lib/types";

const REF = join(__dirname, "..", "docs", "ref");
const refXml = readFileSync(join(REF, readdirSync(REF).find((f) => f.endsWith(".xml"))!), "utf8");
const tags = (xml: string) => [...xml.matchAll(/<([A-Za-z]+[0-9]*)[^A-Za-z0-9]/g)].map((m) => m[1]);
const prod = (xml: string) => xml.match(/<prod>.*?<.prod>/)![0];

const input = {
  kind: "fiscal",
  model: "55",
  series: 1,
  issueDate: "2026-10-01",
  emitter: { ...BLANK_PARTY, doc: "63927071000154", name: "embalagens", phone: "1122223333" },
  recipient: { ...BLANK_PARTY, doc: "66857779000174", name: "QG Ocian" },
  items: [simpleInvoiceItem(38793)],
  payments: [{ method: "01", amountCents: 38793 }],
};
const toDTO = (over: object = {}, cNF = "11111111") =>
  ({ id: "x", ...saveInvoiceData(InvoiceInput.parse({ ...input, ...over }), cNF) }) as InvoiceDTO;

describe("nota simples: empresa + valor", () => {
  it("aceita fiscal e não fiscal sem número", () => {
    expect(toDTO().number).toBe(0);
    expect(toDTO({ kind: "nao_fiscal" }).number).toBe(0);
  });
  it("XML igual ao da REF: mesmas tags, nNF 000000001 e item único com o valor da nota", () => {
    const xml = buildInvoiceXml({ ...toDTO(), number: 1 });
    expect(tags(xml)).toEqual(tags(refXml));
    expect(xml).toContain("<nNF>000000001</nNF>");
    expect(prod(xml)).toBe(prod(refXml));
    expect(isValidAccessKey(xml.match(/Id="NFe([0-9]{44})"/)![1])).toBe(true);
  });
  it("número automático: nota sem número recebe o próximo da sequência", async () => {
    const next = vi.fn(async () => 8);
    expect(await writeInvoice({ number: 0 }, async (d) => d.number, next)).toBe(8);
    expect(await writeInvoice({ number: 5 }, async (d) => d.number, next)).toBe(5);
    expect(next).toHaveBeenCalledTimes(1);
  });
  it("se o automático já foi usado numa nota da empresa, pula para o seguinte", async () => {
    let n = 0;
    const write = async (d: { number: number }) => {
      if (d.number < 3) throw { code: 11000 };
      return d.number;
    };
    expect(await writeInvoice({ number: 0 }, write, async () => ++n)).toBe(3);
  });
  it("número digitado repetido continua recusado (409) e outros erros não são repetidos", async () => {
    const next = vi.fn(async () => 1);
    await expect(writeInvoice({ number: 5 }, async () => Promise.reject({ code: 11000 }), next)).rejects.toMatchObject({ status: 409 });
    await expect(writeInvoice({ number: 0 }, async () => Promise.reject(new Error("rede")), next)).rejects.toThrow("rede");
    expect(next).toHaveBeenCalledTimes(1);
  });
  it("com a chave e sem número, o número vem da chave", () => {
    const accessKey = buildAccessKey({ ...toDTO(), number: 77 });
    expect(toDTO({ accessKey }).number).toBe(77);
  });
  it("número digitado continua valendo e continua conferido com a chave", () => {
    expect(toDTO({ number: 5 }).number).toBe(5);
    const accessKey = buildAccessKey({ ...toDTO(), number: 77 });
    expect(InvoiceInput.safeParse({ ...input, number: 5, accessKey }).success).toBe(false);
  });
  it("reconhece nota simples; nota detalhada antiga não é tratada como simples", () => {
    expect(isSimpleInvoice(toDTO().items)).toBe(true);
    const it0 = toDTO().items[0];
    expect(isSimpleInvoice([it0, it0])).toBe(false);
    expect(isSimpleInvoice([{ ...it0, description: "Copo" }])).toBe(false);
    expect(isSimpleInvoice([{ ...it0, qty: 2 }])).toBe(false);
    expect(isSimpleInvoice([{ ...it0, ncm: "39241000" }])).toBe(false);
  });
});
