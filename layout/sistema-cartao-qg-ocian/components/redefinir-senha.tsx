"use client";
import { useState, useTransition } from "react";
import { redefinirSenhaAcao } from "@/features/clientes/acoes";

export function RedefinirSenha({ clienteId }: { clienteId: string }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();
  return (
    <details className="painel">
      <summary className="font-semibold">Cliente esqueceu a senha</summary>
      <div className="mt-4 space-y-4">
        {senha ? (
          <>
            <p>Anote agora, ela não aparece de novo. O cliente pode trocá-la em Minha conta.</p>
            <p className="font-titulo text-3xl font-extrabold tracking-wider">{senha}</p>
          </>
        ) : (
          <>
            <p>
              Confirme que é mesmo o dono do cartão. A senha atual deixa de valer e todos os aparelhos
              dele são desconectados.
            </p>
            <button
              type="button"
              className="botao-claro"
              disabled={enviando}
              onClick={() =>
                iniciar(async () => {
                  const r = await redefinirSenhaAcao(clienteId).catch(() => null);
                  if (r?.ok) setSenha(r.dados.senha);
                  else setErro(r?.erro ?? "Sem conexão. Tente de novo.");
                })
              }
            >
              Gerar senha provisória
            </button>
          </>
        )}
        <p role="alert" className="font-semibold text-erro empty:hidden">
          {erro}
        </p>
      </div>
    </details>
  );
}
