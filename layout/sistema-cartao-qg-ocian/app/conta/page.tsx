import type { Metadata } from "next";
import Link from "next/link";
import { ApagarConta, TrocarSenha } from "@/components/conta";
import { exigirCliente } from "@/lib/sessao";

export const metadata: Metadata = { title: "Minha conta" };

export default async function MinhaConta() {
  const usuario = await exigirCliente();

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <Link href="/cartao" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
        Voltar ao cartão
      </Link>
      <h1 className="text-4xl">Minha conta</h1>
      <section className="painel">
        <p className="font-semibold break-words">{usuario.name}</p>
        <p className="break-words text-suave">{usuario.email}</p>
        <p className="text-suave">ID {usuario.codigo}</p>
      </section>
      <section className="painel">
        <h2 className="mb-4 text-2xl">Trocar senha</h2>
        <TrocarSenha />
      </section>
      <section className="painel">
        <ApagarConta />
      </section>
    </main>
  );
}
