# Link público da HYPE STYLE

## Enquanto está local (só neste computador)

- Loja: `http://localhost:5173/`
- Sobre a loja: `http://localhost:5173/sobre`
- Perfil do Instagram: `http://localhost:5173/redes/instagram`
- Perfil do WhatsApp: `http://localhost:5173/redes/whatsapp`
- Perfil do TikTok: `http://localhost:5173/redes/tiktok`

> `localhost` não pode ser mandado para outras pessoas: ele abre somente nesta máquina.

## Depois do deploy no Render

1. Publicar o backend (API) no Render: **Build** `npm run build`, **Start** `npm start`.
2. Rodar uma vez `npm run db:setup` e `npm run db:migrate` no ambiente do Render.
3. Copiar a **URL do serviço web** que o Render mostrar (ex.: `https://SEU-APP.onrender.com`).
4. O link público é essa URL. Rotas úteis:

```
https://SEU-APP.onrender.com/sobre
https://SEU-APP.onrender.com/redes/instagram
https://SEU-APP.onrender.com/redes/whatsapp
https://SEU-APP.onrender.com/redes/tiktok
https://SEU-APP.onrender.com/health  (via /api/health)
```

### Variáveis de ambiente no Render (backend)

| Variável | Uso |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `3000` (ou a porta fornecida pelo Render) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | converter a **External Database URL** do MySQL |
| `JWT_SECRET` | segredo dos tokens da API (longo e aleatório) |
| `JWT_EXPIRES_IN` | `7d` |
| `ADMIN_PASSWORD` | senha usada apenas ao criar o administrador |
| `CORS_ORIGIN` | URL pública do site, sem barra final |
| `RENDER_EXTERNAL_URL` | a própria URL pública do serviço |
| `RENDER_JWT_SECRET` | segredo da ponte de login do Render; sem ele a ponte fica fechada |
| `ALLOW_DESTRUCTIVE_SETUP` | `0` em produção |

Em produção o Express serve `web/dist` e o navegador chama `/api` na **mesma origem**. Não existe `localhost` em requisições de produção. Se o front for publicado separadamente, defina `VITE_RENDER_API_URL` no build com a URL da API.

## Configuração manual que depende de você

1. **External Database URL** do MySQL do Render (Render Dashboard → banco → Connections).
2. **URL final** do serviço no Render.
3. Confirmar se as fotos originais podem ser usadas ou se precisam ser reenviadas para `web/public`.
4. Escolher o tipo de deploy (Blueprint via `render.yaml` ou serviços manuais) e fornecer acesso/CLI, pois esta máquina não tem git, `gh` nem Render CLI configurados.
