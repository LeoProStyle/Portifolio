import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioAcesso } from "@/components/formulario-acesso";
import { TelaAcesso } from "@/components/tela-acesso";
import { getUsuario, inicioDe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Criar cartão" };

export default async function CriarConta() {
  const usuario = await getUsuario();
  if (usuario) redirect(inicioDe(usuario.papel));
  return (
    <TelaAcesso
      titulo="Criar meu cartão"
      rodape={
        <div className="space-y-2">
          <p>
            Já tem cartão?{" "}
            <Link href="/entrar" className="font-semibold underline underline-offset-4">
              Entrar
            </Link>
          </p>
          <p className="text-suave">
            Veja{" "}
            <Link href="/privacidade" className="underline underline-offset-4">
              como usamos seus dados
            </Link>
            .
          </p>
        </div>
      }
    >
      <FormularioAcesso modo="criar" destino="/cartao" />
    </TelaAcesso>
  );
}
