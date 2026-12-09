This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Publicação no Firebase Hosting

A loja usa o projeto Firebase `jopisportshop` e está em https://jopisportshop.web.app/. Cada push na branch `main` aciona o GitHub Actions para compilar a loja e publicar a pasta `out` no Firebase Hosting.

O workflow usa o segredo de repositório `FIREBASE_SERVICE_ACCOUNT_JOPISPORTSHOP` para autenticar a publicação. Configure nele a credencial JSON de uma conta de serviço com permissão de deploy no Firebase Hosting.

## Acesso administrativo

O painel usa o login Google do Firebase Authentication. No Firestore, um operador do projeto concede acesso criando um documento na coleção `jopiAdmins`, com o e-mail Google em minúsculas como ID e o campo booleano `enabled` igual a `true`. Para revogar, defina `enabled` como `false`. O Firestore verifica a identidade e essa permissão a cada gravação do painel.

As regras de acesso estão em `firestore.rules`. Para publicar uma alteração de regras, execute `firebase deploy --only firestore:rules --project jopisportshop` com uma conta autorizada, antes de publicar a versão do site que depende delas.
