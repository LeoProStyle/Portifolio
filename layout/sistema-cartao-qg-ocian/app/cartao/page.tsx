import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { AtualizarSozinho } from "@/components/atualizar-sozinho";
import { BotaoSair } from "@/components/botao-sair";
import { CartaoFidelidade, Voucher } from "@/components/cartao-fidelidade";
import { LinhaHistorico } from "@/components/historico";
import { Marca } from "@/components/marca";
import { MeuId } from "@/components/meu-id";
import { clientePodePedir } from "@/features/clientes/repositorio";
import { PRODUTO_IDS } from "@/features/fidelidade/regras";
import { buscarSaldos, listarMovimentos } from "@/features/fidelidade/repositorio";
import { getImagens } from "@/features/marca/repositorio";
import { urlDoSite } from "@/lib/env";
import { exigirCliente } from "@/lib/sessao";

export const metadata: Metadata = { title: "Meu cartão" };

export default async function MeuCartao() {
  const usuario = await exigirCliente();
  const codigo = usuario.codigo ?? "";
  const [saldos, movimentos, imagens, qr, podePedir] = await Promise.all([
    buscarSaldos(usuario.id),
    listarMovimentos({ clienteId: usuario.id }, 10), 
    getImagens(),
    // Endereço do painel: a câmera comum do celular do gestor também abre.
    QRCode.toString(`${urlDoSite()}/gestor/cliente/${codigo}`, { type: "svg", margin: 1 }),
    clientePodePedir(usuario.id),
  ]);

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <AtualizarSozinho />
      <header className="flex items-center justify-between gap-4">
        <Marca />
        <nav className="flex items-center gap-5">
          <Link href="/conta" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Minha conta
          </Link>
          <BotaoSair />
        </nav>
      </header>
      <h1 className="pt-2 text-4xl break-words">Oi, {usuario.name.split(" ")[0]}</h1>
      {podePedir && (
        <Link href="/pedido" className="botao w-full text-lg">
          Realizar pedido
        </Link>
      )}
      <MeuId svg={qr} codigo={codigo} />
      {PRODUTO_IDS.map((id) => (
        <Voucher key={id} produto={id} saldo={saldos[id]} />
      ))}
      {PRODUTO_IDS.map((id) => (
        <CartaoFidelidade key={id} produto={id} saldo={saldos[id]} imagem={imagens[id]} />
      ))}
      <section className="painel">
        <h2 className="text-2xl">Últimos lançamentos</h2>
        {movimentos.length ? (
          <ul className="mt-2">
            {movimentos.map((m) => (
              <LinhaHistorico key={m.id} movimento={m} />
            ))}
          </ul>
        ) : (
          <p className="mt-2">Nenhum ainda. Na próxima compra, informe seu ID para ganhar selos.</p>
        )}
      </section>
    </main>
  );
}
