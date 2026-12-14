"use client";
import { useRef, useState, useTransition } from "react";
import { estornarAcao, lancarCompraAcao, usarVoucherAcao } from "@/features/fidelidade/acoes";
import { PRODUTOS, type ProdutoId, QUANTIDADE_MAXIMA, vouchers } from "@/features/fidelidade/regras";

type Aviso = { erro: boolean; texto: string };
const SEM_AVISO: Aviso = { erro: false, texto: "" };
const SEM_CONEXAO: Aviso = { erro: true, texto: "Sem conexão. Tente de novo: não vai lançar duas vezes." };

/**
 * Um número por operação. Se a internet cair e o gestor repetir, o número é o
 * mesmo e o servidor não lança de novo. Só muda quando a operação muda.
 */
function usePedido() {
  const atual = useRef<string | null>(null);
  return {
    id: () => (atual.current ??= crypto.randomUUID()),
    renovar: () => {
      atual.current = null;
    },
  };
}

type Props = { clienteId: string; clienteNome: string; produto: ProdutoId; saldo: number };

export function Lancador({ clienteId, clienteNome, produto, saldo }: Props) {
  const [quantidade, setQuantidade] = useState(1);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState(SEM_AVISO);
  const [enviando, iniciar] = useTransition();
  const compra = usePedido();
  const uso = usePedido();
  const nome = PRODUTOS[produto].nome;
  const disponiveis = vouchers(saldo);

  function mudar(valor: number) {
    compra.renovar();
    setQuantidade(Math.min(QUANTIDADE_MAXIMA, Math.max(1, Math.trunc(valor) || 1)));
  }

  function lancar() {
    iniciar(async () => {
      try {
        const r = await lancarCompraAcao({ pedidoId: compra.id(), clienteId, produto, quantidade });
        if (!r.ok) return setAviso({ erro: true, texto: r.erro });
        const ganhou = r.dados.vouchersGerados;
        setAviso({
          erro: false,
          texto: ganhou
            ? `Lançado. O cliente ganhou ${ganhou} grátis!`
            : `Lançado: ${quantidade} ${quantidade === 1 ? "selo" : "selos"}.`,
        });
        mudar(1);
      } catch {
        setAviso(SEM_CONEXAO);
      }
    });
  }

  function usar() {
    iniciar(async () => {
      try {
        const r = await usarVoucherAcao({ pedidoId: uso.id(), clienteId, produto });
        if (!r.ok) return setAviso({ erro: true, texto: r.erro });
        uso.renovar();
        setConfirmando(false);
        setAviso({ erro: false, texto: "Voucher usado. Pode entregar o geladinho." });
      } catch {
        setAviso(SEM_CONEXAO);
      }
    });
  }

  return (
    <div className="painel mt-3 space-y-4">
      <div className="flex gap-2">
        <div className="flex items-center rounded-xl border-2 border-linha">
          <button type="button" className="size-12 text-2xl font-bold" aria-label="Diminuir" disabled={enviando} onClick={() => mudar(quantidade - 1)}>
            −
          </button>
          <input
            className="h-12 w-12 text-center text-xl font-bold tabular-nums"
            inputMode="numeric"
            aria-label={`Quantidade de ${nome}`}
            value={quantidade}
            disabled={enviando}
            onFocus={(e) => e.target.select()}
            onChange={(e) => mudar(Number(e.target.value.replace(/\D/g, "")))}
          />
          <button type="button" className="size-12 text-2xl font-bold" aria-label="Aumentar" disabled={enviando} onClick={() => mudar(quantidade + 1)}>
            +
          </button>
        </div>
        <button type="button" className="botao flex-1" disabled={enviando} onClick={lancar}>
          Lançar compra
        </button>
      </div>
      {disponiveis > 0 &&
        (confirmando ? (
          <div className="rounded-xl border-2 border-tinta p-4">
            <p className="font-semibold">Entregar 1 {nome} grátis agora?</p>
            <p className="mt-1">Confira se quem está no balcão é {clienteNome}: peça para ver o cartão no celular.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" className="botao flex-1" disabled={enviando} onClick={usar}>
                Sim, usar voucher
              </button>
              <button type="button" className="botao-claro" disabled={enviando} onClick={() => setConfirmando(false)}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="botao-claro w-full" disabled={enviando} onClick={() => setConfirmando(true)}>
            Usar voucher ({disponiveis} {disponiveis === 1 ? "disponível" : "disponíveis"})
          </button>
        ))}
      <p role="status" className={`font-semibold empty:hidden ${aviso.erro ? "text-erro" : ""}`}>
        {aviso.texto}
      </p>
    </div>
  );
}

export function BotaoEstornar({ movimentoId, descricao }: { movimentoId: string; descricao: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();
  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        aria-label={`${confirmando ? "Confirmar estorno" : "Estornar"}: ${descricao}`}
        className={`min-h-11 font-semibold underline underline-offset-4 ${confirmando ? "text-erro" : ""}`}
        disabled={enviando}
        onBlur={() => setConfirmando(false)}
        onClick={() => {
          if (!confirmando) return setConfirmando(true);
          iniciar(async () => {
            const r = await estornarAcao(movimentoId).catch(() => null);
            setErro(r ? (r.ok ? "" : r.erro) : "Sem conexão. Tente de novo.");
            setConfirmando(false);
          });
        }}
      >
        {confirmando ? "Confirmar estorno" : "Estornar"}
      </button>
      <p role="alert" className="max-w-48 text-sm font-semibold text-erro empty:hidden">
        {erro}
      </p>
    </div>
  );
}
