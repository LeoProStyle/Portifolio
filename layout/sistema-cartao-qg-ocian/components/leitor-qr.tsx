"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { lerCodigo } from "@/features/clientes/codigo";

export function LeitorQr() {
  const [aberto, setAberto] = useState(false);
  return aberto ? (
    <Camera fechar={() => setAberto(false)} />
  ) : (
    <button type="button" className="botao-claro w-full" onClick={() => setAberto(true)}>
      Ler QR Code do cliente
    </button>
  );
}

function Camera({ fechar }: { fechar: () => void }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [aviso, setAviso] = useState("Aponte para o QR Code do cliente.");

  useEffect(() => {
    let ativo = true;
    let fluxo: MediaStream | undefined;
    let espera: ReturnType<typeof setTimeout>;

    async function iniciar() {
      try {
        const [{ default: jsQR }, camera] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }),
        ]);
        fluxo = camera;
        const tela = video.current;
        if (!ativo || !tela) return camera.getTracks().forEach((t) => t.stop());
        tela.srcObject = camera;
        await tela.play();

        const quadro = document.createElement("canvas");
        const desenho = quadro.getContext("2d", { willReadFrequently: true })!;
        const procurar = () => {
          if (!ativo) return;
          if (tela.videoWidth) {
            const escala = Math.min(1, 640 / tela.videoWidth);
            quadro.width = tela.videoWidth * escala;
            quadro.height = tela.videoHeight * escala;
            desenho.drawImage(tela, 0, 0, quadro.width, quadro.height);
            const { data, width, height } = desenho.getImageData(0, 0, quadro.width, quadro.height);
            const lido = jsQR(data, width, height)?.data;
            const codigo = lido && lerCodigo(lido);
            if (codigo) return router.push(`/gestor/cliente/${codigo}`);
            if (lido) setAviso("Este QR Code não é de um cartão da loja.");
          }
          espera = setTimeout(procurar, 150);
        };
        procurar();
      } catch {
        if (ativo) setAviso("Não foi possível abrir a câmera. Libere o acesso no navegador ou digite o ID.");
      }
    }
    iniciar();
    return () => {
      ativo = false;
      clearTimeout(espera);
      fluxo?.getTracks().forEach((t) => t.stop());
    };
  }, [router]);

  return (
    <div className="painel">
      <video ref={video} muted playsInline className="aspect-square w-full rounded-xl bg-tinta object-cover" />
      <p role="status" className="my-3">
        {aviso}
      </p>
      <button type="button" className="botao-claro w-full" onClick={fechar}>
        Fechar câmera
      </button>
    </div>
  );
}
