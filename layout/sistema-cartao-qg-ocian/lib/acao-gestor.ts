import "server-only";
import { ErroDeRegra } from "@/features/fidelidade/regras";
import type { Resultado } from "./resultado";
import { getUsuario } from "./sessao";

/** Toda ação do painel passa por aqui: confere o gestor no servidor e trata erros. */
export async function acaoDoGestor<T>(
  executar: (gestorId: string) => Promise<T>,
): Promise<Resultado<T>> {
  try {
    const usuario = await getUsuario();
    if (usuario?.papel !== "gestor") return { ok: false, erro: "Entre como gestor para continuar." };
    return { ok: true, dados: await executar(usuario.id) };
  } catch (erro) {
    if (erro instanceof ErroDeRegra) return { ok: false, erro: erro.message };
    console.error("[gestor]", erro);
    return { ok: false, erro: "Não foi possível salvar. Verifique a internet e tente de novo." };
  }
}
