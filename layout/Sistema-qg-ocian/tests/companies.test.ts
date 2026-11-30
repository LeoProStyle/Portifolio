import { describe, expect, it } from "vitest";
import { isAdminPath } from "@/lib/auth";
import { BLANK_PARTY, emitterChoices } from "@/lib/companies";
import { CompanyInput } from "@/lib/validation";
import type { CompanyDTO, PartyDTO } from "@/lib/types";

const CNPJ = "11222333000181";
const company: CompanyDTO = { id: "1", name: "Atacado Sol", doc: CNPJ };
const used: PartyDTO = { ...BLANK_PARTY, doc: CNPJ, name: "ATACADO SOL LTDA", ie: "123", street: "Rua A", uf: "RJ" };

describe("empresas: validação", () => {
  it("limpa a máscara do CNPJ e os espaços do nome", () => {
    expect(CompanyInput.parse({ name: "  Atacado Sol ", doc: "11.222.333/0001-81" })).toEqual({ name: "Atacado Sol", doc: CNPJ });
  });
  it("recusa nome vazio, nome longo, CNPJ vazio, com DV errado e CPF", () => {
    expect(CompanyInput.safeParse({ name: " ", doc: CNPJ }).success).toBe(false);
    expect(CompanyInput.safeParse({ name: "a".repeat(61), doc: CNPJ }).success).toBe(false);
    for (const doc of ["", "11222333000182", "52998224725"]) expect(CompanyInput.safeParse({ name: "X", doc }).success).toBe(false);
  });
  it("é área só do dono", () => {
    expect(isAdminPath("/admin/empresas")).toBe(true);
    expect(isAdminPath("/api/finance/companies")).toBe(true);
  });
});

describe("empresas: opções de emitente no cupom", () => {
  it("empresa nova traz só nome e CNPJ, sem dados de outra", () => {
    expect(emitterChoices([company], []).companies).toEqual([{ ...BLANK_PARTY, name: "Atacado Sol", doc: CNPJ }]);
  });
  it("aproveita IE e endereço de nota anterior, com o nome do cadastro, sem repetir na lista", () => {
    const r = emitterChoices([company], [used]);
    expect(r.companies).toEqual([{ ...used, name: "Atacado Sol" }]);
    expect(r.others).toEqual([]);
  });
  it("mantém emitentes de notas anteriores que não estão no cadastro", () => {
    const other = { ...used, doc: "", name: "Feira" };
    expect(emitterChoices([company], [other]).others).toEqual([other]);
  });
});
