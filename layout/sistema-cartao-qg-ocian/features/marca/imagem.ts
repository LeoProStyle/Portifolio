export const TAMANHO_MAXIMO = 3 * 1024 * 1024;

/** Olha os bytes, não a extensão. SVG fica de fora porque pode conter script. */
export function tipoDaImagem(b: Uint8Array) {
  const comeca = (...bytes: number[]) => bytes.every((x, i) => b[i] === x);
  if (comeca(0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", ext: "png" };
  if (comeca(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg" };
  if (comeca(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...b.slice(8, 12)) === "WEBP") {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}
