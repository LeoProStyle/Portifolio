"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Mantém o cartão em dia enquanto o cliente está no balcão com a tela aberta. */
export function AtualizarSozinho({ segundos = 20 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const relogio = setInterval(atualizar, segundos * 1000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [router, segundos]);
  return null;
}
