# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Checklist de Deploy na Vercel (SPA Routing)

Antes de testar rotas profundas como `/admin/cupons`, `/admin/pedidos` etc., confirme:

- [ ] **`vercel.json` está na raiz do projeto** (mesmo nível do `package.json`), com o conteúdo:
  ```json
  {
    "rewrites": [
      { "source": "/(.*)", "destination": "/index.html" }
    ]
  }
  ```
- [ ] O arquivo foi **commitado e enviado** para o repositório conectado à Vercel (`git status` limpo).
- [ ] No dashboard da Vercel: **Deployments → último deploy → Source** lista o `vercel.json`.
- [ ] O build finalizou com status **Ready** (verde), sem erros no log.
- [ ] Em **Settings → Build & Output**: Framework = `Vite`, Build Command = `npm run build`, Output Directory = `dist`.
- [ ] Variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` configuradas em **Settings → Environment Variables** (Production).
- [ ] Após o deploy, limpar cache do navegador (Ctrl+Shift+R) antes de testar.

### Teste das rotas

1. Acesse `https://seugeniodelivery.vercel.app/admin/cupons` digitando direto na barra → deve abrir sem 404.
2. Pressione **F5** na página → deve recarregar mantendo a rota.
3. Repita com `/admin/pedidos`, `/admin/configuracoes` e `/<slug-da-loja>`.

Se algum passo falhar, refaça **Redeploy** na Vercel sem cache (`Deployments → ⋯ → Redeploy → Use existing Build Cache: OFF`).

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
