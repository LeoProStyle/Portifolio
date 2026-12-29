# Cartão fidelidade QG Ocian

A cada 10 geladinhos do mesmo tipo (R$ 10 ou R$ 8), o cliente ganha 1 grátis.

Next.js 16, TypeScript, Tailwind, MongoDB e Better Auth.

## Rodar no computador

1. Copie `.env.example` para `.env.local`.
2. Preencha `MONGODB_URI` (passo a passo abaixo) e `BETTER_AUTH_SECRET` (`npm run gerar:segredo`).
3. `npm install`
4. `npm run configurar` prepara o banco e cria a conta do gestor.
5. `npm run dev` e abra http://localhost:3000

Sem o Atlas, dá para testar com `npm run banco:teste` em outro terminal. Os dados somem ao fechar.

| Área | Endereço |
|---|---|
| Cliente | `/` e `/cartao` |
| Gestor | `/gestor/entrar` |

Esqueceu a senha do gestor? Rode `npm run configurar` de novo com o mesmo email.

## Pedidos pelo site

1. Em `/gestor/cardapio`, cadastre os sabores de R$ 10 e de R$ 8 e marque quais estão disponíveis.
2. Na tela do cliente, toque em "Liberar pedidos". Só os liberados veem o botão "Realizar pedido".
3. Quando chega um pedido, o menu "Pedidos" mostra o número e o painel apita (o som só toca depois
   do primeiro clique na página).
4. Ao entregar, toque em "Marcar como entregue": os selos entram no cartão do cliente sozinhos.

O andamento do projeto fica em `docs/PROGRESSO.md`.

## No balcão

Cada cliente recebe um ID de 5 números, que aparece no topo do cartão dele. O gestor digita o ID em
`/gestor`, confere o nome e lança a compra. Também dá para buscar por nome ou email, ou ler o QR Code
que fica no celular do cliente. Ao entregar um grátis, peça para ver o cartão no celular.

## Onde conseguir as chaves

**MongoDB Atlas** (obrigatório): crie um cluster, um usuário em Database Access e copie o endereço em
Connect > Drivers. Em Network Access, libere `0.0.0.0/0`, porque a Vercel não usa IP fixo; por isso,
use uma senha forte e exclusiva neste usuário.

**Cloudflare R2** (opcional, para enviar imagens pelo painel): crie um bucket com acesso público e um
token com permissão de escrita só nele. Sem o R2, coloque a logo em `public/marca/` e aponte em
`config/marca.ts`.

## Publicar na Vercel

1. Importe o repositório Portifolio na Vercel e, em Root Directory, escolha
   `layout/sistema-cartao-qg-ocian`.
2. Cadastre as mesmas variáveis em Settings > Environment Variables. `BETTER_AUTH_URL` deve ser o
   domínio final, com `https://`.
3. Rode `npm run configurar` no seu computador com o `.env.local` apontando para o banco de produção.

Uso comercial exige o plano Pro da Vercel.

## Onde mexer

| O quê | Onde |
|---|---|
| Cores | `app/globals.css` |
| Nome e logo | `config/marca.ts` |
| Nomes dos geladinhos e meta de 10 | `features/fidelidade/regras.ts` |

Mudar a meta com o sistema em uso recalcula os selos e vouchers de todos os clientes.

## Conferir antes de publicar

`npm test`, `npm run typecheck`, `npm run lint` e `npm run build`
