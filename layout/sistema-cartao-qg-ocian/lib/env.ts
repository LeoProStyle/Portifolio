import "server-only";

const ler = (nome: string) => process.env[nome]?.trim() || undefined;

/** Variáveis sem as quais nenhum login ou cartão funciona. */
export function variaveisFaltando() {
  return ["MONGODB_URI", "BETTER_AUTH_SECRET"].filter((nome) => !ler(nome));
}

export function exigir(nome: string) {
  const valor = ler(nome);
  if (!valor) throw new Error(`Variável de ambiente ausente: ${nome}. Veja o .env.example.`);
  return valor;
}

export const nomeDoBanco = () => ler("MONGODB_DB") ?? "cartao-qg-ocian";

export function urlDoSite() {
  const propria = ler("BETTER_AUTH_URL");
  if (propria) return propria.replace(/\/+$/, "");
  const vercel = ler("VERCEL_PROJECT_PRODUCTION_URL");
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

export function configR2() {
  const conta = ler("R2_ACCOUNT_ID");
  const accessKeyId = ler("R2_ACCESS_KEY_ID");
  const secretAccessKey = ler("R2_SECRET_ACCESS_KEY");
  const bucket = ler("R2_BUCKET_NAME");
  const urlPublica = ler("R2_PUBLIC_URL")?.replace(/\/+$/, "");
  if (!conta || !accessKeyId || !secretAccessKey || !bucket || !urlPublica) return null;
  return { conta, accessKeyId, secretAccessKey, bucket, urlPublica };
}
