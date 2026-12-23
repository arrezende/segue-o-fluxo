# Segue o Fluxo! 🐠

Versão web do party game brasileiro **Segue o Fluxo**: em cada rodada uma pergunta aparece e todo mundo escreve ou desenha na sua lousa o que acha que **a maioria da mesa** vai responder. Quem foge do fluxo leva uma ficha de peixe 🐟 — ganha quem terminar com menos peixes.

React + Vite + Tailwind CSS, mobile-first, multiplayer em tempo real via Firebase (Firestore + Auth anônimo).

## Funcionalidades

- **Salas multiplayer** com código curto de 4 letras (ex: `FLUX`) e link direto com QR Code (`?sala=FLUX`).
- **Anfitrião com controle total**: cria a sala, gerencia o baralho (55 perguntas de fábrica + perguntas personalizadas), sorteia/troca perguntas, revela as lousas e distribui os peixes manualmente (`+1` / `-1`).
- **Anfitrião jogador ou juiz**: toggle no lobby "Também quero jogar esta partida".
- **Lousa digital** em HTML5 Canvas com Pointer Events (dedo/mouse), 4 cores, borracha, desfazer e limpar; limpa sozinha a cada nova rodada/pergunta.
- **Painel de apuração** em grade 2 colunas, placar ao vivo, pódio com confete e "Nova Partida" na mesma sala.
- Sem login e sem limite de jogadores.
- **Webapp instalável (PWA)**: adicione à tela de início e abre em tela cheia sem barra do navegador; inclui botão "Instalar como app" quando o navegador oferece a instalação, ícone próprio e funciona com o app-shell em cache (o multiplayer continua precisando de internet).
- **Retoma a sala após recarregar**: se você atualizar a página ou trocar de app no celular, volta direto para o lobby/lousa da mesma sala.
- **Acompanhamento ao vivo**: durante a rodada o anfitrião vê sempre quantos já enviaram e quantos ainda faltam.
- **Editar a lousa após enviar**: o jogador tem 5 segundos para reabrir e ajustar a resposta antes de valer.
- **Empate no pódio**: se mais de um jogador terminar com o menor número de peixes, todos aparecem como campeões juntos.

## Rodando localmente

```bash
npm install
cp .env.example .env   # e preencha com as credenciais do seu projeto Firebase
npm run dev            # http://localhost:5173
```

Para testar em celulares da mesma rede, o Vite já abre com `host: true` (veja `vite.config.js`) — use o IP da máquina.

Build de produção:

```bash
npm run build   # gera dist/
npm run preview # serve dist/ localmente
```

## Configuração do Firebase

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com) e registre um app **Web**.
2. Ative o **Authentication → Sign-in method → Anônimo** (o app faz `signInAnonymously` sozinho).
3. Crie o **Firestore Database** e publique as regras de [firestore.rules](./firestore.rules) (os dados ficam em `artifacts/{appId}/public/data/sf_rooms/{sala}`).
4. Copie as credenciais do SDK Web para as variáveis do `.env` (ou do Coolify):

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

> As chaves do Firebase no front-end são públicas por natureza (vão no bundle). A segurança real vem das regras do Firestore e da restrição da API Key por domínio no Google Cloud Console. O `.env` serve para não versionar credenciais no Git.

## Deploy no Coolify

O projeto inclui `Dockerfile` (build com Node + serving com Nginx).

1. No Coolify, crie o recurso apontando para este repositório com **Build Pack = Dockerfile**.
2. Cadastre as variáveis `VITE_FIREBASE_*` (e `VITE_APP_ID`, se usar) como **Build Arguments** do serviço — elas são embutidas no bundle durante `npm run build`.
3. Porta exposta: `80`.

Alternativamente, como **Static Site** (Nixpacks): comando de build `npm run build`, diretório de publicação `dist`.

## Webapp / PWA

Gerado com [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) (manifest + service worker com Workbox, `registerType: 'autoUpdate'`).

- Manifest: `public/` → ícones `icon-192.png`, `icon-512.png` (também maskable) e `apple-touch-icon.png`; `display: standalone`, `theme_color`/`background_color` no `vite.config.js`.
- Service worker: precacheia o app-shell (`dist/index.html`, JS, CSS, ícones) e faz `navigateFallback` para `/index.html`; não intercepta as chamadas do Firebase.
- No navegador (Android/Chrome e desktop), aparece o botão **"📲 Instalar como app (tela de início)"** quando o evento `beforeinstallprompt` é disparado.
- No iOS: Safari → Compartilhar → Adicionar à Tela de Início (usa o `apple-touch-icon` e abre em standalone).
- Requer HTTPS (o deploy no Coolify já é HTTPS) — em `localhost` também funciona para testes.

Para regerar o build com o PWA, basta `npm run build`; o `vite preview` já serve manifest e service worker.

## Estrutura

```
index.html            entry do Vite (+ metas de PWA/apple-touch-icon)
src/main.jsx          bootstrap do React
src/App.jsx           aplicação completa (salas, lousa, apuração, placar, instalar app)
src/index.css         diretivas do Tailwind
public/               ícones do PWA (192/512/apple-touch/favicon)
vite.config.js        React + VitePWA (manifest e workbox)
firestore.rules       regras sugeridas do Firestore
legacy/index.html     versão anterior em HTML puro (referência)
Dockerfile            build + nginx para deploy
```

## Observações

- O QR Code usa a API pública `api.qrserver.com` para gerar a imagem.
- O código-fonte do app está em um único componente (`src/App.jsx`), pronto para ser fatiado em componentes quando o projeto crescer.
