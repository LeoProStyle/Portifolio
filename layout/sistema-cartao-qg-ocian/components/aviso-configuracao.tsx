import { variaveisFaltando } from "@/lib/env";

/** Aparece só enquanto o banco e o login não têm chaves. */
export function AvisoConfiguracao() {
  const faltando = variaveisFaltando();
  if (!faltando.length) return null;
  return (
    <div role="status" className="rounded-2xl border-2 border-tinta bg-papel p-5">
      <p className="font-bold">Falta configurar o sistema</p>
      <p className="mt-1">
        Preencha {faltando.join(" e ")} no arquivo .env.local (ou nas variáveis da Vercel) e reinicie.
      </p>
    </div>
  );
}
