-- ============================================
-- HYPE STYLE - migracao NON DESTRUTIVA: tabela de enderecos
-- Pode ser executada quantas vezes for preciso no HeidiSQL.
-- NAO usa DROP e NAO apaga nenhum produto, pedido ou usuario.
-- ============================================

USE hype_style;

-- 1) Tabela de enderecos dos usuarios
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

-- 2) Coluna de ligacao em orders (so se ainda nao existir)
SET @coluna_existe = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hype_style' AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'address_id'
);
SET @sql = IF(@coluna_existe = 0,
  'ALTER TABLE orders ADD COLUMN address_id INT UNSIGNED NULL COMMENT ''Endereco do pedido (FK)'' AFTER shipping_zip, ADD INDEX idx_orders_address (address_id), ADD CONSTRAINT fk_orders_address FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL',
  'SELECT ''orders.address_id ja existe'' AS aviso'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3) Aproveita enderecos que ja estavam dentro dos pedidos antigos (sem apagar nada)
INSERT INTO addresses (user_id, label, recipient, street, city, zip, created_at)
SELECT o.user_id, 'Entrega', o.customer_name, o.shipping_address, o.shipping_city, o.shipping_zip, o.created_at
FROM orders o
WHERE NOT EXISTS (
  SELECT 1 FROM addresses a
  WHERE a.user_id = o.user_id
    AND a.street = o.shipping_address
    AND a.city = o.shipping_city
    AND a.zip = o.shipping_zip
);

UPDATE orders o
JOIN addresses a
  ON a.user_id = o.user_id
 AND a.street = o.shipping_address
 AND a.city = o.shipping_city
 AND a.zip = o.shipping_zip
SET o.address_id = a.id
WHERE o.address_id IS NULL;

SELECT 'Enderecos migrados' AS etapa,
       (SELECT COUNT(*) FROM addresses) AS enderecos,
       (SELECT COUNT(*) FROM orders WHERE address_id IS NOT NULL) AS pedidos_com_endereco;
