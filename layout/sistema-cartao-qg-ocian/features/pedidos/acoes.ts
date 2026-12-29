"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { clientePodePedir, definirPodePedir } from "@/features/clientes/repositorio";
import { ErroDeRegra, PRODUTO_IDS, QUANTIDADE_MAXIMA } from "@/features/fidelidade/regras";
import { acaoDoGestor } from "@/lib/acao-gestor";
import type { Resultado } from "@/lib/resultado";
import { getUsuario } from "@/lib/sessao";
import { ITENS_MAXIMOS, NOME_SABOR_MAXIMO } from "./regras";
import {
  cancelarPedido,
  criarPedido,
  criarSabor,
  entregarPedido,
  mudarDisponibilidade,
  removerSabor,
} from "./repositorio";

function validar<T>(schema: z.ZodType<T>, dados: unknown): T {
  const lido = schema.safeParse(dados);
  if (!lido.success) throw new ErroDeRegra("Dados inválidos. Atualize a página e tente de novo.");
  return lido.data;
}

// ---------- Cliente ----------

const pedido = z.object({
  pedidoId: z.uuid(),
  itens: z
    .array(z.object({ saborId: z.uuid(), quantidade: z.number().int().min(1).max(QUANTIDADE_MAXIMA) }))
    .min(1)
    .max(ITENS_MAXIMOS),
});

export async function fazerPedidoAcao(dados: z.infer<typeof pedido>): Promise<Resultado<{ total: number }>> {
  try {
    const usuario = await getUsuario();
    if (!usuario || usuario.papel === "gestor") return { ok: false, erro: "Entre na sua conta para pedir." };
    // Confere no banco, não na tela: o gestor pode ter tirado a permissão agora há pouco.
    if (!(await clientePodePedir(usuario.id))) {
      return { ok: false, erro: "Os pedidos pelo site não estão liberados para a sua conta." };
    }
    const op = validar(pedido, dados);
    const criado = await criarPedido({ ...op, clienteId: usuario.id });
    refresh();
    return { ok: true, dados: { total: criado.total } };
  } catch (erro) {
    if (erro instanceof ErroDeRegra) return { ok: false, erro: erro.message };
    console.error("[pedido]", erro);
    return { ok: false, erro: "Não foi possível enviar. Verifique a internet e tente de novo." };
  }
}

// ---------- Gestor: cardápio ----------

const novoSabor = z.object({
  nome: z.string().max(NOME_SABOR_MAXIMO * 2),
  produto: z.enum(PRODUTO_IDS),
});

export async function criarSaborAcao(dados: z.infer<typeof novoSabor>) {
  return acaoDoGestor(async () => {
    const op = validar(novoSabor, dados);
    await criarSabor(op.nome, op.produto);
    refresh();
  });
}

export async function mudarDisponibilidadeAcao(saborId: string, disponivel: boolean) {
  return acaoDoGestor(async () => {
    await mudarDisponibilidade(validar(z.uuid(), saborId), validar(z.boolean(), disponivel));
    refresh();
  });
}

export async function removerSaborAcao(saborId: string) {
  return acaoDoGestor(async () => {
    await removerSabor(validar(z.uuid(), saborId));
    refresh();
  });
}

// ---------- Gestor: pedidos e permissão ----------

export async function entregarPedidoAcao(pedidoId: string) {
  return acaoDoGestor(async (gestorId) => {
    const r = await entregarPedido(validar(z.uuid(), pedidoId), gestorId);
    refresh();
    return r;
  });
}

export async function cancelarPedidoAcao(pedidoId: string) {
  return acaoDoGestor(async (gestorId) => {
    await cancelarPedido(validar(z.uuid(), pedidoId), gestorId);
    refresh();
  });
}

export async function definirPodePedirAcao(clienteId: string, podePedir: boolean) {
  return acaoDoGestor(async () => {
    const id = validar(z.string().regex(/^[a-f0-9]{24}$/), clienteId);
    if (!(await definirPodePedir(id, validar(z.boolean(), podePedir)))) {
      throw new ErroDeRegra("Cliente não encontrado.");
    }
    refresh();
  });
}
