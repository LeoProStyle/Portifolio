import "server-only";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { gerarCodigo, lerCodigo } from "./codigo";

/** Coleção criada pelo Better Auth; aqui só lemos. */
type UsuarioDoc = {
  _id: ObjectId;
  name: string;
  email: string;
  papel: string;
  codigo: string;
  createdAt: Date;
  /** Liberado pelo gestor: mostra o botão "Realizar pedido" no cartão. */
  podePedir?: boolean;
};

export type Cliente = {
  id: string;
  nome: string;
  email: string;
  codigo: string;
  desde: Date;
  podePedir: boolean;
};

const usuarios = () => getDb().collection<UsuarioDoc>("user");

const paraCliente = (u: UsuarioDoc): Cliente => ({
  id: u._id.toHexString(),
  nome: u.name,
  email: u.email,
  codigo: u.codigo,
  desde: u.createdAt,
  podePedir: u.podePedir === true,
});

export async function criarIndicesClientes() {
  const db = getDb();
  await usuarios().createIndex({ email: 1 }, { unique: true });
  await usuarios().createIndex({ codigo: 1 }, { unique: true });
  await usuarios().createIndex({ papel: 1, createdAt: -1 });
  await db.collection("session").createIndex({ token: 1 }, { unique: true });
  await db.collection("session").createIndex({ userId: 1 });
  await db.collection("account").createIndex({ userId: 1 });
  await db.collection("rateLimit").createIndex({ key: 1 }, { unique: true });
}

/** Sorteia um ID que ninguém usa. O índice único barra o empate de dois cadastros simultâneos. */
export async function sortearCodigoLivre(sortear = gerarCodigo) {
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    const codigo = sortear();
    if (!(await usuarios().findOne({ codigo }, { projection: { _id: 1 } }))) return codigo;
  }
  throw new Error("Não foi possível sortear um ID livre.");
}

export async function buscarClientePorCodigo(codigo: string) {
  const doc = await usuarios().findOne({ codigo, papel: "cliente" });
  return doc && paraCliente(doc);
}

export async function buscarClientePorId(id: string) {
  if (!ObjectId.isValid(id)) return null;
  const doc = await usuarios().findOne({ _id: new ObjectId(id), papel: "cliente" });
  return doc && paraCliente(doc);
}

export async function buscarVarios(ids: string[]) {
  const docs = await usuarios()
    .find({ _id: { $in: [...new Set(ids)].map((id) => new ObjectId(id)) } })
    .toArray();
  return new Map(docs.map((d) => [d._id.toHexString(), paraCliente(d)]));
}

export async function procurarClientes(termo: string, limite = 30) {
  const texto = termo.trim().slice(0, 80);
  const parte = { $regex: texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const codigo = lerCodigo(texto);
  const docs = await usuarios()
    .find({
      papel: "cliente",
      ...(texto && {
        $or: [{ name: parte }, { email: parte }, ...(codigo ? [{ codigo }] : [])],
      }),
    })
    .sort({ createdAt: -1 })
    .limit(limite)
    .toArray();
  return docs.map(paraCliente);
}

export const contarClientes = () => usuarios().countDocuments({ papel: "cliente" });

export async function definirPodePedir(clienteId: string, podePedir: boolean) {
  if (!ObjectId.isValid(clienteId)) return false;
  const { matchedCount } = await usuarios().updateOne(
    { _id: new ObjectId(clienteId), papel: "cliente" },
    { $set: { podePedir } },
  );
  return matchedCount > 0;
}

/** Consulta direto no banco: a permissão vale na hora em que o gestor muda. */
export async function clientePodePedir(clienteId: string) {
  if (!ObjectId.isValid(clienteId)) return false;
  const doc = await usuarios().findOne(
    { _id: new ObjectId(clienteId), papel: "cliente" },
    { projection: { podePedir: 1 } },
  );
  return doc?.podePedir === true;
}
