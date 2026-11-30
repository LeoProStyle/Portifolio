/** Regras puras das empresas cadastradas (usadas pela tela de cupons e pelos testes). */
import type { CompanyDTO, PartyDTO } from "./types";

export const BLANK_PARTY: PartyDTO = {
  doc: "",
  name: "",
  ie: "",
  crt: "3",
  ieIndicator: "9",
  street: "",
  number: "",
  district: "",
  cityCode: "",
  city: "",
  uf: "SP",
  cep: "",
  phone: "",
};

/**
 * Opções de emitente do cupom: empresas cadastradas (nome e CNPJ do cadastro; IE e endereço
 * da última nota, se houver) e os emitentes de notas anteriores que não estão no cadastro.
 */
export function emitterChoices(companies: CompanyDTO[], used: PartyDTO[]): { companies: PartyDTO[]; others: PartyDTO[] } {
  const usedByDoc = new Map(used.filter((e) => e.doc).map((e) => [e.doc, e]));
  const registered = new Set(companies.map((c) => c.doc));
  return {
    companies: companies.map(({ name, doc }) => ({ ...BLANK_PARTY, ...usedByDoc.get(doc), name, doc })),
    others: used.filter((e) => e.name && !registered.has(e.doc)),
  };
}
