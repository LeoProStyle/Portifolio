import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-4xl">Não encontramos esta página</h1>
      <p>O endereço pode estar errado ou o cartão pode ter sido apagado.</p>
      <Link href="/" className="botao">
        Ir para o início
      </Link>
    </main>
  );
}
