import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormularioPedido } from "@/components/formulario-pedido";
import { Marca } from "@/components/marca";
import { clientePodePedir } from "@/features/clientes/repositorio";
import { listarSabores } from "@/features/pedidos/repositorio";
import { exigirCliente } from "@/lib/sessao";

export const metadata: Metadata = { title: "Fazer pedido" };

export default async function PaginaPedido() {
  const usuario = await exigirCliente();
  if (!(await clientePodePedir(usuario.id))) redirect("/cartao");
  const sabores = await listarSabores({ soDisponiveis: true });

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <Marca />
        <Link href="/cartao" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Voltar ao cartão
        </Link>
      </header>
      <h1 className="pt-2 text-4xl">Fazer pedido</h1>
      {sabores.length ? (
        <>
          <p>Marque os sabores, escolha as quantidades e toque em Finalizar.</p>
          <FormularioPedido sabores={sabores} />
        </>
      ) : (
        <p className="painel">Nenhum sabor disponível agora. Volte mais tarde.</p>
      )}
    </main>
  );
}
