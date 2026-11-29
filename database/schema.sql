-- ============================================
-- HYPE STYLE - schema do banco de dados MySQL
-- Versao profissionalizada (comentarios, CHECKs, indices e auditoria)
-- ============================================

CREATE DATABASE IF NOT EXISTS hype_style
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hype_style;

-- Migração não destrutiva: as tabelas são criadas apenas se não existirem.
-- Nenhum DROP TABLE: produtos, pedidos, usuários e cupons existentes são preservados.

-- --------------------------------------------
-- Usuarios da loja: clientes e administradores
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico do usuario' PRIMARY KEY,
  name          VARCHAR(120) NOT NULL COMMENT 'Nome completo do usuario',
  email         VARCHAR(190) NOT NULL COMMENT 'E-mail usado para login (unico)' UNIQUE,
  password_hash VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt da senha',
  role          ENUM('customer', 'admin') NOT NULL DEFAULT 'customer' COMMENT 'Perfil de acesso: customer ou admin',
  is_elderly    TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Declaracao opcional: usuario idoso',
  is_disabled   TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Declaracao opcional: deficiente fisico',
  birth_date    DATE NULL COMMENT 'Data de nascimento usada apenas para verificar maioridade',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de criacao do registro',
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data da ultima atualizacao'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Usuarios da loja: clientes e administradores';

