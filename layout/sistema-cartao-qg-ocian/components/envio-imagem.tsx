"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { enviarImagemAcao, removerImagemAcao } from "@/features/marca/acoes";
import { TAMANHO_MAXIMO } from "@/features/marca/imagem";

export function EnvioImagem({
  id,
  titulo,
  dica,
  atual,
  ativo,
}: {
  id: string;
  titulo: string;
  dica: string;
  atual: string | null;
  ativo: boolean;
}) {
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  function executar(acao: () => ReturnType<typeof enviarImagemAcao>) {
    setErro("");
    iniciar(async () => {
      const r = await acao().catch(() => null);
      if (!r?.ok) setErro(r?.erro ?? "Sem conexão. Tente de novo.");
    });
  }

  return (
    <section className="painel space-y-4">
      <div>
        <h2 className="text-2xl">{titulo}</h2>
        <p className="text-suave">{dica}</p>
      </div>
      <div className="grid h-32 place-items-center rounded-xl bg-fundo p-3">
        {atual ? (
          <Image src={atual} alt={titulo} width={240} height={104} unoptimized className="max-h-26 w-auto object-contain" />
        ) : (
          <p className="text-suave">Sem imagem</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <label
          className={`botao has-focus-visible:outline-3 has-focus-visible:outline-offset-2 ${ativo && !enviando ? "cursor-pointer" : "opacity-50"}`}
        >
          {enviando ? "Salvando…" : "Escolher imagem"}
          <input
            type="file"
            className="sr-only"
            accept="image/png,image/jpeg,image/webp"
            disabled={!ativo || enviando}
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              e.target.value = "";
              if (!arquivo) return;
              if (arquivo.size > TAMANHO_MAXIMO) return setErro("A imagem precisa ter até 3 MB.");
              const dados = new FormData();
              dados.set("id", id);
              dados.set("arquivo", arquivo);
              executar(() => enviarImagemAcao(dados));
            }}
          />
        </label>
        {atual && (
          <button type="button" className="botao-claro" disabled={enviando} onClick={() => executar(() => removerImagemAcao(id))}>
            Remover
          </button>
        )}
      </div>
      <p role="alert" className="font-semibold text-erro empty:hidden">
        {erro}
      </p>
    </section>
  );
}
