"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { toast } from "@/components/Toaster";
import { api, post } from "@/lib/client";
import { cleanDoc, formatDoc, isValidCNPJ } from "@/lib/fiscal";
import type { CompanyDTO } from "@/lib/types";
import { ConfirmFooter, Field, FormError, PageTitle, inputClass } from "./ui";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function CompaniesAdmin() {
  const [companies, setCompanies] = useState<CompanyDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CompanyDTO | null>(null);
  const [removing, setRemoving] = useState<CompanyDTO | null>(null);
  const [form, setForm] = useState({ name: "", doc: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setCompanies((await api<{ companies: CompanyDTO[] }>("/api/finance/companies")).companies);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // estáveis: o Modal refaz o foco quando onClose muda
  const closeForm = useCallback(() => setFormOpen(false), []);
  const closeRemove = useCallback(() => setRemoving(null), []);

  const openForm = (company: CompanyDTO | null) => {
    setEditing(company);
    setForm({ name: company?.name ?? "", doc: company?.doc ?? "" });
    setFormError(null);
    setFormOpen(true);
  };

  const docInvalid = form.doc.length === 14 && !isValidCNPJ(form.doc);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidCNPJ(form.doc)) return setFormError("CNPJ inválido.");
    setBusy(true);
    setFormError(null);
    try {
      if (editing) await api(`/api/finance/companies/${editing.id}`, { method: "PUT", body: JSON.stringify(form) });
      else await post("/api/finance/companies", form);
      toast(editing ? "Empresa atualizada." : "Empresa cadastrada.");
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await api(`/api/finance/companies/${removing.id}`, { method: "DELETE" });
      toast("Empresa apagada.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erro ao apagar.", "error");
    }
    setBusy(false);
    setRemoving(null);
    load();
  };

  const term = normalize(search.trim());
  const docTerm = cleanDoc(search);
  const visible = (companies ?? []).filter((c) => !term || normalize(c.name).includes(term) || (docTerm !== "" && c.doc.includes(docTerm)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle subtitle="Financeiro" title="Empresas" />
        <button
          type="button"
          onClick={() => openForm(null)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 font-bold text-brand-ink"
        >
          <Plus size={18} aria-hidden /> Nova empresa
        </button>
      </div>

      {companies && companies.length > 0 && (
        <input
          type="search"
          className={inputClass}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou CNPJ"
          aria-label="Buscar empresa por nome ou CNPJ"
        />
      )}

      {error && <p className="rounded-xl bg-danger-soft p-3 font-semibold text-danger">{error}</p>}
      {!companies && !error && <div className="h-48 animate-pulse rounded-3xl bg-surface-2" />}
      {companies && visible.length === 0 && (
        <div className="rounded-3xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-lg font-bold">{companies.length ? "Nenhuma empresa encontrada" : "Nenhuma empresa cadastrada"}</p>
          {!companies.length && <p className="text-muted">Cadastre as empresas de quem você compra para selecioná-las ao lançar um cupom.</p>}
        </div>
      )}

      {visible.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {visible.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{c.name}</p>
                <p className="text-sm text-muted tabular-nums">{formatDoc(c.doc)}</p>
              </div>
              <button
                type="button"
                onClick={() => openForm(c)}
                aria-label={`Editar ${c.name}`}
                className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
              >
                <Pencil size={18} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setRemoving(c)}
                aria-label={`Apagar ${c.name}`}
                className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 size={18} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={formOpen}
        title={editing ? "Editar empresa" : "Nova empresa"}
        onClose={closeForm}
        footer={<ConfirmFooter onCancel={closeForm} confirmLabel={editing ? "Salvar alterações" : "Cadastrar empresa"} busy={busy} formId="company-form" />}
      >
        <form id="company-form" onSubmit={submit} className="space-y-4">
          <Field label="Nome da empresa">
            <input className={inputClass} required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="CNPJ">
            <input
              className={`${inputClass} tabular-nums ${docInvalid ? "border-danger" : ""}`}
              required
              value={form.doc.length === 14 ? formatDoc(form.doc) : form.doc}
              onChange={(e) => setForm({ ...form, doc: cleanDoc(e.target.value).slice(0, 14) })}
              placeholder="00.000.000/0000-00"
              aria-invalid={docInvalid}
              aria-describedby={docInvalid ? "company-doc-err" : undefined}
            />
            {docInvalid && (
              <span id="company-doc-err" className="mt-1 block text-xs font-semibold text-danger">
                Dígito verificador não confere
              </span>
            )}
          </Field>
          <FormError message={formError} />
        </form>
      </Modal>

      <Modal
        open={!!removing}
        title="Apagar empresa?"
        onClose={closeRemove}
        footer={<ConfirmFooter onCancel={closeRemove} onConfirm={confirmRemove} confirmLabel="Apagar" busy={busy} danger />}
      >
        <p>
          <strong>{removing?.name}</strong> sairá do cadastro. Os cupons já lançados continuam iguais.
        </p>
      </Modal>
    </div>
  );
}
