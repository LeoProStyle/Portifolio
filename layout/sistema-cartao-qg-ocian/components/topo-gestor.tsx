import Link from "next/link";
import { BotaoSair } from "./botao-sair";
import { Marca } from "./marca";

export function TopoGestor() {
  const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <Link href="/gestor">
        <Marca />
      </Link>
      <nav className="flex items-center gap-5">
        <Link href="/gestor" className={link}>
          Clientes
        </Link>
        <Link href="/gestor/aparencia" className={link}>
          Imagens
        </Link>
        <BotaoSair destino="/gestor/entrar" />
      </nav>
    </header>
  );
}
