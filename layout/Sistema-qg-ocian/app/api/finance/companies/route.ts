import { handler, json, requireAdmin } from "@/lib/api";
import { createCompany, listCompanies } from "@/lib/company-data";
import { CompanyInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handler(async () => {
  await requireAdmin();
  return json({ companies: await listCompanies() });
});

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const data = CompanyInput.parse(await req.json());
  return json({ company: await createCompany(data) }, 201);
});
