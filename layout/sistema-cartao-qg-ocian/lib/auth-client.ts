"use client";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

const MENSAGENS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email ou senha incorretos.",
  INVALID_PASSWORD: "Senha incorreta.",
  INVALID_EMAIL: "Confira o email digitado.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este email. Tente entrar.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este email. Tente entrar.",
  PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "A senha pode ter no máximo 128 caracteres.",
  SESSION_EXPIRED: "Por segurança, saia, entre de novo e repita.",
  SESSION_NOT_FRESH: "Por segurança, saia, entre de novo e repita.",
  NAO_CONFIGURADO: "O sistema ainda não foi configurado.",
};

export function mensagemDeErro(erro: { code?: string; status?: number }) {
  if (erro.status === 429) return "Muitas tentativas. Espere um minuto e tente de novo.";
  return MENSAGENS[erro.code ?? ""] ?? "Não deu certo. Verifique a internet e tente de novo.";
}
