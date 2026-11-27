-- ============================================================
-- HYPE STYLE — Migração para o IMPORTADOR AUTOMÁTICO DE PRODUTOS
-- ============================================================
-- Arquivo SEGURO e IDEMPOTENTE para executar no HeidiSQL.
-- Não usa DROP TABLE, não apaga produtos, não apaga categorias.
-- Produtos existentes continuam publicados e visíveis na loja.
-- ============================================================

USE hype_style;

-- ------------------------------------------------------------
-- 1. Novas colunas em products (somente se ainda não existirem)
-- ------------------------------------------------------------

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE products ADD COLUMN brand VARCHAR(80) NULL AFTER badge', 'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND COLUMN_NAME = 'brand');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE products ADD COLUMN sizes VARCHAR(255) NULL AFTER brand', 'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND COLUMN_NAME = 'sizes');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE products ADD COLUMN colors VARCHAR(255) NULL AFTER sizes', 'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND COLUMN_NAME = 'colors');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  "ALTER TABLE products ADD COLUMN status ENUM('draft','published') NOT NULL DEFAULT 'published' AFTER active", 'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND COLUMN_NAME = 'status');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE products ADD COLUMN import_batch INT UNSIGNED NULL AFTER status', 'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND COLUMN_NAME = 'import_batch');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Preço zero é necessário para rascunhos sem preço.
-- O CHECK antigo (price > 0) é substituído por price >= 0;
-- a obrigatoriedade de preço > 0 é validada na PUBLICACAO pela API.

SET @sql = (SELECT IF(COUNT(*) > 0, 'ALTER TABLE products DROP CHECK chk_products_price', 'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND CONSTRAINT_NAME = 'chk_products_price');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE products MODIFY COLUMN price DECIMAL(10,2) NOT NULL DEFAULT 0', 'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'price' AND COLUMN_DEFAULT IS NULL);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE products ADD CONSTRAINT chk_products_price_nonneg CHECK (price >= 0)', 'SELECT 1')
  FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'products' AND CONSTRAINT_NAME = 'chk_products_price_nonneg');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Garante que todo produto antigo permaneça publicado.
UPDATE products SET status = 'published' WHERE status IS NULL OR status = '';

-- ------------------------------------------------------------
-- 2. Fotos adicionais do produto
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_images (
  id         INT UNSIGNED AUTO_INCREMENT COMMENT 'Identificador da foto' PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL COMMENT 'Produto dono da foto (FK)',
  image_url  VARCHAR(255) NOT NULL COMMENT 'Caminho da foto adicional',
  position   INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Ordem de exibicao',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product_images_product (product_id, position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Fotos adicionais dos produtos importados';

-- ------------------------------------------------------------
-- 3. Lotes de importação (rastreabilidade)
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS import_batches (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source     VARCHAR(255) NOT NULL COMMENT 'Nome do ZIP ou quantidade de arquivos enviados',
  total      INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Quantidade de produtos criados no lote',
  created_by INT UNSIGNED NULL COMMENT 'Administrador que importou (FK)',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_import_batches_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Lotes de importacao automatica de produtos';

-- ------------------------------------------------------------
-- 4. Categorias pedidas (INSERT IGNORE = nunca duplica)
-- ------------------------------------------------------------

INSERT IGNORE INTO categories (name, slug) VALUES
  ('Nike', 'nike'),
  ('Adidas', 'adidas'),
  ('Puma', 'puma'),
  ('Lacoste', 'lacoste'),
  ('Compacta', 'compacta'),
  ('Camisetas', 'camisetas'),
  ('Calças', 'calcas'),
  ('Bermudas', 'bermudas'),
  ('Moletons', 'moletons'),
  ('Jaquetas', 'jaquetas'),
  ('Tênis', 'tenis'),
  ('Acessórios', 'acessorios'),
  ('Importados', 'importados');

-- ------------------------------------------------------------
-- 5. Verificação
-- ------------------------------------------------------------

SELECT
  (SELECT COUNT(*) FROM products) AS produtos,
  (SELECT COUNT(*) FROM products WHERE status = 'draft') AS rascunhos,
  (SELECT COUNT(*) FROM products WHERE status = 'published') AS publicados,
  (SELECT COUNT(*) FROM product_images) AS fotos_adicionais,
  (SELECT COUNT(*) FROM categories) AS categorias;
