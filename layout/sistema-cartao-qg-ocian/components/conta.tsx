"use client";
import { useState } from "react";
import { authClient, mensagemDeErro } from "@/lib/auth-client";

export function TrocarSenha() {
  const [aviso, setAviso] = useState({ erro: false, texto: "" });
  const [enviando, setEnviando] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (evento) => {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        const dados = new FormData(formulario);
        setEnviando(true);
        const { error } = await authClient
          .changePassword({
            currentPassword: String(dados.get("atual")),
            newPassword: String(dados.get("nova")),
            revokeOtherSessions: true,
          })
          .catch(() => ({ error: {} }));
        setEnviando(false);
        setAviso(error ? { erro: true, texto: mensagemDeErro(error) } : { erro: false, texto: "Senha trocada." });
        if (!error) formulario.reset();
      }}
    >
      <label className="block font-semibold">
        Senha atual
        <input className="campo" name="atual" type="password" autoComplete="current-password" required maxLength={128} />
      </label>
      <label className="block font-semibold">
        Senha nova
        <input className="campo" name="nova" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
      </label>
      <p role="status" className={`font-semibold empty:hidden ${aviso.erro ? "text-erro" : ""}`}>
        {aviso.texto}
      </p>
      <button className="botao" disabled={enviando}>
        Trocar senha
      </button>
    </form>
  );
}

export function ApagarConta() {
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <details>
      <summary className="font-semibold text-erro">Apagar meu cartão</summary>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (evento) => {
          evento.preventDefault();
          const senha = String(new FormData(evento.currentTarget).get("senha") ?? "");
          setEnviando(true);
          const { error } = await authClient
            .deleteUser({ password: senha })
            .catch(() => ({ error: {} }));
          // Recarrega de verdade para não sobrar nada da conta apagada na tela.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          if (!error) return window.location.assign("/");
          setErro(mensagemDeErro(error));
          setEnviando(false);
        }}
      >
        <p>Seus selos, vouchers e histórico serão apagados. Não dá para desfazer.</p>
        <label className="block font-semibold">
          Sua senha
          <input className="campo" name="senha" type="password" autoComplete="current-password" required maxLength={128} />
        </label>
        <p role="alert" className="font-semibold text-erro empty:hidden">
          {erro}
        </p>
        <button className="botao bg-erro" disabled={enviando}>
          Apagar para sempre
        </button>
      </form>
    </details>
  );
}
