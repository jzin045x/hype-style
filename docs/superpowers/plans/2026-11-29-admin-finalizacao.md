# HYPE STYLE — Admin finalization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o `/admin` administrar categorias, banners, logo, textos da Home, toggles e dados da loja sem editar código, com preview real e testes.

**Architecture:** Backend Express + MySQL existente; novos routers aditivos montados em `/api` e `/api/admin`, com `requireAdmin`, zod e transação para reatribuir produtos. Frontend React Native Web reaproveita providers e estilos atuais; `site_content` é a fonte oficial dos textos, `site_assets` guarda posição/imagem do logo e a nova tabela `banners` guarda banners.

**Tech Stack:** Node/Express/TypeScript/MySQL2/zod/multer; React 19 + React Native Web + TypeScript + Vite; `node --test` e `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-11-29-admin-finalizacao-design.md`

## Global Constraints

- Não alterar auth, JWT, `requireAdmin`, `ADMIN_EMAILS`, usuários, senhas, papéis, pedidos nem produtos.
- Nunca `ON DELETE CASCADE` em `products.category_id`; excluir categoria com produtos exige reatribuição em transação.
- Nenhuma migration destrutiva; DDL apenas `CREATE TABLE IF NOT EXISTS` / colunas com DEFAULT neutro.
- Nunca interpolar entrada do usuário em SQL (`multipleStatements: true` em `db.ts`).
- Rotas admin: `Router.use(requireAdmin)`; erros `{ error: string }` com 400/401/403/404/409/500.
- `linkTo` de banner só rota interna (`^\/(?!\/)`); `imageUrl` só `/uploads/...` ou `https://`.
- Sem dependências novas. Preservar identidade visual e a estrutura de abas existente.
- Produção: `https://hypestyle-tcc.onrender.com`, repo `jzin045x/hype-style`, branch `main`, baseline `7aa7a6f`.

## Decisões pós-revisão (builder-check)

- Categorias: **sem** coluna `inativa` e **sem** `sort_order`; ordem e visibilidade atuais permanecem. `sortOrder` não faz parte do contrato.
- Exclusão de categoria: se houver cupom com `eligible_categories` apontando para o ID, responder 409 sem apagar nada (evita ID morto em cupom). Renomear é seguro porque cupons guardam IDs. Tiles da Home não são sincronizados (fora do escopo).
- Textos: `site_content` é a fonte oficial; a Central carrega o valor efetivo já mesclado e grava os textos mapeados também em `site_content`. Nenhuma limpeza de dados; nenhum campo fica ignorado.
- `promotions=false` esconde banners do banco **e** o bloco fixo `homeSections[id='banner']` quando não houver banners ativos.
- `tracking=true` mostra bloco mínimo de status no detalhe do pedido usando dados já existentes (`status`, `created_at`), sem redesenho.
- Posição do logo vale **somente no cabeçalho**. Rodapé mantém tamanho configurado e usa a imagem customizada, sem posição absoluta. `widthPct` só se `positioned=1`.

## Review Focus

- Categoria excluída com produtos → nenhum produto órfão; sem alvo válido → 409, sem apagar nada.
- Usuário não-admin chamando rotas novas → 403, sem vazar dados.
- Banner inativo/fora da janela de datas → nunca aparece na API pública.
- Link `javascript:` / imagem arbitrária em banner → rejeitado no zod antes de persistir.
- Logo sem posição salva → mantém layout original; com posição → refletida no site e no preview.
- Toggle desligado → funcionalidade some na UI, mas endpoints e dados permanecem intactos.

---

### Task 1: DDL aditivo de banners

**Files:**
- Modify: `database/schema.sql` (após tabela `site_assets`)
- Create: `backend/src/banners-schema.ts`
- Create: `backend/src/banners-migrate.ts`
- Modify: `backend/package.json:16`

