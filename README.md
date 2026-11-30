# HYPE STYLE — loja virtual de roupas streetwear

Projeto completo para TCC: **React Native Web + TypeScript (frontend, pasta `web/`)**, **Node.js + TypeScript (backend)** e **MySQL (banco de dados)**.

> O frontend exigido usa **React Native rodando na web** (`react-native-web`), com **TypeScript**. React não usa Java: a linguagem é TypeScript/JavaScript. O **HeidiSQL** é o cliente visual para inspecionar o mesmo banco MySQL `hype_style` usado pela API.

## Funcionalidades

- Página inicial com produtos em destaque e categorias
- Catálogo com filtro por categoria, busca e ordenação por preço
- Página individual de cada produto com quantidade e adicionar ao carrinho
- Cadastro e login de usuários (senha criptografada com bcrypt + token JWT)
- Carrinho persistido no banco, com alterar quantidade e remover itens
- Finalização de pedido com endereço, pagamento, baixa de estoque em transação
- Acompanhamento de pedidos e status (pendente → pago → enviado → entregue)
- Área administrativa: CRUD de produtos, gestão de pedidos e usuários
- Layout responsivo (desktop, tablet e celular) em preto, branco e azul
- Fotos reais de streetwear nos 62 produtos, uma imagem distinta por peça (JPG salvos localmente)
- Logo oficial substituída pela imagem enviada (`logo-oficial.jpg`)
- Frontend legado em HTML/CSS/JS mantido em `frontend/`; o frontend principal é `web/`

## Pré-requisitos

- **Node.js 18+** (neste computador: Node 26 instalado)
- **MySQL 8+** (neste computador: MySQL 8.4 instalado)

## Instalação e execução

### 1. Instalar dependências do backend

```powershell
cd "hype-style\backend"
npm install
```

### 2. Configurar o banco de dados