-- --------------------------------------------
-- Autorização do responsável por compras de menores de 18 anos
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS guardian_authorizations (
  id                  INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador da autorização' PRIMARY KEY,
  user_id             INT UNSIGNED NOT NULL COMMENT 'Menor que precisa da autorização (FK)',
  guardian_name       VARCHAR(120) NOT NULL COMMENT 'Nome completo do responsável informado no cadastro',
  guardian_email      VARCHAR(190) NOT NULL COMMENT 'E-mail do responsável informado no cadastro',
  guardian_cpf_hash   VARCHAR(64) NULL COMMENT 'HMAC do CPF do responsável; nunca o CPF em claro',
  guardian_cpf_last4  CHAR(4) NULL COMMENT 'Últimos quatro dígitos do CPF, quando informado',
  token_hash          VARCHAR(64) NOT NULL COMMENT 'HMAC do código de uso único; nunca o código em claro',
  status              ENUM('pending','confirmed','expired','revoked') NOT NULL DEFAULT 'pending' COMMENT 'Situação da autorização',
  expires_at          TIMESTAMP NOT NULL COMMENT 'Validade do código gerado localmente',
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data da solicitação',
  confirmed_at        TIMESTAMP NULL COMMENT 'Data da confirmação registrada neste dispositivo',
  CONSTRAINT fk_guardian_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_guardian_user (user_id),
  INDEX idx_guardian_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Autorizações locais de responsáveis para compras de menores';

-- --------------------------------------------
-- Enderecos cadastrados pelos usuarios
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS addresses (
  id         INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico do endereco' PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL COMMENT 'Usuario dono do endereco (FK)',
  label      VARCHAR(40)  NOT NULL DEFAULT 'Entrega' COMMENT 'Rotulo: Entrega, Casa, Trabalho...',
  recipient  VARCHAR(120) NOT NULL COMMENT 'Nome de quem recebe',
  street     VARCHAR(255) NOT NULL COMMENT 'Rua, numero e complemento',
  city       VARCHAR(120) NOT NULL COMMENT 'Cidade',
  zip        VARCHAR(20)  NOT NULL COMMENT 'CEP',
  is_default TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Endereco padrao do usuario',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de cadastro',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Ultima atualizacao',
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_addresses_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Enderecos cadastrados pelos usuarios';

-- --------------------------------------------
-- Categorias do catalogo de produtos
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico da categoria' PRIMARY KEY,
  name       VARCHAR(100) NOT NULL COMMENT 'Nome exibido da categoria',
  slug       VARCHAR(120) NOT NULL COMMENT 'Slug unico usado nas URLs' UNIQUE,
  active     TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Indica se a categoria aparece no catalogo',
  sort_order INT NOT NULL DEFAULT 0 COMMENT 'Ordem de exibicao das categorias',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de criacao'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Categorias do catalogo de produtos';

-- --------------------------------------------
-- Produtos do catalogo da loja
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id          INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico do produto' PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL COMMENT 'Categoria do produto (FK)',
  name        VARCHAR(160) NOT NULL COMMENT 'Nome comercial do produto',
  slug        VARCHAR(200) NOT NULL COMMENT 'Slug unico usado nas URLs e imagens' UNIQUE,
  description TEXT NOT NULL COMMENT 'Descricao detalhada exibida no catalogo',
  price       DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'Preco de venda (0 em rascunhos sem preco)',
  promo_price DECIMAL(10,2) NULL COMMENT 'Preco promocional exibido quando menor que o preco',
  stock       INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Quantidade disponivel em estoque',
  image_url   VARCHAR(255) NOT NULL DEFAULT '' COMMENT 'Caminho da foto do produto',
  badge       VARCHAR(40) DEFAULT NULL COMMENT 'Selo opcional (NOVO, OFERTA, etc.)',
  brand       VARCHAR(80) DEFAULT NULL COMMENT 'Marca identificada no nome do arquivo',
  sizes       VARCHAR(255) DEFAULT NULL COMMENT 'Tamanhos informados no review',
  colors      VARCHAR(255) DEFAULT NULL COMMENT 'Cores informadas no review',
  variants_json TEXT NULL COMMENT 'Variantes estruturadas (tamanho, cor e estoque)',
  featured    TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Indica se e destaque na home',
  sort_order  INT NOT NULL DEFAULT 0 COMMENT 'Ordem manual no catalogo',
  active      TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Indica se esta visivel no catalogo',
  status      ENUM('draft','published') NOT NULL DEFAULT 'published' COMMENT 'Rascunho ou publicado',
  import_batch INT UNSIGNED DEFAULT NULL COMMENT 'Lote de importacao de origem',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de cadastro',
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data da ultima atualizacao',
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT chk_products_stock CHECK (stock >= 0),
  INDEX idx_products_category (category_id),
  INDEX idx_products_featured (featured, active),
  INDEX idx_products_active_created (active, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Produtos do catalogo da loja';

-- --------------------------------------------
-- Fotos adicionais dos produtos importados
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS product_images (
  id         INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador da foto' PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL COMMENT 'Produto dono da foto (FK)',
  image_url  VARCHAR(255) NOT NULL COMMENT 'Caminho da foto adicional',
  position   INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Ordem de exibicao',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product_images_product (product_id, position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Fotos adicionais dos produtos';

-- --------------------------------------------
-- Lotes de importacao automatica
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS import_batches (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source     VARCHAR(255) NOT NULL COMMENT 'Nome do ZIP ou arquivos enviados',
  total      INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Quantidade de produtos criados',
  created_by INT UNSIGNED NULL COMMENT 'Administrador que importou (FK)',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_import_batches_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Lotes de importacao de produtos';

-- --------------------------------------------
-- Carrinhos de compras dos usuarios
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS carts (
  id         INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico do carrinho' PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL COMMENT 'Dono do carrinho (FK)' UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data de criacao do carrinho',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data da ultima alteracao',
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Carrinhos de compras dos usuarios';

-- --------------------------------------------
-- Itens adicionados ao carrinho
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS cart_items (
  id         INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico do item' PRIMARY KEY,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data em que o item foi adicionado',
  cart_id    INT UNSIGNED NOT NULL COMMENT 'Carrinho do item (FK)',
  product_id INT UNSIGNED NOT NULL COMMENT 'Produto do item (FK)',
  quantity   INT UNSIGNED NOT NULL COMMENT 'Quantidade desejada',
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT chk_cart_items_quantity CHECK (quantity > 0),
  UNIQUE KEY uq_cart_product (cart_id, product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Itens adicionados ao carrinho';

-- --------------------------------------------
-- Pedidos realizados pelos clientes
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id               INT UNSIGNED AUTO_INCREMENT COMMENT 'Numero do pedido' PRIMARY KEY,
  user_id          INT UNSIGNED NOT NULL COMMENT 'Cliente que fez o pedido (FK)',
  total            DECIMAL(10,2) NOT NULL COMMENT 'Valor total do pedido em reais',
  status           ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending' COMMENT 'Situacao do pedido',
  customer_name    VARCHAR(120) NOT NULL COMMENT 'Nome do destinatario',
  customer_email   VARCHAR(190) NOT NULL COMMENT 'E-mail de contato do pedido',
  shipping_address VARCHAR(255) NOT NULL COMMENT 'Endereco de entrega',
  shipping_city    VARCHAR(120) NOT NULL COMMENT 'Cidade de entrega',
  shipping_zip     VARCHAR(20) NOT NULL COMMENT 'CEP de entrega',
  address_id       INT UNSIGNED NULL COMMENT 'Endereco do pedido (FK)',
  guardian_authorization_id INT UNSIGNED NULL COMMENT 'Autorização confirmada do responsável, quando aplicável (FK)',
  payment_method   ENUM('pix', 'credit_card', 'debit_card') NOT NULL DEFAULT 'pix' COMMENT 'Forma de pagamento',
  discount         DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Valor do desconto aplicado',
  coupon           VARCHAR(30) NULL COMMENT 'Cupom aplicado (DOADOR35 para doadores)',
  donor_card       VARCHAR(80) NULL COMMENT 'Numero da carteirinha do doador',
  donor_proof      MEDIUMTEXT NULL COMMENT 'Comprovante da carteirinha em data URL (foto ou PDF)',
  donor_proof_name VARCHAR(180) NULL COMMENT 'Nome do arquivo do comprovante',
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data do pedido',
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data da ultima mudanca de status',
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_orders_address FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL,
  CONSTRAINT fk_orders_guardian FOREIGN KEY (guardian_authorization_id) REFERENCES guardian_authorizations(id) ON DELETE SET NULL,
  CONSTRAINT chk_orders_total CHECK (total >= 0),
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_address (address_id),
  INDEX idx_orders_guardian (guardian_authorization_id),
  INDEX idx_orders_created (created_at),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pedidos realizados pelos clientes';

-- --------------------------------------------
-- Itens de cada pedido (snapshot do produto no momento da compra)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id           INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador unico do item do pedido' PRIMARY KEY,
  order_id     INT UNSIGNED NOT NULL COMMENT 'Pedido do item (FK)',
  product_id   INT UNSIGNED NOT NULL COMMENT 'Produto comprado (FK)',
  product_name VARCHAR(160) NOT NULL COMMENT 'Nome do produto no momento da compra',
  unit_price   DECIMAL(10,2) NOT NULL COMMENT 'Preco unitario no momento da compra',
  quantity     INT UNSIGNED NOT NULL COMMENT 'Quantidade comprada',
  size         VARCHAR(10) NULL COMMENT 'Tamanho escolhido na compra direta (P, M, G, ...)',
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  CONSTRAINT chk_order_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_order_items_price CHECK (unit_price >= 0),
  INDEX idx_order_items_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Itens de cada pedido (snapshot do produto no momento da compra)';

-- --------------------------------------------
-- Conteúdo customizável pelo painel administrativo
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS site_content (
  content_key VARCHAR(80) NOT NULL COMMENT 'Chave do texto (ex.: home.heroText)' PRIMARY KEY,
  value       TEXT NOT NULL COMMENT 'Texto substituto definido pelo admin',
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Ultima edicao'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Textos do site editaveis no painel admin';

CREATE TABLE IF NOT EXISTS site_assets (
  slot       VARCHAR(40) NOT NULL COMMENT 'Slot: logo, categorias-lobo ou marcas-lobo' PRIMARY KEY,
  image_url  VARCHAR(255) NULL COMMENT 'URL da imagem enviada pelo admin (vazio = original)',
  pos_x      INT NOT NULL DEFAULT 50 COMMENT 'Posicao horizontal em porcentagem apos arrastar',
  pos_y      INT NOT NULL DEFAULT 50 COMMENT 'Posicao vertical em porcentagem apos arrastar',
  width_pct  INT NOT NULL DEFAULT 40 COMMENT 'Largura em porcentagem do container',
  positioned TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Indica que o admin ja arrastou este slot',
  visible    TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Slot visivel na loja',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Ultima edicao'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Logos e imagens customizadas pelo painel admin';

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Banners administraveis pelo painel';
