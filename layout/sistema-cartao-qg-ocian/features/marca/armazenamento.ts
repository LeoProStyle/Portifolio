import "server-only";
import { randomUUID } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { ErroDeRegra } from "@/features/fidelidade/regras";
import { configR2 } from "@/lib/env";
import { TAMANHO_MAXIMO, tipoDaImagem } from "./imagem";

/** Envia para o Cloudflare R2 e devolve o endereço público. */
export async function enviarImagem(arquivo: File, prefixo: string) {
  const r2 = configR2();
  if (!r2) throw new ErroDeRegra("Preencha as chaves R2_ para enviar imagens.");
  if (arquivo.size === 0 || arquivo.size > TAMANHO_MAXIMO) {
    throw new ErroDeRegra("A imagem precisa ter até 3 MB.");
  }
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const tipo = tipoDaImagem(bytes);
  if (!tipo) throw new ErroDeRegra("Use uma imagem PNG, JPG ou WebP.");

  const cliente = new AwsClient({
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const chave = `marca/${prefixo}-${randomUUID()}.${tipo.ext}`;
  const resposta = await cliente.fetch(
    `https://${r2.conta}.r2.cloudflarestorage.com/${r2.bucket}/${chave}`,
    {
      method: "PUT",
      body: bytes,
      headers: {
        "Content-Type": tipo.mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    },
  );
  if (!resposta.ok) throw new Error(`R2 respondeu ${resposta.status}: ${await resposta.text()}`);
  return `${r2.urlPublica}/${chave}`;
}
