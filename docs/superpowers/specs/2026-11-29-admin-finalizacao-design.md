# HYPE STYLE — Finalização das funcionalidades do Admin

Data: 2026-11-29
Status: desenho aprovado pelo operador ("Aprovar e executar")

## Intent

Fazer o painel `/admin` administrar a loja de verdade, sem editar código: categorias, banners, logo posicionável, uma única fonte para textos da Home, toggles que surtam efeito, dados da loja no rodapé e preview com viewport real. Preservar autenticação, identidade visual e dados atuais.

## Goals

- CRUD de categorias com validação de nome/slug, busca de duplicatas e exclusão sem órfãos (reatribuição em transação quando houver produtos).
- CRUD de banners persistido em tabela própria, com imagem, textos, link interno, ordem, validade e ativação; exibição pública filtrada.
- Posição do logo (`posX`/`posY`/`widthPct`) aplicada no site público e visível no preview.
- Uma fonte oficial para textos editáveis da Home: `site_content`; Central mantém estrutura (seções, ordem, imagens, CTAs).
- `tracking`, `coupons`, `promotions` com efeito real na experiência pública.
- `store.address` e `store.cnpj` editáveis no Admin e exibidos no rodapé quando preenchidos.
- Preview Desktop/Tablet/Celular com viewport renderizada de verdade (iframe).
- Testes automatizados, build, commit, push e verificação de deploy em produção.

## Non-goals

- Não alterar login, JWT, `requireAdmin`, allowlist, usuários, senhas, papéis, pedidos ou produtos existentes.
- Não apagar dados nem fazer migration destrutiva; não criar tabelas duplicadas.
- Não expor segredos, hashes, tokens ou valores sensíveis.
- Não redesenhar a UI; não introduzir dependências.

## Constraints

- `categories.slug` já é `UNIQUE`; `products.category_id` tem FK `ON DELETE RESTRICT`. Nunca usar `ON DELETE CASCADE`.
- Collation `utf8mb4_unicode_ci`: nomes que diferem só por caixa/acento colidem; slug é a chave de conflito.
- `banners` aparece apenas em `/api/admin/site-config/db-status`; não existe em schema/migration.
- `site_content` já tem precedência sobre `homeSections` em `mesclarConteudoEditado`; produção tem `texts:{}` e nenhum asset `logo`.
- Rotas admin devem usar `Router.use(requireAdmin)`; escrita validada com zod; erros 400/404/409/500 no padrão `{ error }`.
- `multipleStatements: true` no pool: nunca interpolar entrada do usuário em SQL.
- Preview `?preview=draft` troca só `site_config`; conteúdo/imagens não têm canal de draft separado.

## Approaches consideradas (decisão do operador)

1. **Banners**: (a) tabela aditiva `banners` + APIs + UI — escolhida; (b) reaproveitar `homeSections` — descartada, não suporta múltiplos registros, ordem, validade nem ativação individual.
2. **Editores da Home**: (a) `site_content` como fonte oficial e Central somente estrutura — escolhida; (b) copiar textos da config para `site_content` em produção — descartada por escrever dados atuais.
3. **Toggles**: (a) efeito na UI pública, endpoints intactos — escolhida; (b) bloquear endpoints — descartada por risco de quebrar fluxos existentes.
4. **Exclusão de categoria**: (a) reatribuir produtos em transação quando necessário — escolhida; (b) sempre bloquear com 409 — mais simples, não escolhida.
5. **Preview**: iframe in-app com larguras fixas — escolhida; janelas `window.open` descartadas porque não emulam viewport.

## Design

### Backend

- Novo `backend/src/routes/admin-categories.ts`, montado em `/api/admin` com `requireAdmin`:
  - `GET /categories` → categorias com total de produtos (inclui inativos para o admin).
  - `POST /categories` → `{ name, slug?, sortOrder? }`; `slugify` + sufixo em colisão; 201 `{ id, slug }`.
  - `PUT /categories/:id` → mesmo corpo; 404 se ausente.
  - `DELETE /categories/:id` → `{ targetCategoryId? }`; se houver produtos, exige alvo válido e faz `UPDATE products`/`DELETE category` em transação; sem produtos, exclui direto; 409 para alvo inválido/inexistente/igual ao origem.
- Novo `backend/src/routes/banners.ts` (público em `/api`) e `admin-banners.ts` (admin em `/api/admin`):
  - `GET /banners?slot=home` → apenas `active=1` e janela `starts_at/ends_at` válida, ordenado.
  - Admin: GET/POST/PUT/PATCH status/DELETE com os mesmos padrões de erro.
  - `linkTo` aceita somente rotas internas `/...` (validação backend); `imageUrl` limitada a `/uploads/...` ou URL absoluta `https://`; upload reusa `saveSiteImage` com `safeExtension`.
- DDL aditivo em `database/schema.sql` e em migration idempotente registrada em `db:migrate`, além de `ensureSchema()` sob demanda para o banco já existente em produção:
  - `banners(id, slot, title, subtitle, image_url, link_to, active, starts_at, ends_at, sort_order, created_at, updated_at)` com índice `(slot, active, starts_at, ends_at, sort_order)`.
  - Nenhuma alteração em `categories` necessária: slug único já basta; não criar `UNIQUE(name)` sem auditoria de duplicatas.
- `store.address`/`store.cnpj` e features continuam em `site_config`; nenhuma mudança de contrato.

### Frontend

- `api.ts`: tipos `Banner`, funções `api.banners()` e `api.adminCategories/adminBanners...`.
- `Admin.tsx`: nova aba "Categorias" (lista + formulário + exclusão com reatribuição) e aba "Banners" (lista + formulário + upload + ativar/desativar); campos `address`/`cnpj` em "Loja / Informações"; textos das seções da Home na Central passam a ser somente-leitura com ponteiro para aba Conteúdo; preview vira iframe.
- `content.tsx`/`seasonal.tsx`: posição do logo aplicada via `asset('logo')` e variáveis CSS/estilo no wrapper, respeitando tema sazonal e mobile.
- `Home.tsx`: banners públicos renderizados antes do bloco fixo, com fallback para `homeSections[id='banner']`; `promotions=false` oculta banner promocional; `coupons=false` remove cupom do checkout; `tracking=false` remove bloco de rastreio no detalhe do pedido.
- `Layout.tsx`: rodapé exibe `address`, `city` e `cnpj` apenas quando preenchidos.
- Preview: modal com iframe em `width` 1280/768/390, altura fixa e `src="/?preview=draft"`; aviso de que textos/imagens refletem o estado salvo.

## Tests

- Backend: schemas de categoria/banner, colisão de slug, validação de link, janela de validade, exclusão com/sem produtos (stub de `pool.execute`), autorização admin.
- Web: pure helpers para posição do logo, precedência de editores, filtros de features e validação de link de banner.
- Verificação final: `npm test` e `npm run build` em backend/web; sondagens reais em produção; console/network do `/admin`.

## Risks

- DDL depende de privilégio `CREATE`/`ALTER` no banco de produção; `ensureSchema()` sob demanda repete a tentativa em caso de falha (padrão já usado no projeto).
- Reatribuição de produtos em massa é uma escrita real; só acontece mediante confirmação explícita do admin na UI.
- `promotions=false` esconde o banner da Home, mas não apaga configuração; reverter o toggle restaura.
- CNPJ é informação pública da loja, mas só aparece se o admin preencher; nada é inventado.
