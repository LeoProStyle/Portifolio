import { handler, json, requireAdmin } from "@/lib/api";
import { deleteCompany, updateCompany } from "@/lib/company-data";
import { CompanyInput } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handler(async (req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const data = CompanyInput.parse(await req.json());
  return json({ company: await updateCompany(id, data) });
});

/** Apaga só o cadastro; os cupons já lançados guardam a própria cópia dos dados. */
export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  await deleteCompany((await ctx.params).id);
  return json({ deleted: true });
});
