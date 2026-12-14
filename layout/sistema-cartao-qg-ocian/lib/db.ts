import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { MongoClient } from "mongodb";
import { exigir, nomeDoBanco } from "./env";

// Guardado em globalThis para o recarregamento do `next dev` não abrir conexões sem fim.
const guardado = globalThis as typeof globalThis & { _mongo?: MongoClient };

export function getMongo() {
  if (!guardado._mongo) {
    guardado._mongo = new MongoClient(exigir("MONGODB_URI"), {
      maxPoolSize: 10,
      maxIdleTimeMS: 5000,
      serverSelectionTimeoutMS: 8000,
    });
    attachDatabasePool(guardado._mongo);
  }
  return guardado._mongo;
}

export const getDb = () => getMongo().db(nomeDoBanco());
