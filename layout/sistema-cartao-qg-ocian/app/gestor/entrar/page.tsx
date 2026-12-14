import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormularioAcesso } from "@/components/formulario-acesso";
import { TelaAcesso } from "@/components/tela-acesso";
import { getUsuario, inicioDe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Acesso do gestor", robots: { index: false } };

export default async function EntrarGestor() {
  const usuario = await getUsuario();
  if (usuario) redirect(inicioDe(usuario.papel));
  return (
    <TelaAcesso titulo="Acesso do gestor">
      <FormularioAcesso modo="entrar" destino="/gestor" />
    </TelaAcesso>
  );
}
