"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { PRODUTO_IDS, PRODUTOS, QUANTIDADE_MAXIMA } from "@/features/fidelidade/regras";
import { fazerPedidoAcao } from "@/features/pedidos/acoes";
import type { Sabor } from "@/features/pedidos/regras";

const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Etapa = "escolher" | "revisar" | "enviado";

export function FormularioPedido({ sabores }: { sabores: Sabor[] }) {
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});
  const [etapa, setEtapa] = useState<Etapa>("escolher");
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();
  // Mesmo número enquanto o pedido não muda: confirmar de novo após cair a internet não duplica.
  const pedidoId = useRef<string | null>(null);

  const escolhidos = sabores.filter((s) => quantidades[s.id]);
  const total = escolhidos.reduce((soma, s) => soma + quantidades[s.id] * PRODUTOS[s.produto].preco, 0);
  const unidades = escolhidos.reduce((soma, s) => soma + quantidades[s.id], 0);

  function mudar(saborId: string, valor: number | null) {
    pedidoId.current = null;
    setErro("");
    setQuantidades((atual) => {
      const novo = { ...atual };
      if (valor === null) delete novo[saborId];
      else novo[saborId] = Math.min(QUANTIDADE_MAXIMA, Math.max(1, Math.trunc(valor) || 1));
      return novo;
    });
  }

  function confirmar() {
    iniciar(async () => {
      try {
        pedidoId.current ??= crypto.randomUUID();
        const r = await fazerPedidoAcao({
          pedidoId: pedidoId.current,
          itens: escolhidos.map((s) => ({ saborId: s.id, quantidade: quantidades[s.id] })),
        });
        if (!r.ok) return setErro(r.erro);
        pedidoId.current = null;
        setQuantidades({});
        setEtapa("enviado");
      } catch {
        setErro("Sem conexão. Tente de novo: o pedido não vai duplicar.");
      }
    });
  }

  if (etapa === "enviado") {
    return (
      <section className="painel space-y-4" role="status">
        <h2 className="text-3xl">Pedido enviado!</h2>
        <p>Já avisamos a loja. Quando o pedido for entregue, os selos entram no seu cartão.</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/cartao" className="botao">
            Voltar ao cartão
          </Link>
          <button type="button" className="botao-claro" onClick={() => setEtapa("escolher")}>
            Fazer outro pedido
          </button>
        </div>
      </section>
    );
  }

  if (etapa === "revisar") {
    return (
      <section className="painel space-y-4">
        <h2 className="text-3xl">Confira seu pedido</h2>
        <ul>
          {escolhidos.map((s) => (
            <li key={s.id} className="flex justify-between gap-4 border-b border-linha py-3 last:border-0">
              <span className="min-w-0">
                <span className="block font-semibold break-words">
                  {quantidades[s.id]} × {s.nome}
                </span>
                <span className="block text-sm text-suave">{PRODUTOS[s.produto].nome}</span>
              </span>
              <span className="shrink-0 tabular-nums">{reais(quantidades[s.id] * PRODUTOS[s.produto].preco)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between text-xl font-bold">
          <span>Total</span>
          <span className="tabular-nums">{reais(total)}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="botao flex-1" disabled={enviando} onClick={confirmar}>
            {enviando ? "Enviando…" : "Confirmar pedido"}
          </button>
          <button type="button" className="botao-claro" disabled={enviando} onClick={() => setEtapa("escolher")}>
            Alterar
          </button>
        </div>
        <p role="alert" className="font-semibold text-erro empty:hidden">
          {erro}
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {PRODUTO_IDS.map((produto) => {
        const lista = sabores.filter((s) => s.produto === produto);
        if (!lista.length) return null;
        return (
          <fieldset key={produto} className="painel">
            <legend className="font-titulo text-2xl font-extrabold">{PRODUTOS[produto].nome}</legend>
            <ul className="mt-2">
              {lista.map((s) => {
                const quantidade = quantidades[s.id];
                const marcado = quantidade !== undefined;
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-linha py-2 last:border-0">
                    <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 font-semibold">
                      <input
                        type="checkbox"
                        className="size-6 shrink-0 accent-tinta"
                        checked={marcado}
                        onChange={(e) => mudar(s.id, e.target.checked ? 1 : null)}
                      />
                      <span className="break-words">{s.nome}</span>
                    </label>
                    {marcado && (
                      <div className="flex items-center rounded-xl border-2 border-linha">
                        <button
                          type="button"
                          className="size-11 text-2xl font-bold"
                          aria-label={`Menos ${s.nome}`}
                          onClick={() => mudar(s.id, quantidade > 1 ? quantidade - 1 : null)}
                        >
                          −
                        </button>
                        <input
                          className="h-11 w-12 text-center text-lg font-bold tabular-nums"
                          inputMode="numeric"
                          aria-label={`Quantidade de ${s.nome}`}
                          value={quantidade}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => mudar(s.id, Number(e.target.value.replace(/\D/g, "")))}
                        />
                        <button
                          type="button"
                          className="size-11 text-2xl font-bold"
                          aria-label={`Mais ${s.nome}`}
                          onClick={() => mudar(s.id, quantidade + 1)}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
      <div className="sticky bottom-4 rounded-2xl bg-tinta p-4 text-white shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <p className="tabular-nums">
            {unidades
              ? `${unidades} ${unidades === 1 ? "geladinho" : "geladinhos"}: ${reais(total)}`
              : "Nada escolhido ainda"}
          </p>
          <button
            type="button"
            className="inline-flex min-h-12 items-center rounded-xl bg-papel px-5 font-semibold text-tinta disabled:opacity-50"
            disabled={!unidades}
            onClick={() => setEtapa("revisar")}
          >
            Finalizar
          </button>
        </div>
      </div>
    </div>
  );
}