**Interfaces:**
- Produces: `garantirTabelaBanners(): Promise<void>` — cria `banners` sob demanda, com promise em cache e reset em caso de erro (padrão de `site-config.ts:129-154`).

- [ ] **Step 1: Adicionar DDL em `database/schema.sql`**

```sql
CREATE TABLE IF NOT EXISTS banners (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slot VARCHAR(40) NOT NULL DEFAULT 'home',
  title VARCHAR(160) NOT NULL,
  subtitle VARCHAR(255) NOT NULL DEFAULT '',
  image_url VARCHAR(255) NOT NULL DEFAULT '',
  link_to VARCHAR(255) NOT NULL DEFAULT '',
  active TINYINT(1) NOT NULL DEFAULT 0,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_banners_slot_active (slot, active, starts_at, ends_at, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- [ ] **Step 2: Implementar `garantirTabelaBanners()` em `backend/src/banners-schema.ts`**

Mesmo DDL via `query()` de `../db.js`; cache em `Promise<void> | null`; em `.catch` limpar cache e relançar.

- [ ] **Step 3: Criar `backend/src/banners-migrate.ts`**

Script executável que chama `garantirTabelaBanners()` e imprime sucesso/erro; adicionar `db:banners` à cadeia `db:migrate` em `backend/package.json`.

- [ ] **Step 4: Verificar**

Run: `cd backend && npm.cmd run build`
Expected: saída sem erros TypeScript.

- [ ] **Step 5: Commit**

`git commit -m "feat: adiciona tabela aditiva de banners"`

---

### Task 2: CRUD admin de categorias

**Files:**
- Create: `backend/src/routes/admin-categories.ts`
- Create: `backend/tests/admin-categories.test.ts`
- Modify: `backend/src/server.ts:93`

**Interfaces:**
- Consumes: `pool`, `query` de `../db.js`; `requireAdmin`; `slugify` de `../utils.js`.
- Produces: `adminCategoriesRouter`; schemas exportados `categoryCreateSchema`, `categoryDeleteSchema`; `GET/POST/PUT/DELETE /categories`.

- [ ] **Step 1: Escrever testes failing em `backend/tests/admin-categories.test.ts`**

Stub `pool.execute`/`pool.getConnection` como em `backend/tests/site-config.test.ts:17-40`. Testes:
  - `POST /categories` com nome duplicado → 409 `{ error }` e nenhum INSERT.
  - `POST /categories` válido → 201 `{ id, slug }` com slug gerado por `slugify`.
  - `DELETE /categories/:id` sem produtos → 200 `{ ok: true }`.
  - `DELETE /categories/:id` com produtos e `targetCategoryId` válido → `UPDATE products` + `DELETE categories` no mesmo `commit`.
  - `DELETE /categories/:id` com produtos sem alvo → 409 e `rollback`, nenhuma escrita.
  - Sem token → 403.

- [ ] **Step 2: Rodar testes e confirmar FAIL**

Run: `cd backend && npm.cmd test -- --test-name-pattern="categorias"`
Expected: FAIL (arquivo de rotas não existe).

- [ ] **Step 3: Implementar `adminCategoriesRouter`**

`Router.use(requireAdmin)`. `categoryCreateSchema = z.object({ name: z.string().trim().min(2).max(100), slug: z.string().trim().max(120).optional(), sortOrder: z.number().int().optional() })`; `categoryDeleteSchema = z.object({ targetCategoryId: z.number().int().positive().optional() })`. Conflito por `slug` ou `name` (collation já case-insensitive) → 409. `DELETE` usa `pool.getConnection()` + `beginTransaction` + `SELECT ... FOR UPDATE` + `COUNT(*) FROM products` + `UPDATE products SET category_id = :target WHERE category_id = :id` + `DELETE FROM categories WHERE id = :id` + `commit`; `finally` → `release`.

- [ ] **Step 4: Montar router em `server.ts`**

`app.use('/api/admin', adminCategoriesRouter);` ao lado das rotas admin existentes (linha ~93).

- [ ] **Step 5: Rodar testes e confirmar PASS**

Run: `cd backend && npm.cmd test -- --test-name-pattern="categorias"`
Expected: PASS.

- [ ] **Step 6: Commit**

`git commit -m "feat: CRUD administrativo de categorias com reatribuicao"`

---

### Task 3: APIs de banners (pública e admin)

**Files:**
- Create: `backend/src/routes/banners.ts`
- Create: `backend/src/routes/admin-banners.ts`
- Create: `backend/tests/banners.test.ts`
- Modify: `backend/src/server.ts:86`

**Interfaces:**
- Consumes: `garantirTabelaBanners()`; `saveSiteImage`, `safeExtension`, `removeSiteImage`; `multer` 8 MB.
- Produces: `bannersRouter` (`GET /banners`), `adminBannersRouter` (`GET/POST/PUT/PATCH/DELETE /banners`, `POST /banners/upload`); schemas exportados `bannerSchema`, `bannerStatusSchema`.

- [ ] **Step 1: Escrever testes failing em `backend/tests/banners.test.ts`**

Mesmo padrão de stub. Casos:
  - `GET /banners?slot=home` filtra `active=1` e janela de datas; SQL contém `starts_at` e `ends_at`.
  - `POST /admin/banners` com `linkTo: 'javascript:alert(1)'` → 400.
  - `POST /admin/banners` com `imageUrl: 'http://evil/x.png'` → 400; com `/uploads/site/x.png` → 201 `{ id }`.
  - `PATCH /admin/banners/:id/status` → 200 `{ ok: true }`.
  - `DELETE /admin/banners/:id` inexistente → 404.
  - `GET /admin/banners` sem token → 403.

- [ ] **Step 2: Rodar testes e confirmar FAIL**

Run: `cd backend && npm.cmd test -- --test-name-pattern="banners"`
Expected: FAIL.

- [ ] **Step 3: Implementar os routers**

`bannerSchema = z.object({ slot: z.string().regex(/^[a-z0-9_-]{1,40}$/).default('home'), title: z.string().trim().min(1).max(160), subtitle: z.string().trim().max(255).default(''), imageUrl: z.string().max(255).default('').refine(v => !v || /^\/uploads\/[a-zA-Z0-9/_.-]+$/.test(v) || /^https:\/\//.test(v)), linkTo: z.string().max(255).default('').refine(v => !v || /^\/(?!\/)[^\s\u0000-\u001F\u007F\\]*$/.test(v)), active: z.boolean().default(false), startsAt: z.string().max(30).nullable().optional(), endsAt: z.string().max(30).nullable().optional(), sortOrder: z.number().int().default(0) })`. `bannerStatusSchema = z.object({ active: z.boolean() })`. Public: `WHERE active = 1 AND slot = :slot AND (starts_at IS NULL OR starts_at <= NOW()) AND (ends_at IS NULL OR ends_at >= NOW()) ORDER BY sort_order, id`; tratar `ER_NO_SUCH_TABLE` chamando `garantirTabelaBanners()`. Admin: chamadas parametrizadas; `DELETE` remove imagem com `removeSiteImage` quando `imageUrl` começa com `/uploads/site/`; upload valida `safeExtension` antes de `saveSiteImage`.

- [ ] **Step 4: Montar routers em `server.ts`**

`app.use('/api', bannersRouter);` e `app.use('/api/admin', adminBannersRouter);`.

- [ ] **Step 5: Rodar testes e confirmar PASS**

Run: `cd backend && npm.cmd test -- --test-name-pattern="banners"`
Expected: PASS.

- [ ] **Step 6: Commit**

`git commit -m "feat: APIs publica e administrativa de banners"`

---

### Task 4: Cliente HTTP e helpers puros do frontend

**Files:**
- Modify: `web/src/api.ts:1-6,589-770`
- Create: `web/src/adminHelpers.ts`
- Create: `web/tests/adminHelpers.test.ts`

**Interfaces:**
- Produces: `Banner`, `BannerInput`, `api.banners(?)`, `api.adminCategories()`, `api.adminCreateCategory(...)`, `api.adminUpdateCategory(...)`, `api.adminDeleteCategory(...)`, `api.adminBanners()`, `api.adminCreateBanner(...)`, `api.adminUpdateBanner(...)`, `api.adminBannerStatus(...)`, `api.adminDeleteBanner(...)`, `api.adminUploadBanner(file)`; `posicaoLogo(asset)` e `textosDaHome(config)` em `adminHelpers.ts`.

- [ ] **Step 1: Escrever testes failing em `web/tests/adminHelpers.test.ts`**

  - `posicaoLogo` com asset sem `positioned` → `{}`; com `posX/posY/widthPct` → `{ left: '30%', top: '70%', width: '25%' }`.
  - `textosDaHome` devolve só pares campo→chave de `MAPA_TEXTOS_HOME` presentes em `content`.
  - `linkBannerValido('/catalogo')` → true; `'//evil'`, `'javascript:...'` → false.

- [ ] **Step 2: Rodar testes e confirmar FAIL**

Run: `cd web && npm.cmd test -- --test-name-pattern="adminHelpers"`
Expected: FAIL.

- [ ] **Step 3: Implementar helpers e funções de API**

`posicaoLogo(asset: SiteAsset | undefined): Record<string,string>`; `textosDaHome(cfg: SiteConfigData): Record<string,string>`; `linkBannerValido(v: string): boolean`. Em `api.ts`, seguir assinatura de `request<T>` já existente; `FormData` para upload.

- [ ] **Step 4: Rodar testes e confirmar PASS**

Run: `cd web && npm.cmd test -- --test-name-pattern="adminHelpers"`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "feat: cliente HTTP e helpers de categorias e banners"`

---

### Task 5: Efeito público de logo, banners, toggles e dados da loja

**Files:**
- Modify: `web/src/content.tsx:28,63-93`
- Modify: `web/src/seasonal.tsx:386-399`
- Modify: `web/src/screens/Home.tsx:306-462`
- Modify: `web/src/screens/Checkout.tsx:110-124,511-529`
- Modify: `web/src/screens/Orders.tsx:137+`
- Modify: `web/src/Layout.tsx:230-262`

**Interfaces:**
- Consumes: `posicaoLogo`, `api.banners()`, `config.features`.

- [ ] **Step 1: Aplicar posição do logo**

Incluir `{ slot: 'logo', atributo: 'data-hs-custom-logo', prefixo: '--hs-logo' }` em `SLOTS_POSICIONAVEIS` e usar `posicaoLogo(asset('logo'))` no estilo de `ThemedLogo` (`View` com `nativeID="hs-logo"`). Preservar imagem do tema e tamanho quando não houver posição.

- [ ] **Step 2: Renderizar banners públicos e respeitar `promotions`**

Em `Home.tsx`, buscar `api.banners('home')` com `Promise.allSettled` ao carregar; renderizar antes do bloco `banner` quando `features.promotions !== false`; manter `DropExclusivoBanner` como fallback.

- [ ] **Step 3: Conectar `coupons` e `tracking`**

`Checkout.tsx`: `const cuponsAtivos = config.features?.coupons !== false;` — só chamar `api.coupons()` e renderizar `CouponCards` quando ativo; desconto de cupom ignorado quando desligado. `Orders.tsx` (`OrderDetailScreen`): bloco "Rastreamento" com o status atual do pedido somente quando `features.tracking !== false`.

- [ ] **Step 4: Exibir endereço e CNPJ**

`Layout.tsx`: linha extra no rodapé com `store.cnpj` quando preenchido; `address` continua na linha existente. Nada é exibido se vazio.

- [ ] **Step 5: Verificar**

Run: `cd web && npm.cmd run build`
Expected: `tsc --noEmit && vite build` sem erros.

- [ ] **Step 6: Commit**

`git commit -m "feat: aplica logo, banners, toggles e dados da loja no site"`

---

### Task 6: Admin — categorias, banners, editor único e preview real

**Files:**
- Modify: `web/src/screens/Admin.tsx:13,130-176,210-260,798-810,852-1055,1057-1462`

**Interfaces:**
- Consumes: funções de `api.ts` e helpers da Task 4; `salvarTextos()` existente; `textosDaHome`.

- [ ] **Step 1: Aba Categorias**

Adicionar `'categorias'` ao `Tab` e `tabs`; estado `categoriasAdmin` carregado via `api.adminCategories()` no `load()`; lista com nome/slug/total, formulário nome+slug, botões Novo/Editar/Excluir. Excluir com produtos: perguntar categoria destino em `window.prompt` e enviar `targetCategoryId`; mostrar erro real com `show(err.message, true)`. Recarregar categorias e produtos após cada mutação.

- [ ] **Step 2: Aba Banners**

Adicionar `'banners'` ao `Tab` e `tabs`; estado `banners`; lista com título/slot/ativo/ordem; formulário título, subtítulo, imagem (upload via `api.adminUploadBanner`), link, slot, ordem, início/fim, ativo; botões Novo/Editar/Ativar-Desativar/Excluir com `show()` e recarga.

- [ ] **Step 3: Unificar editores da Home**

Em `carregarSiteConfig`, mesclar `textosSite` sobre o draft com `mesclarConteudoEditado`. Em `salvarSiteConfig`, antes de salvar a config, escrever os textos das seções em `site_content` via `api.saveContent(textosDaHome(siteCfg))` quando houver chaves; assim Central e aba Conteúdo usam a mesma fonte oficial. Ajustar o texto explicativo da Central para dizer que textos são editados na aba Conteúdo.

- [ ] **Step 4: Campos da loja**

Adicionar `Field`s para `store.address` e `store.cnpj` em "Loja / Informações".

- [ ] **Step 5: Preview em iframe**

Substituir os três `window.open` por `previewLargura` state (1280/768/390) + modal com `<iframe src="/?preview=draft" style={{ width, height: 720 }} />`, botão Fechar e aviso de que textos/imagens já salvos aparecem. Salvar rascunho antes de abrir (`await salvarSiteConfig(false)`).

- [ ] **Step 6: Verificar e commit**

Run: `cd web && npm.cmd test && npm.cmd run build`
Expected: testes e build passam.

`git commit -m "feat: CRUD de categorias e banners e preview real no admin"`

---

### Task 7: Testes, build, publicação e verificação em produção

**Files:** nenhum novo; evidências em `docs/superpowers/` apenas se houver pendência real.

- [ ] **Step 1: Suíte completa**

Run: `cd backend && npm.cmd test && npm.cmd run build`; `cd web && npm.cmd test && npm.cmd run build`.
Expected: todos PASS, sem erros de tipo.

- [ ] **Step 2: Commit final e push**

`git status --short`, `git add`, `git commit -m "feat: finaliza administracao da loja no painel admin"`, `git push origin main`.

- [ ] **Step 3: Deploy**

Verificar Render Service `srv-dc53kft6e07s739adkj0` até ficar `Live` no novo hash. Não usar dados reais em testes de escrita; sondar `GET /api/health`, `/api/categories`, `/api/banners?slot=home`, `/api/site-config`, `/`, `/admin`, `/catalogo`, `/pedidos` e conferir console/network do `/admin` com browser.

- [ ] **Step 4: Relatório**

Informar implementado, corrigido, testado, publicado, pendente, commit e status real do deploy. Se DDL não puder ser criado no banco de produção por falta de privilégio, dizer explicitamente.
