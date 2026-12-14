"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function BotaoSair({ destino = "/" }: { destino?: string }) {
  const [saindo, setSaindo] = useState(false);
  return (
    <button
      type="button"
      disabled={saindo}
      className="min-h-11 font-semibold underline underline-offset-4"
      onClick={async () => {
        setSaindo(true);
        await authClient.signOut().catch(() => null);
        // Recarrega de verdade para não sobrar nada da conta anterior na tela.
        window.location.assign(destino);
      }}
    >
      Sair
    </button>
  );
}
