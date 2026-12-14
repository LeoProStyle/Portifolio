import Image from "next/image";
import { MARCA } from "@/config/marca";
import { getImagens } from "@/features/marca/repositorio";

/** Logo da loja; enquanto ela não chega, o nome escrito. */
export async function Marca() {
  const { logo } = await getImagens();
  if (!logo) return <span className="font-titulo text-2xl font-extrabold">{MARCA.nome}</span>;
  return (
    <Image
      src={logo}
      alt={MARCA.nome}
      width={200}
      height={56}
      unoptimized
      priority
      className="h-12 w-auto object-contain"
    />
  );
}
