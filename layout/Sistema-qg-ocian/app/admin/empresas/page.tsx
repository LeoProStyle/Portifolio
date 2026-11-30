import type { Metadata } from "next";
import { CompaniesAdmin } from "@/components/admin/finance/CompaniesAdmin";

export const metadata: Metadata = { title: "Empresas — QG Ocian" };

export default function CompaniesPage() {
  return <CompaniesAdmin />;
}
