import { getAuth } from "@/lib/auth";
import { variaveisFaltando } from "@/lib/env";

async function tratar(request: Request) {
  if (variaveisFaltando().length) {
    return Response.json(
      { code: "NAO_CONFIGURADO", message: "Sistema não configurado." },
      { status: 503 },
    );
  }
  return getAuth().handler(request);
}

export { tratar as GET, tratar as POST };
