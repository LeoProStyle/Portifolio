import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { MARCA } from "@/config/marca";
import { sortearCodigoLivre } from "@/features/clientes/repositorio";
import { apagarDadosDoCliente } from "@/features/fidelidade/repositorio";
import { apagarPedidosDoCliente } from "@/features/pedidos/repositorio";
import { getDb, getMongo } from "./db";
import { exigir, urlDoSite } from "./env";

function criarAuth() {
  return betterAuth({
    appName: MARCA.nome,
    baseURL: urlDoSite(),
    secret: exigir("BETTER_AUTH_SECRET"),
    database: mongodbAdapter(getDb(), { client: getMongo() }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
    user: {
      additionalFields: {
        // input: false impede que alguém se cadastre já como gestor.
        papel: { type: "string", required: false, defaultValue: "cliente", input: false },
        codigo: { type: "string", required: false, input: false },
        // Só o gestor libera; o cliente não consegue se dar essa permissão.
        podePedir: { type: "boolean", required: false, defaultValue: false, input: false },
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          if ((user as { papel?: string }).papel === "gestor") {
            throw new APIError("FORBIDDEN", { message: "A conta do gestor não pode ser apagada aqui." });
          }
        },
        afterDelete: async (user) => {
          await apagarDadosDoCliente(user.id);
          await apagarPedidosDoCliente(user.id);
        },
      },
    },
    databaseHooks: {
      user: {
        create: { before: async (user) => ({ data: { ...user, codigo: await sortearCodigoLivre() } }) },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    // No banco porque, na Vercel, cada instância teria a própria memória.
    rateLimit: {
      enabled: process.env.NODE_ENV === "production",
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 60, max: 8 },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] } },
    plugins: [nextCookies()],
  });
}

let instancia: ReturnType<typeof criarAuth> | undefined;

/** Criado no primeiro uso para o build funcionar sem as chaves. */
export const getAuth = () => (instancia ??= criarAuth());
