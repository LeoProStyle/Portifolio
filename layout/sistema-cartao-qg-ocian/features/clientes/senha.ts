import "server-only";
import { randomInt } from "node:crypto";
import { getAuth } from "@/lib/auth";

/** Define a senha de uma conta e derruba os acessos abertos. */
export async function definirSenha(usuarioId: string, senha: string) {
  const { internalAdapter, password } = await getAuth().$context;
  const hash = await password.hash(senha);
  const contas = await internalAdapter.findAccounts(usuarioId);
  if (contas.some((c) => c.providerId === "credential")) {
    await internalAdapter.updatePassword(usuarioId, hash);
  } else {
    await internalAdapter.createAccount({
      userId: usuarioId,
      providerId: "credential",
      accountId: usuarioId,
      password: hash,
    });
  }
  await internalAdapter.deleteUserSessions(usuarioId);
}

// Sem 0/O e 1/I/L, para o cliente copiar sem confundir.
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Senha provisória no formato XXXXXX-XXXXXX. */
export function gerarSenha() {
  const letras = Array.from({ length: 12 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
  return `${letras.slice(0, 6)}-${letras.slice(6)}`;
}
