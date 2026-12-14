import Link from "next/link";
import { AvisoConfiguracao } from "./aviso-configuracao";
import { Marca } from "./marca";

export function TelaAcesso({
  titulo,
  children,
  rodape,
}: {
  titulo: string;
  children: React.ReactNode;
  rodape?: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Link href="/" className="self-start">
        <Marca />
      </Link>
      <AvisoConfiguracao />
      <div className="painel">
        <h1 className="mb-5 text-3xl">{titulo}</h1>
        {children}
      </div>
      {rodape}
    </main>
  );
}