O backend lê **todas** as credenciais de `backend/.env`; não existe senha fixa no código. Para começar do zero, copie `backend/.env.example` para `backend/.env` e preencha com os seus dados:

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=seu_usuario_mysql
DB_PASSWORD=sua_senha_mysql
DB_NAME=hype_style
JWT_SECRET=segredo_longo_e_aleatorio
JWT_EXPIRES_IN=7d
ADMIN_PASSWORD=senha_do_administrador
```

Use valores locais apenas no seu `.env`; nunca commite esse arquivo. `ADMIN_PASSWORD` é obrigatório ao criar o administrador com `npm run db:setup` e não é exibido no console.

### 3. Criar tabelas e dados iniciais

```powershell
cd "hype-style\backend"
npm run db:setup
```

Esse comando cria o banco `hype_style`, as tabelas, 7 categorias (Camisetas, Moletons, Jaquetas, Calças, Acessórios, Conjuntos e Tênis), 62 produtos (incluindo os 3 Kit Casal) e o usuário administrador.

### 4. Instalar dependências do frontend React Native Web

```powershell
cd "hype-style\web"
npm install
```

### 5. Iniciar a aplicação

Terminal 1 — API (porta 3000):

```powershell
cd "hype-style\backend"
npm run dev
```

Terminal 2 — frontend React Native Web (porta 5173):

```powershell
cd "hype-style\web"
npm run dev
```

Acesse **http://localhost:5173** no navegador. O Vite encaminha `/api` para o backend em `localhost:3000`.

> O frontend legado continua acessível em **http://localhost:3000**. Para compilar o app web: `cd web; npm run build`.

> **Importante:** neste computador não foi possível registrar o MySQL como serviço do Windows (são necessários privilégios de administrador). Por isso ele precisa ser iniciado manualmente em um terminal que fique aberto.
>
> Se o MySQL não estiver rodando (por exemplo, após reiniciar o PC), abra **um novo terminal PowerShell** e execute:
>
> ```powershell
> $base='C:\Program Files\MySQL\MySQL Server 8.4'
> $data='C:\ProgramData\MySQL\MySQL Server 8.4\Data'
> & "$base\bin\mysqld.exe" --basedir="$base" --datadir="$data" --port=3306 --bind-address=127.0.0.1 --console
> ```
>
> Deixe essa janela aberta enquanto usar a loja (o comando fica em primeiro plano; para parar o MySQL, pressione `Ctrl+C`). Em seguida, em **outro terminal**, inicie a aplicação com `npm run dev`.
>
> Para verificar se o banco subiu, use as credenciais do seu `backend/.env`: `& "$base\bin\mysql.exe" -u <DB_USER> -p -h <DB_HOST> -e "SELECT VERSION();"`
>
> Em uma máquina com permissão de administrador, o MySQL também pode ser registrado como serviço para iniciar automaticamente com o Windows.

## Acesso administrativo

O botão azul **Admin** fica visível para todos na navegação. Quem já tem sessão administrativa vai direto a `/admin`; os demais são levados a `/admin-login`.

A autorização é do backend: `/api/auth/admin-login` valida a senha existente com bcrypt e só emite token administrativo para os e-mails de `ADMIN_EMAILS`. As rotas `/api/admin/*` e as rotas de pedidos de terceiros exigem esse token **e** o e-mail da lista. Nenhuma credencial ou e-mail de acesso fica no código-fonte.

Defina `ADMIN_EMAILS` em `backend/.env` (e no painel do Render). As três contas devem existir no MySQL com os e-mails exatos: `admin1@example.test`, `admin2@example.test` e `admin3@example.test`. `ADMIN_PASSWORD` continua sendo usado apenas por `npm run db:setup`. Por segurança, a recuperação de senha pela tela não emite código para contas da allowlist.

### Demonstração do TCC

A autorização do responsável é uma simulação acrescentada para o TCC: o nome e o e-mail ficam apenas nesta demonstração, o CPF não é pedido nem armazenado, nenhum e-mail real é enviado e a aprovação é feita no mesmo dispositivo. Ela funciona também em `NODE_ENV=production` porque `guardianDemoMode` é habilitado por padrão; defina `GUARDIAN_DEMO_MODE=0` para desativá-la. O retorno leva a `/checkout?demo=1`, que valida a autorização no backend e termina em "Simulação concluída" sem criar pedido, cobrança ou consentimento legal.

A recuperação e a redefinição de senha continuam restritas: com `NODE_ENV=production`, `/api/auth/forgot` não devolve código e `/api/auth/reset` responde `403`. Use apenas dados fictícios na apresentação.

## Estrutura do projeto

```
hype-style/
├── backend/
│   ├── src/
│   │   ├── server.ts          # servidor Express + arquivos estáticos
│   │   ├── config.ts          # lê e valida o .env (credenciais centralizadas)
│   │   ├── db.ts              # pool de conexões MySQL
│   │   ├── setup-db.ts        # cria banco, tabelas e dados iniciais
│   │   ├── types.ts           # tipos TypeScript
│   │   ├── middleware/auth.ts # JWT e permissões
│   │   └── routes/            # auth, catalog, cart, orders, admin
│   ├── .env / .env.example
│   ├── package.json
│   └── tsconfig.json
├── web/                       # FRONTEND PRINCIPAL (React Native Web + TS)
│   ├── src/
│   │   ├── main.tsx / App.tsx # entrada e rotas
│   │   ├── api.ts             # client da API + tipos
│   │   ├── auth.tsx / cart.tsx / toast.tsx
│   │   ├── Layout.tsx         # cabeçalho, menu e rodapé
│   │   ├── components.tsx     # botões, campos, cards
│   │   ├── theme.ts           # StyleSheet (preto/branco/azul)
│   │   └── screens/           # Home, Catálogo, Produto, Auth, Carrinho,
│   │                          # Checkout, Pedidos e Admin
│   ├── public/                # logo oficial + fotos reais dos produtos
│   ├── vite.config.ts         # alias react-native → react-native-web e proxy /api
│   └── package.json
├── frontend/                  # frontend legado (HTML/CSS/JS)
│   ├── index.html             # home
│   ├── catalogo.html          # catálogo com filtros
│   ├── produto.html           # detalhe do produto
│   ├── login.html / cadastro.html
│   ├── carrinho.html / checkout.html / pedidos.html
│   ├── admin.html             # painel administrativo
│   ├── css/style.css
│   ├── js/app.js              # API, layout, autenticação, utilitários
│   ├── js/pages/*.js          # lógica de cada página
│   └── assets/                # logo oficial + fotos reais dos produtos
├── database/
│   ├── schema.sql             # estrutura das tabelas (ambiente limpo)
│   ├── seed.sql               # dados iniciais
│   ├── migration-addresses.sql# migração não destrutiva da tabela addresses
│   └── heidi-integration.sql  # arquivo SEGURO para executar no HeidiSQL
└── README.md
```

## Banco de dados

| Tabela | Finalidade |
| --- | --- |
| `users` | clientes e administradores (role, senha com hash) |
| `addresses` | endereços dos usuários (ligados aos pedidos por `orders.address_id`) |
| `categories` | categorias das peças |
| `products` | produtos com preço, estoque, destaque e imagem |
| `carts` / `cart_items` | carrinho persistido por usuário |
| `orders` / `order_items` | pedidos, endereço, pagamento, status e itens |

## Principais rotas da API

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/api/auth/register` | criar conta |
| POST | `/api/auth/login` | entrar |
| GET | `/api/auth/me` | perfil do usuário logado |
| GET | `/api/categories` | listar categorias |
| GET | `/api/products` | listar/filtrar produtos |
| GET | `/api/products/:slug` | detalhe do produto |
| GET/POST/PUT/DELETE | `/api/cart` | carrinho |
| POST | `/api/orders` | finalizar pedido |
| GET | `/api/orders/my` | pedidos do usuário |
| GET | `/api/orders/:id` | detalhe do pedido |
| CRUD | `/api/admin/products` | produtos (admin) |
| GET/PATCH | `/api/admin/orders` | pedidos e status (admin) |
| GET/PATCH/DELETE | `/api/admin/users` | usuários (admin) |
| CRUD | `/api/admin/coupons` | cupons (admin): criar, editar, ativar, desativar, excluir |
| GET | `/api/health` | checagem de saúde da API |

## Deploy no Render

- **Backend (Web Service):** Build `npm run build`; Start `npm start`. O servidor serve `backend/dist` e, se existir, `web/dist`.
- **Banco:** MySQL do Render. Converta a External Database URL em `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.
- **Migrações (uma vez):** `npm run db:setup` e `npm run db:migrate`. `db:setup` é não destrutivo (usa `CREATE TABLE IF NOT EXISTS` e `INSERT IGNORE`) e exige `ADMIN_PASSWORD`.
- **Front:** rode `npm run build` em `web/` e publique `web/dist` junto com o backend. O Express preferencia `web/dist` sobre `frontend/`.
- **CORS:** defina `CORS_ORIGIN` com a URL pública; `RENDER_EXTERNAL_URL` apenas para logs e URL canônica.
- **Segredos:** `JWT_SECRET`, `RENDER_JWT_SECRET` e `ADMIN_PASSWORD` somente no painel do Render. Nunca no repositório.
- **Verificação pós-deploy:** `GET /api/health`, `GET /api/coupons`, login admin e `GET /api/admin/coupons`.

## Verificação

Fluxos testados neste ambiente:

1. Health check da API e conexão com MySQL
2. Listagem de categorias, produtos e destaques
3. Login admin e cadastro de cliente
4. Adicionar, alterar e remover itens do carrinho
5. Finalizar pedido com cálculo de total e baixa de estoque
6. Listar e consultar pedidos
7. Atualizar status do pedido e resumo administrativo
8. `tsc --noEmit` sem erros de tipo
9. Integração final validada em 18/11/2026: cadastro, login (cliente e admin), `/auth/me`, carrinho (adicionar/alterar/ler), checkout gravando endereço na tabela `addresses`, pedidos e listas do painel admin. Os registros de teste foram removidos ao final — banco ficou com 62 produtos, 7 categorias, 3 usuários, 1 endereço e pedido `#3` = 449,80.

## HeidiSQL (banco visual)

O HeidiSQL está instalado nesta máquina. Para abrir o banco `hype_style`:

1. Abra o HeidiSQL no menu Iniciar.
2. Clique em **Nova sessão** e preencha:
   - Tipo: **MySQL**
   - Host: `127.0.0.1`
   - Porta: `3306`
   - Usuário: defina no seu ambiente local (não versionar)
   - Senha: defina no seu ambiente local (não versionar)
   - Banco: `hype_style`

   > As credenciais locais ficam apenas em `backend/.env`. No Render, use variáveis de ambiente.

3. Clique em **Abrir**. As tabelas `users`, `addresses`, `categories`, `products`, `carts`, `cart_items`, `orders` e `order_items` aparecem à esquerda.

Use o HeidiSQL para visualizar produtos, pedidos, endereços e estoque enquanto navega na loja. O backend e o HeidiSQL usam o **mesmo** banco MySQL.

> **Arquivo SQL para o HeidiSQL:** em `database/heidi-integration.sql` está um script seguro e idempotente (sem `DROP`) que cria o banco, as 8 tabelas, os dados base e a tabela de endereços. No HeidiSQL, use **Ferramentas > Executar arquivo SQL...**. Ele pode ser executado quantas vezes quiser e **não apaga** os 62 produtos nem o pedido `#3`. Para ambientes limpos, `database/schema.sql` + `database/seed.sql` recriam tudo do zero (via `npm run db:setup`).

### Banco profissionalizado

O schema foi documentado e reforçado direto no MySQL, e o HeidiSQL mostra essa informação:

- **Comentários** nas 8 tabelas e em todas as colunas (visíveis no eclipse de colunas e no DDL).
- **6 CHECK constraints**: preço e estoque dos produtos, quantidade do carrinho, total do pedido, quantidade e preço dos itens do pedido.
- **Índices de performance**: `idx_products_active_created`, `idx_orders_created` e `idx_orders_status` (além dos índices de FK já existentes).
- **Auditoria**: `users.updated_at`, `carts.created_at` e `cart_items.created_at`.
- **Integridade validada**: 0 violações nas novas regras; pedido de teste `#3` preservado.
- Antes de qualquer `ALTER TABLE`, foi criado o backup completo `backup-hype-antes-profissionalizar.sql`.

Detalhes em `docs/BANCO-PROFISSIONAL.md`. O arquivo `database/schema.sql` já reflete esse estado (use-o apenas em ambiente limpo, pois ele recria as tabelas).

## Observações

- A logo oficial (`logo-oficial.jpg`) foi recortada para mostrar **somente o lobo** (sem o texto "HYPE STYLE / ORIGINAL STREETWEAR") e é usada em todo o projeto. O original está em `C:\Users\USER\AppData\Local\Temp\opencode\backup-logo`.
- As 62 peças usam **fotos reais de streetwear** em JPG, uma imagem diferente por produto, baixadas da **Wikimedia Commons** (licenças livres), salvas em `web/public/assets/produtos/` (e nas pastas legadas `web/public/produtos/` e `frontend/assets/produtos/`). Caminhos no banco: `/assets/produtos/<slug>.jpg`. Sem IA e sem SVG. Título, autor, licença e fonte de cada foto estão em `docs/ATRIBUICAO-IMAGENS.md`.
- Os 7 tênis usam **modelos reais da Nike** (Air Force 1 '07, Air Max 90, Air Jordan 1, Dunk Low, Air Max Plus, Air Max 97 e Zoom Pegasus 38), com fotos licenciadas desses modelos. Atribuição na seção "Tênis Nike" de `docs/ATRIBUICAO-IMAGENS.md`.
- **28 produtos de marca** no catálogo: Nike (11), Adidas (6), Puma (6) e Lacoste (5), com fotos dos modelos mais populares baixadas das **lojas oficiais** (imgnike-a.akamaihd.net, assets.adidas.com, images.puma.com e imagesa1.lacoste.com). Exemplos: Nike Air Force 1/Dunk Low/Shox TL/Club Fleece, Adidas Samba OG/Superstar/Streettalk, Puma Suede Forever/Clyde Premium, Lacoste Polo L.12.12/Jaqueta Harrington. O produto `Nike Moletom Club Fleece` (id 37) teve nome, descrição e foto ajustados. Uso restrito ao protótipo local do TCC. Fontes em `docs/ATRIBUICAO-IMAGENS.md` (seção "Modelos mais populares — fotos oficiais das marcas"). Backups: `backup-hype-antes-oficiais.sql` e `backup-hype-antes-moletom37.sql`.
- React Native Web + TypeScript: os componentes vêm de `react-native` e são convertidos para o navegador pelo alias `react-native-web` no Vite.
- Para apresentar o TCC, use a conta admin para demonstrar o painel e a conta cliente para demonstrar a compra completa.
