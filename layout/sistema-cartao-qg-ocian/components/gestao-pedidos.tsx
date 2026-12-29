"use client";
import { useState, useTransition } from "react";
import { PRODUTO_IDS, PRODUTOS, type ProdutoId } from "@/features/fidelidade/regras";
import {
  cancelarPedidoAcao,
  criarSaborAcao,
  definirPodePedirAcao,
  entregarPedidoAcao,
  mudarDisponibilidadeAcao,
  removerSaborAcao,
} from "@/features/pedidos/acoes";
import { NOME_SABOR_MAXIMO, type Sabor } from "@/features/pedidos/regras";
import type { Resultado } from "@/lib/resultado";

const SEM_CONEXAO = "Sem conexão. Tente de novo.";

/** Roda a ação e devolve a mensagem de erro, ou "" se deu certo. */
async function executar<T>(acao: () => Promise<Resultado<T>>) {
  const r = await acao().catch(() => null);
  return { r, erro: r ? (r.ok ? "" : r.erro) : SEM_CONEXAO };
}

// ---------- Cardápio ----------

export function NovoSabor() {
  const [nome, setNome] = useState("");
  const [produto, setProduto] = useState<ProdutoId>(PRODUTO_IDS[0]);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  return (
    <form
      className="painel space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const { erro } = await executar(() => criarSaborAcao({ nome, produto }));
          setErro(erro);
          if (!erro) setNome("");
        });
      }}
    >
      <h2 className="text-2xl">Adicionar sabor</h2>
      <label className="block font-semibold">
        Nome do sabor
        <input
          className="campo"
          value={nome}
          maxLength={NOME_SABOR_MAXIMO}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: Morango com leite condensado"
          required
        />
      </label>
      <fieldset>
        <legend className="font-semibold">Tipo</legend>
        <div className="mt-1 flex flex-wrap gap-4">
          {PRODUTO_IDS.map((id) => (
            <label key={id} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="produto"
                className="size-5 accent-tinta"
                checked={produto === id}
                onChange={() => setProduto(id)}
              />
              {PRODUTOS[id].nome}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="botao w-full" disabled={enviando}>
        Adicionar
      </button>
      <p role="alert" className="font-semibold text-erro empty:hidden">
        {erro}
      </p>
    </form>
  );
}

export function LinhaSabor({ sabor }: { sabor: Sabor }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  return (
    <li className="border-b border-linha py-2 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
          <input
            type="checkbox"
            className="size-6 shrink-0 accent-tinta"
            checked={sabor.disponivel}
            disabled={enviando}
            onChange={(e) => {
              const disponivel = e.target.checked;
              iniciar(async () => setErro((await executar(() => mudarDisponibilidadeAcao(sabor.id, disponivel))).erro));
            }}
          />
          <span className="min-w-0">
            <span className={`block font-semibold break-words ${sabor.disponivel ? "" : "text-suave line-through"}`}>
              {sabor.nome}
            </span>
            <span className="block text-sm text-suave">{sabor.disponivel ? "Disponível" : "Indisponível"}</span>
          </span>
        </label>
        <button
          type="button"
          className={`min-h-11 font-semibold underline underline-offset-4 ${confirmando ? "text-erro" : ""}`}
          disabled={enviando}
          onBlur={() => setConfirmando(false)}
          onClick={() => {
            if (!confirmando) return setConfirmando(true);
            iniciar(async () => {
              setErro((await executar(() => removerSaborAcao(sabor.id))).erro);
              setConfirmando(false);
            });
          }}
        >
          {confirmando ? "Confirmar remoção" : "Remover"}
        </button>
      </div>
      <p role="alert" className="text-sm font-semibold text-erro empty:hidden">
        {erro}
      </p>
    </li>
  );
}

// ---------- Pedidos ----------

export function AcoesPedido({ pedidoId, clienteNome }: { pedidoId: string; clienteNome: string }) {
  const [confirmando, setConfirmando] = useState<"entregar" | "cancelar" | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  function concluir() {
    iniciar(async () => {
      const { erro } = await executar<unknown>(() =>
        confirmando === "entregar" ? entregarPedidoAcao(pedidoId) : cancelarPedidoAcao(pedidoId),
      );
      setErro(erro);
      if (!erro) setConfirmando(null);
    });
  }

  if (confirmando) {
    return (
      <div className="mt-3 rounded-xl border-2 border-tinta p-4">
        <p className="font-semibold">
          {confirmando === "entregar"
            ? `Entregou o pedido para ${clienteNome}? Os selos entram no cartão.`
            : `Cancelar o pedido de ${clienteNome}?`}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="botao flex-1" disabled={enviando} onClick={concluir}>
            {confirmando === "entregar" ? "Sim, entregue" : "Sim, cancelar"}
          </button>
          <button type="button" className="botao-claro" disabled={enviando} onClick={() => setConfirmando(null)}>
            Voltar
          </button>
        </div>
        <p role="alert" className="mt-2 font-semibold text-erro empty:hidden">
          {erro}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className="botao flex-1" onClick={() => setConfirmando("entregar")}>
        Marcar como entregue
      </button>
      <button type="button" className="botao-claro" onClick={() => setConfirmando("cancelar")}>
        Cancelar
      </button>
    </div>
  );
}

// ---------- Permissão ----------

export function PermissaoPedido({ clienteId, podePedir }: { clienteId: string; podePedir: boolean }) {
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();
  return (
    <section className="painel">
      <h2 className="text-2xl">Pedidos pelo site</h2>
      <p className="mt-1">
        {podePedir
          ? "Liberado: o botão “Realizar pedido” aparece no cartão deste cliente."
          : "Bloqueado: este cliente não vê o botão “Realizar pedido”."}
      </p>
      <button
        type="button"
        className={`${podePedir ? "botao-claro" : "botao"} mt-3`}
        disabled={enviando}
        onClick={() =>
          iniciar(async () => setErro((await executar(() => definirPodePedirAcao(clienteId, !podePedir))).erro))
        }
      >
        {podePedir ? "Bloquear pedidos" : "Liberar pedidos"}
      </button>
      <p role="alert" className="mt-2 font-semibold text-erro empty:hidden">
        {erro}
      </p>
    </section>
  );
}
