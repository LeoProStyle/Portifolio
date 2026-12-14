"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { buscarClientePorId } from "@/features/clientes/repositorio";
import { acaoDoGestor } from "@/lib/acao-gestor";
import { ErroDeRegra, PRODUTO_IDS, QUANTIDADE_MAXIMA } from "./regras";
import { estornarMovimento, registrarCompra, registrarUsoDeVoucher } from "./repositorio";

const operacao = z.object({
  pedidoId: z.uuid(),
  clienteId: z.string().regex(/^[a-f0-9]{24}$/),
  produto: z.enum(PRODUTO_IDS),
});
const compra = operacao.extend({
  quantidade: z.number().int().min(1).max(QUANTIDADE_MAXIMA),
});

function validar<T>(schema: z.ZodType<T>, dados: unknown): T {
  const lido = schema.safeParse(dados);
  if (!lido.success) throw new ErroDeRegra("Dados inválidos. Atualize a página e tente de novo.");
  return lido.data;
}

async function exigirClienteExistente(id: string) {
  if (!(await buscarClientePorId(id))) throw new ErroDeRegra("Cliente não encontrado.");
}

export async function lancarCompraAcao(dados: z.infer<typeof compra>) {
  return acaoDoGestor(async (gestorId) => {
    const op = validar(compra, dados);
    await exigirClienteExistente(op.clienteId);
    const { vouchersGerados } = await registrarCompra({ ...op, gestorId });
    refresh();
    return { vouchersGerados };
  });
}

export async function usarVoucherAcao(dados: z.infer<typeof operacao>) {
  return acaoDoGestor(async (gestorId) => {
    const op = validar(operacao, dados);
    await exigirClienteExistente(op.clienteId);
    await registrarUsoDeVoucher({ ...op, gestorId });
    refresh();
  });
}

export async function estornarAcao(movimentoId: string) {
  return acaoDoGestor(async (gestorId) => {
    await estornarMovimento(validar(z.uuid(), movimentoId), gestorId);
    refresh();
  });
}
