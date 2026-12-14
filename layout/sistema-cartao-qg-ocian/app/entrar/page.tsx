import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioAcesso } from "@/components/formulario-acesso";
import { TelaAcesso } from "@/components/tela-acesso";
import { getUsuario, inicioDe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar() {
  const usuario = await getUsuario();
  if (usuario) redirect(inicioDe(usuario.papel));

  return (
    <TelaAcesso
      titulo="Entrar no meu cartão"
      rodape={
        <div className="space-y-2">
          <p>
            Ainda não tem cartão?{" "}
            <Link href="/criar-conta" className="font-semibold underline underline-offset-4">
              Criar agora
            </Link>
          </p>
          <p className="text-suave">Esqueceu a senha? Peça uma nova no balcão da loja.</p>
        </div>
      }
    >
      <FormularioAcesso modo="entrar" destino="/cartao" />
    </TelaAcesso>
  );
}
