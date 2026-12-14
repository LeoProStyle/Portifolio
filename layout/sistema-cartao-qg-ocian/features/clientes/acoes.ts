"use server";
import { ErroDeRegra } from "@/features/fidelidade/regras";
import { acaoDoGestor } from "@/lib/acao-gestor";
import { buscarClientePorId } from "./repositorio";
import { definirSenha, gerarSenha } from "./senha";

/** Cria uma senha provisória, mostrada uma única vez ao gestor. */
export async function redefinirSenhaAcao(clienteId: string) {
  return acaoDoGestor(async () => {
    const cliente = await buscarClientePorId(String(clienteId));
    if (!cliente) throw new ErroDeRegra("Cliente não encontrado.");
    const senha = gerarSenha();
    await definirSenha(cliente.id, senha);
    return { senha };
  });
}
