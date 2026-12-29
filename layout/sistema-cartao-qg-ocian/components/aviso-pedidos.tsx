"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Dois bipes curtos, gerados na hora: não precisa de arquivo de som. */
function tocarAviso() {
  try {
    const audio = new AudioContext();
    [0, 0.25].forEach((inicio) => {
      const nota = audio.createOscillator();
      const volume = audio.createGain();
      nota.frequency.value = 880;
      volume.gain.setValueAtTime(0.25, audio.currentTime + inicio);
      volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + inicio + 0.2);
      nota.connect(volume).connect(audio.destination);
      nota.start(audio.currentTime + inicio);
      nota.stop(audio.currentTime + inicio + 0.2);
    });
    setTimeout(() => audio.close(), 1000);
  } catch {
    // O navegador bloqueia som antes do primeiro toque na página; o número no menu já avisa.
  }
}

/**
 * Link "Pedidos" do menu do gestor, com o número de pedidos em aberto.
 * Atualiza o painel sozinho e apita quando chega pedido novo.
 */
export function AvisoPedidos({ abertos, segundos = 20 }: { abertos: number; segundos?: number }) {
  const router = useRouter();
  const anterior = useRef<number | null>(null);
  const caminho = usePathname();

  useEffect(() => {
    if (anterior.current !== null && abertos > anterior.current) tocarAviso();
    anterior.current = abertos;
  }, [abertos]);

  // O Next troca o título a cada página; recoloca o número na frente.
  useEffect(() => {
    const titulo = document.title.replace(/^\(\d+\) /, "");
    document.title = abertos ? `(${abertos}) ${titulo}` : titulo;
  }, [abertos, caminho]);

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

  return (
    <Link
      href="/gestor/pedidos"
      className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"
      aria-label={abertos ? `Pedidos: ${abertos} em aberto` : "Pedidos"}
    >
      Pedidos
      {abertos > 0 && (
        <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-erro px-2 py-0.5 text-sm font-bold text-white no-underline tabular-nums">
          {abertos}
        </span>
      )}
    </Link>
  );
}
