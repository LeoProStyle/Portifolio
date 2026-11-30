import { Schema, model, models, type Model, type Types } from "mongoose";

/** Empresa de quem a loja compra (preenche o emitente dos cupons). O cupom guarda a própria cópia dos dados. */
export interface CompanyRecord {
  _id: Types.ObjectId;
  name: string;
  doc: string; // CNPJ sem máscara
}

const CompanySchema = new Schema<CompanyRecord>(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    doc: { type: String, required: true },
  },
  { timestamps: true },
);

CompanySchema.index({ doc: 1 }, { unique: true });

export const Company: Model<CompanyRecord> =
  (models.Company as Model<CompanyRecord>) || model<CompanyRecord>("Company", CompanySchema);
