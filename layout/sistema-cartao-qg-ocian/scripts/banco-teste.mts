/** Banco temporário para testar sem o Atlas. Os dados somem ao fechar. */
import { MongoMemoryReplSet } from "mongodb-memory-server";

const banco = await MongoMemoryReplSet.create({
  replSet: { count: 1 },
  instanceOpts: [{ port: 27027 }],
});
console.log(`Banco de teste no ar. No .env.local:\nMONGODB_URI=${banco.getUri()}`);
process.on("SIGINT", async () => {
  await banco.stop();
  process.exit(0);
});
