/**
 * Prepara o banco e cria (ou recupera) a conta do gestor.
 * Uso: npm run configurar
 * Sem perguntas: GESTOR_EMAIL, GESTOR_NOME e GESTOR_SENHA no ambiente.
 */
import { createInterface } from "node:readline/promises";
import { ObjectId } from "mongodb";
import { criarIndicesClientes } from "@/features/clientes/repositorio";
import { definirSenha } from "@/features/clientes/senha";
import { criarIndicesFidelidade } from "@/features/fidelidade/repositorio";
import { criarIndicesPedidos } from "@/features/pedidos/repositorio";
import { getAuth } from "@/lib/auth";
import { getDb, getMongo } from "@/lib/db";
import { variaveisFaltando } from "@/lib/env";

async function principal() {
  const faltando = variaveisFaltando();
  if (faltando.length) throw new Error(`Preencha no .env.local: ${faltando.join(", ")}`);

  await criarIndicesClientes();
  await criarIndicesFidelidade();
  await criarIndicesPedidos();
  console.log("Banco pronto.");

  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const pedir = async (variavel: string, pergunta: string) =>
    (process.env[variavel] ?? (await terminal.question(pergunta))).trim();
  const email = (await pedir("GESTOR_EMAIL", "Email do gestor: ")).toLowerCase();
  const nome = await pedir("GESTOR_NOME", "Nome do gestor: ");
  const senha = await pedir("GESTOR_SENHA", "Senha (10 ou mais caracteres, aparece na tela): ");
  terminal.close();

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Email inválido.");
  if (senha.length < 10) throw new Error("Use uma senha com 10 ou mais caracteres.");

  const auth = getAuth();
  const { internalAdapter } = await auth.$context;
  let id = (await internalAdapter.findUserByEmail(email))?.user.id;
  if (!id) {
    const criado = await auth.api.signUpEmail({
      body: { email, name: nome || "Gestor", password: senha },
    });
    id = criado.user.id;
  }
  // Troca a senha e derruba sessões mesmo se a conta já existia: quem a criou pode não ser o gestor.
  await definirSenha(id, senha);
  await getDb()
    .collection("user")
    .updateOne({ _id: new ObjectId(id) }, { $set: { papel: "gestor" } });
  console.log(`Gestor pronto: ${email}. Entre em /gestor/entrar`);
}

principal()
  .catch((erro) => {
    console.error("Não foi possível configurar:", erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (process.env.MONGODB_URI) await getMongo().close();
  });
