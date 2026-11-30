/** Empresas cadastradas (servidor). As rotas em app/api/finance/companies só validam e chamam daqui. */
import { Types } from "mongoose";
import type { z } from "zod";
import { ApiError } from "./api";
import { connectDB } from "./db";
import { toCompanyDTO } from "./serializers";
import type { CompanyDTO } from "./types";
import type { CompanyInput } from "./validation";
import { Company, type CompanyRecord } from "@/models/Company";

type Data = z.output<typeof CompanyInput>;

function companyId(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) throw new ApiError(400, "Empresa inválida.");
  return new Types.ObjectId(id);
}

/** Converte o erro do índice único de CNPJ numa mensagem clara. */
async function uniqueDoc<T>(fn: () => Promise<T>): Promise<T> {
  await connectDB();
  // garante o índice único mesmo sem o db:init (uma vez por processo)
  await Company.init();
  try {
    return await fn();
  } catch (err) {
    if (typeof err === "object" && err && (err as { code?: number }).code === 11000) {
      throw new ApiError(409, "Já existe uma empresa com esse CNPJ.");
    }
    throw err;
  }
}

export async function listCompanies(): Promise<CompanyDTO[]> {
  await connectDB();
  return (await Company.find().collation({ locale: "pt" }).sort({ name: 1 }).lean<CompanyRecord[]>()).map(toCompanyDTO);
}

export async function createCompany(data: Data): Promise<CompanyDTO> {
  return uniqueDoc(async () => toCompanyDTO((await Company.create(data)).toObject()));
}

export async function updateCompany(id: string, data: Data): Promise<CompanyDTO> {
  const _id = companyId(id);
  const doc = await uniqueDoc(async () =>
    Company.findByIdAndUpdate(_id, { $set: data }, { returnDocument: "after", runValidators: true }).lean<CompanyRecord>(),
  );
  if (!doc) throw new ApiError(404, "Empresa não encontrada.");
  return toCompanyDTO(doc);
}

export async function deleteCompany(id: string): Promise<void> {
  const _id = companyId(id);
  await connectDB();
  const res = await Company.deleteOne({ _id });
  if (res.deletedCount === 0) throw new ApiError(404, "Empresa não encontrada.");
}
