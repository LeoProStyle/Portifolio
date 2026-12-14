"use client";
import { useState } from "react";
import { authClient, mensagemDeErro } from "@/lib/auth-client";

type Props = { modo: "entrar" | "criar"; destino: string };

export function FormularioAcesso({ modo, destino }: Props) {
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const criar = modo === "criar";

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const email = String(dados.get("email")).trim();
    const password = String(dados.get("senha"));
    const nome = String(dados.get("nome") ?? "").trim();
    const sobrenome = String(dados.get("sobrenome") ?? "").trim();
    if (criar && (!nome || !sobrenome)) return setErro("Digite seu primeiro e seu último nome.");
    setErro("");
    setEnviando(true);
    try {
      const { error } = criar
        ? await authClient.signUp.email({ name: `${nome} ${sobrenome}`, email, password })
        : await authClient.signIn.email({ email, password });
      if (!error) return window.location.assign(destino);
      setErro(mensagemDeErro(error));
    } catch {
      setErro(mensagemDeErro({}));
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {criar && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block font-semibold">
            Primeiro nome
            <input className="campo" name="nome" autoComplete="given-name" required maxLength={40} />
          </label>
          <label className="block font-semibold">
            Último nome
            <input className="campo" name="sobrenome" autoComplete="family-name" required maxLength={40} />
          </label>
        </div>
      )}
      <label className="block font-semibold">
        Email
        <input className="campo" name="email" type="email" autoComplete="email" required maxLength={200} />
      </label>
      <label className="block font-semibold">
        Senha
        <input
          className="campo"
          name="senha"
          type="password"
          autoComplete={criar ? "new-password" : "current-password"}
          required
          minLength={criar ? 8 : undefined}
          maxLength={128}
          aria-describedby={criar ? "dica-senha" : undefined}
        />
        {criar && (
          <span id="dica-senha" className="mt-1 block text-sm font-normal text-suave">
            Pelo menos 8 caracteres.
          </span>
        )}
      </label>
      <p role="alert" className="font-semibold text-erro empty:hidden">
        {erro}
      </p>
      <button className="botao w-full" disabled={enviando}>
        {enviando ? "Aguarde…" : criar ? "Criar meu cartão" : "Entrar"}
      </button>
    </form>
  );
}
