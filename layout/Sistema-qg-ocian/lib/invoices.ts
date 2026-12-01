/** Regras de gravação dos cupons (servidor). */
import type { z } from "zod";
import { ApiError } from "./api";
import { itemTotalCents, parseAccessKey } from "./fiscal";
import type { InvoiceInput } from "./validation";
import { nextSeq } from "@/models/Counter";

type InvoiceData = z.output<typeof InvoiceInput>;

/**
 * Calcula os valores (nunca confia no total vindo da tela) e define o cNF:
 * o da chave de acesso, se informada; senão mantém o atual ou usa `fallbackCNF`.
 */
export function saveInvoiceData(data: InvoiceData, fallbackCNF: string) {
  const items = data.items.map((it) => ({ ...it, qty: Math.round(it.qty * 10_000) / 10_000, totalCents: itemTotalCents(it) }));
  const totalCents = items.reduce((acc, it) => acc + it.totalCents, 0);
  const key = data.accessKey ? parseAccessKey(data.accessKey) : null;
  return { ...data, number: data.number || key?.number || 0, items, totalCents, cNF: key?.cNF || fallbackCNF };
}

/**
 * Grava o cupom. Sem número (0), usa o próximo da sequência do sistema; se ele já existir numa nota
 * da mesma empresa (digitada à mão), pula para o seguinte.
 */
export async function writeInvoice<D extends { number: number }, T>(
  data: D,
  write: (data: D) => Promise<T>,
  nextNumber: () => Promise<number> = () => nextSeq("invoice"),
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const number = data.number || (await nextNumber());
    try {
      return await write({ ...data, number });
    } catch (err) {
      const duplicate = typeof err === "object" && err && "code" in err && err.code === 11000;
      if (!duplicate || data.number || attempt >= 50) throw duplicateInvoiceError(err);
    }
  }
}

/** Converte o erro de índice único do Mongo numa mensagem clara. */
export function duplicateInvoiceError(err: unknown): unknown {
  if (typeof err === "object" && err && "code" in err && (err as { code: unknown }).code === 11000) {
    return new ApiError(409, "Esse cupom fiscal já foi cadastrado (mesmo emitente, modelo, série e número).");
  }
  return err;
}
