import "server-only";
import { cache } from "react";
import { MARCA } from "@/config/marca";
import { getDb } from "@/lib/db";
import { variaveisFaltando } from "@/lib/env";

export const IMAGENS = ["logo", "g10", "g8"] as const;
export type ImagemId = (typeof IMAGENS)[number];
export type Imagens = Record<ImagemId, string | null>;

type AparenciaDoc = { _id: "aparencia"; imagens?: Partial<Imagens> };
const config = () => getDb().collection<AparenciaDoc>("configuracoes");

export const getImagens = cache(async (): Promise<Imagens> => {
  const padrao: Imagens = { logo: MARCA.logo, g10: null, g8: null };
  if (variaveisFaltando().length) return padrao;
  try {
    const salvas = (await config().findOne({ _id: "aparencia" }))?.imagens;
    return {
      logo: salvas?.logo ?? padrao.logo,
      g10: salvas?.g10 ?? null,
      g8: salvas?.g8 ?? null,
    };
  } catch (erro) {
    // Sem a logo a página ainda serve; não vale derrubar tudo por causa dela.
    console.error("[marca]", erro);
    return padrao;
  }
});

export const salvarImagem = (id: ImagemId, url: string | null) =>
  config().updateOne(
    { _id: "aparencia" },
    { $set: { [`imagens.${id}`]: url } },
    { upsert: true },
  );
