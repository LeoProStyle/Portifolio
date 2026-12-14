import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { variaveisFaltando } from "./env";

export const getUsuario = cache(async () => {
  if (variaveisFaltando().length) return null;
  const sessao = await getAuth().api.getSession({ headers: await headers() });
  return sessao?.user ?? null;
});

export const inicioDe = (papel?: string | null) => (papel === "gestor" ? "/gestor" : "/cartao");

export async function exigirCliente() {
  const usuario = await getUsuario();
  if (!usuario) redirect("/entrar");
  if (usuario.papel === "gestor") redirect("/gestor");
  return usuario;
}

export async function exigirGestor() {
  const usuario = await getUsuario();
  if (!usuario) redirect("/gestor/entrar");
  if (usuario.papel !== "gestor") redirect("/cartao");
  return usuario;
}
