import Link from "next/link";
import { redirect } from "next/navigation";
import { AvisoConfiguracao } from "@/components/aviso-configuracao";
import { CartaoFidelidade } from "@/components/cartao-fidelidade";
import { Marca } from "@/components/marca";
import { getImagens } from "@/features/marca/repositorio";
import { getUsuario, inicioDe } from "@/lib/sessao";

export default async function Inicio() {
  const usuario = await getUsuario();
  if (usuario) redirect(inicioDe(usuario.papel));
  const imagens = await getImagens();

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <Marca />
        <Link href="/entrar" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Entrar
        </Link>
      </header>
      <div className="grid flex-1 items-center gap-10 py-10 md:grid-cols-2">
        <div>
          <h1 className="text-5xl sm:text-6xl">Junte 10 geladinhos e ganhe 1 grátis</h1>
          <p className="mt-5 max-w-prose text-lg">
            Cada geladinho comprado vale um selo. Os de R$ 10 e os de R$ 8 contam em cartões separados,
            e o grátis é do mesmo tipo que você completou.
          </p>
          <Link href="/criar-conta" className="botao mt-7 w-full sm:w-auto">
            Criar meu cartão
          </Link>
          <div className="mt-6">
            <AvisoConfiguracao />
          </div>
        </div>
        <div>
          <p className="mb-2 text-suave">Exemplo de cartão</p>
          <div className="space-y-4">
            <CartaoFidelidade produto="g10" saldo={7} imagem={imagens.g10} />
            <CartaoFidelidade produto="g8" saldo={4} imagem={imagens.g8} />
          </div>
        </div>
      </div>
      <footer className="flex gap-6 text-sm text-suave">
        <Link href="/privacidade" className="underline underline-offset-4">
          Privacidade
        </Link>
        <Link href="/gestor/entrar" className="underline underline-offset-4">
          Acesso do gestor
        </Link>
      </footer>
    </main>
  );
}
