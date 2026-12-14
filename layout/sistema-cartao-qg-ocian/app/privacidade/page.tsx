import type { Metadata } from "next";
import Link from "next/link";
import { MARCA } from "@/config/marca";

export const metadata: Metadata = { title: "Privacidade" };

export default function Privacidade() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-10 text-lg">
      <h1 className="text-4xl">Privacidade</h1>
      <p>
        O {MARCA.nome} usa seus dados apenas para o cartão fidelidade funcionar. Eles não são vendidos
        nem usados em propaganda de terceiros.
      </p>
      <h2 className="text-2xl">O que guardamos</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Seu nome, email e ID do cartão. A senha é guardada de forma embaralhada e ninguém consegue lê-la.</li>
        <li>As compras de geladinho lançadas, seus selos e vouchers.</li>
        <li>Endereço de internet (IP) e aparelho usado nos acessos, por segurança.</li>
      </ul>
      <h2 className="text-2xl">Quem vê</h2>
      <p>
        O gestor da loja vê seu nome, email, selos e histórico. Os dados ficam em serviços contratados
        de hospedagem e banco de dados.
      </p>
      <h2 className="text-2xl">Como apagar</h2>
      <p>Em Minha conta, você apaga o cartão e todo o histórico na hora. Se preferir, peça na loja.</p>
      <Link href="/" className="inline-block font-semibold underline underline-offset-4">
        Voltar
      </Link>
    </main>
  );
}
