"use server";
import { refresh } from "next/cache";
import { ErroDeRegra } from "@/features/fidelidade/regras";
import { acaoDoGestor } from "@/lib/acao-gestor";
import { enviarImagem } from "./armazenamento";
import { IMAGENS, type ImagemId, salvarImagem } from "./repositorio";

function validarId(id: unknown): ImagemId {
  if (!IMAGENS.includes(id as ImagemId)) throw new ErroDeRegra("Imagem desconhecida.");
  return id as ImagemId;
}

export async function enviarImagemAcao(formulario: FormData) {
  return acaoDoGestor(async () => {
    const id = validarId(formulario.get("id"));
    const arquivo = formulario.get("arquivo");
    if (!(arquivo instanceof File)) throw new ErroDeRegra("Escolha uma imagem.");
    await salvarImagem(id, await enviarImagem(arquivo, id));
    refresh();
  });
}

export async function removerImagemAcao(id: string) {
  return acaoDoGestor(async () => {
    await salvarImagem(validarId(id), null);
    refresh();
  });
}
