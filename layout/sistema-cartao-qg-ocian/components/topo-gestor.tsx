import Link from "next/link";
import { contarPedidosAbertos } from "@/features/pedidos/repositorio";
import { AvisoPedidos } from "./aviso-pedidos";
import { BotaoSair } from "./botao-sair";
import { Marca } from "./marca";

export async function TopoGestor() {
  const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
  const abertos = await contarPedidosAbertos();
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <Link href="/gestor">
        <Marca />
      </Link>
      <nav className="flex flex-wrap items-center gap-x-5">
        <Link href="/gestor" className={link}>
          Clientes
        </Link>
        <AvisoPedidos abertos={abertos} />
        <Link href="/gestor/cardapio" className={link}>
          Cardápio
        </Link>
        <Link href="/gestor/aparencia" className={link}>
          Imagens
        </Link>
        <BotaoSair destino="/gestor/entrar" />
      </nav>
    </header>
  );
}
