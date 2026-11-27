# Banco de dados profissionalizado — HYPE STYLE

Este documento registra o estado atual do banco `hype_style` no MySQL 8.4/HeidiSQL.
As alterações foram aplicadas **sem apagar dados**, com backup completo antes de qualquer `ALTER TABLE`.

## Visão geral

| Item | Valor |
| --- | --- |
| Banco | `hype_style` |
| Engine | InnoDB em todas as 8 tabelas |
| Charset/Collation | `utf8mb4` / `utf8mb4_unicode_ci` |
| Usuário da aplicação | definido em `backend/.env` (não versionar) |
| Conexão HeidiSQL | `127.0.0.1:3306` |
| Backup antes da mudança | `backup-hype-antes-profissionalizar.sql` e `backup-hype-antes-integracao-final.sql` (na raiz de `hype-style`) |

## Tabelas

| Tabela | Finalidade | Comentário no HeidiSQL |
| --- | --- | --- |
| `users` | Clientes e administradores | Usuarios da loja: clientes e administradores |
| `addresses` | Endereços dos usuários | Enderecos cadastrados pelos usuarios |
| `categories` | Categorias do catálogo | Categorias do catalogo de produtos |
| `products` | Catálogo de produtos | Produtos do catalogo da loja |
| `carts` | Carrinhos | Carrinhos de compras dos usuarios |
| `cart_items` | Itens do carrinho | Itens adicionados ao carrinho |
| `orders` | Pedidos | Pedidos realizados pelos clientes |
| `order_items` | Itens dos pedidos | Itens de cada pedido (snapshot do produto no momento da compra) |

Todas as **8 tabelas** e **todas as colunas** possuem comentários. Isso faz o HeidiSQL exibir a
documentação diretamente no eclipse de colunas e no DDL da tabela.

### Endereços (adição da integração final)

A tabela `addresses` foi criada de forma não destrutiva em 18/11/2026 (`database/migration-addresses.sql`),
com `user_id` (FK para `users`), `recipient`, `street`, `city`, `zip`, `label`, `is_default` e auditoria.
O checkout (`POST /api/orders`) grava o endereço nela dentro da **mesma transação** do pedido e guarda
o vínculo em `orders.address_id` (FK com `ON DELETE SET NULL`). O endereço do pedido `#3` foi migrado
para a nova tabela sem alterar nenhuma coluna antiga de `orders`.

## Regras de integridade (CHECK)

| Tabela | Constraint | Regra |
| --- | --- | --- |
| `products` | `chk_products_price` | `price > 0` |
| `products` | `chk_products_stock` | `stock >= 0` |
| `cart_items` | `chk_cart_items_quantity` | `quantity > 0` |
| `orders` | `chk_orders_total` | `total >= 0` |
| `order_items` | `chk_order_items_quantity` | `quantity > 0` |
| `order_items` | `chk_order_items_price` | `unit_price >= 0` |

Validação após aplicação: **0 violações** nos dados atuais.

## Índices

### Já existentes
- `products`: `idx_products_category (category_id)`, `idx_products_featured (featured, active)`
- `orders`: `idx_orders_user (user_id)`
- `order_items`: `idx_order_items_order (order_id)`
- Chaves únicas: `users.email`, `categories.slug`, `products.slug`, `carts.user_id`, `cart_items (cart_id, product_id)`

### Adicionados na profissionalização
- `products`: `idx_products_active_created (active, created_at)` — acelera o catálogo filtrando ativos e ordenando por data
- `orders`: `idx_orders_created (created_at)` — acelera relatórios e listagem por período
- `orders`: `idx_orders_status (status)` — acelera filtros por situação do pedido

## Colunas de auditoria adicionadas

| Tabela | Coluna | Definição |
| --- | --- | --- |
| `users` | `updated_at` | `TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` |
| `carts` | `created_at` | `TIMESTAMP DEFAULT CURRENT_TIMESTAMP` |
| `cart_items` | `created_at` | `TIMESTAMP DEFAULT CURRENT_TIMESTAMP` |

Os INSERTs da API usam **colunas explícitas**, então as novas colunas com `DEFAULT` não quebraram
nenhuma rota (auth, carrinho, pedidos e admin).

## Validação final

- API: `GET /api/products` → 62 produtos; `GET /api/categories` → 7 categorias
- Login admin: OK (credencial definida apenas em `backend/.env`, via `ADMIN_PASSWORD`)
- Pedido de teste `#3`: mantido (`user_id 2`, `status pending`, `total 449.80`)
- Integridade: 62 produtos, 7 categorias, 3 usuários, 1 endereço, pedidos e itens íntegros
- `.env` obrigatório e validado por `backend/src/config.ts`; nenhuma credencial ou JWT secret ficou no código
- `database/heidi-integration.sql` executado **duas vezes** com sucesso (idempotente): 62 produtos e pedido `#3` preservados
- Fluxo completo testado (cadastro → login → carrinho → checkout com endereço → admin); registros de teste removidos e estoque restaurado

## Como reaplicar o schema em outro ambiente

O arquivo `database/schema.sql` já reflete o estado profissionalizado. Em uma máquina limpa:

```bash
mysql -u root -p --default-character-set=utf8mb4 < database/schema.sql
mysql -u root -p --default-character-set=utf8mb4 hype_style < database/seed.sql
```

Em um banco já populado, **não rode o schema.sql** (ele recria as tabelas). Use
`database/heidi-integration.sql` (seguro e idempotente — sem `DROP`) ou scripts incrementais
como `database/migration-addresses.sql`, sempre com `mysqldump` antes.
