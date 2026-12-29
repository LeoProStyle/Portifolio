# Progresso do sistema QG Ocian

Registro do que já foi feito e do que falta. Atualize a cada tarefa.

## Stack

Next.js 16.5 (App Router, Server Actions, Turbopack), React 19, TypeScript, Tailwind 4, MongoDB 7
(driver oficial), Better Auth 1.7 (email e senha), Zod 4, Vitest + mongodb-memory-server. Deploy
na Vercel.

## Já existia

- Cartão fidelidade: a cada 10 geladinhos do mesmo tipo (R$ 10 ou R$ 8), 1 grátis.
- Cliente: cadastro, login, cartão com selos, vouchers, QR Code e ID de 5 números.
- Gestor: busca por ID, nome, email ou QR; lança compra, usa voucher, estorna; troca imagens; gera
  senha provisória.

## 2026-12-29: pedidos pelo site

O cliente liberado pelo gestor faz pedidos pelo cartão; o gestor recebe o aviso e entrega em mãos.

**Decisões**
- Na entrega ("Marcar como entregue"), as quantidades viram compras no cartão: uma por tipo, sem
  lançar duas vezes mesmo se o botão for tocado de novo.
- Sem endereço, pagamento, acompanhamento pelo cliente ou limite de pedidos: são poucas pessoas e a
  entrega é sempre em mãos.
- Situação do pedido: `novo` → `entregue` ou `cancelado`.
- Ninguém pode pedir por padrão (`podePedir: false`). O gestor libera cliente por cliente.
- O aviso no painel é por atualização a cada 20 s (a Vercel não mantém conexão aberta), com número
  no menu, no título da aba e dois bipes quando chega pedido novo. O navegador só libera o som
  depois do primeiro clique na página.

**Feito**
- `features/pedidos/regras.ts`: validação do pedido contra o cardápio, soma por tipo, total.
- `features/pedidos/repositorio.ts`: coleções `sabores` e `pedidos`, entrega e cancelamento.
- `features/pedidos/acoes.ts`: ações do cliente (`fazerPedidoAcao`) e do gestor (cardápio,
  entrega, cancelamento, permissão). A permissão é conferida no banco em cada pedido.
- Campo `podePedir` no usuário (`lib/auth.ts`, `features/clientes/repositorio.ts`).
- Cliente: botão "Realizar pedido" em `/cartao` e tela `/pedido` (checkbox, quantidade, Finalizar,
  revisão, Confirmar).
- Gestor: `/gestor/pedidos` (para entregar e últimos finalizados), `/gestor/cardapio` (adicionar,
  marcar disponível, remover) e bloco "Pedidos pelo site" na tela do cliente.
- Apagar a conta do cliente apaga também os pedidos dele.
- `npm run configurar` cria os índices novos.
- Testes em `tests/pedidos.test.ts`.

**Verificado**
- `npm run typecheck`, `eslint` e `npm run build`: ok.
- Testes das regras: ok. Os testes de banco não rodaram nesta máquina: o mongodb-memory-server
  fecha com o código 3221225785 (falta o Visual C++ Redistributable). Isso também afeta o
  `tests/repositorio.test.ts`, que já existia.

**Para publicar**
- Rodar `npm run configurar` com o banco de produção para criar os índices de `sabores` e
  `pedidos`.

## Ideias para depois

- Mostrar ao cliente os pedidos em andamento.
- Editar o nome de um sabor sem remover e recriar.
- Lista, no painel, de quem está liberado para pedir.
