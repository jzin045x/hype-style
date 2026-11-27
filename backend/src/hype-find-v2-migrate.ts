/**
 * Migração aditiva HYPE FIND v2.
 * Cria estrutura para imagem privada, Meu Catálogo, eventos/métricas e contratos externos.
 * Idempotente e sem apagar dados existentes.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { pool, query } from './db.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const storagePadrao = path.resolve(currentDir, '../../private/hype-find');

async function colunaExiste(tabela: string, coluna: string): Promise<boolean> {
  const linhas = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tabela AND COLUMN_NAME = :coluna`,
    { tabela, coluna },
  );
  return Number(linhas[0]?.total ?? 0) > 0;
}

async function garantirColuna(tabela: string, coluna: string, definicao: string): Promise<void> {
  if (!(await colunaExiste(tabela, coluna))) {
    await query(`ALTER TABLE \`${tabela}\` ADD COLUMN ${coluna} ${definicao}`);
    console.log(`  + ${tabela}.${coluna}`);
  }
}

export async function garantirTabelasHypeFindV2(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_searches (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      termo VARCHAR(120) NULL,
      cor VARCHAR(24) NULL,
      grupo VARCHAR(16) NULL,
      foto_hash CHAR(64) NULL,
      resultados_json TEXT NOT NULL,
      total INT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_hype_find_usuario (user_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await garantirColuna('hype_find_searches', 'grupo', "VARCHAR(16) NULL AFTER cor");
  await garantirColuna('hype_find_searches', 'source_type', "VARCHAR(20) NOT NULL DEFAULT 'upload' AFTER grupo");
  await garantirColuna('hype_find_searches', 'image_asset_id', 'BIGINT UNSIGNED NULL AFTER foto_hash');
  await garantirColuna('hype_find_searches', 'analysis_json', 'MEDIUMTEXT NULL AFTER resultados_json');
  await garantirColuna('hype_find_searches', 'analysis_status', "VARCHAR(20) NOT NULL DEFAULT 'partial' AFTER analysis_json");
  await garantirColuna('hype_find_searches', 'analysis_provider', "VARCHAR(40) NOT NULL DEFAULT 'local_heuristic' AFTER analysis_status");
  await garantirColuna('hype_find_searches', 'external_status', "VARCHAR(30) NOT NULL DEFAULT 'sem_integracao' AFTER analysis_provider");
  await garantirColuna('hype_find_searches', 'external_error_code', 'VARCHAR(60) NULL AFTER external_status');
  await garantirColuna('hype_find_searches', 'duration_ms', 'INT UNSIGNED NULL AFTER external_error_code');
  await garantirColuna('hype_find_searches', 'ip_hash', 'CHAR(64) NULL AFTER duration_ms');

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_settings (
      chave VARCHAR(60) NOT NULL,
      valor TEXT NULL,
      atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (chave)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_images (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      storage_key VARCHAR(255) NOT NULL,
      original_name VARCHAR(180) NULL,
      mime_type VARCHAR(40) NOT NULL,
      size_bytes INT UNSIGNED NOT NULL,
      sha256 CHAR(64) NOT NULL,
      width SMALLINT UNSIGNED NULL,
      height SMALLINT UNSIGNED NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME NULL,
      deleted_at DATETIME NULL,
      deleted_reason VARCHAR(40) NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uq_hfi_storage (storage_key),
      KEY idx_hfi_user_created (user_id, created_at),
      KEY idx_hfi_expires (expires_at),
      KEY idx_hfi_sha (user_id, sha256)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_catalogs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      name VARCHAR(80) NOT NULL,
      color VARCHAR(24) NULL,
      is_default TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_hfc_user_name (user_id, name),
      KEY idx_hfc_user_updated (user_id, updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_saved_items (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      catalog_id BIGINT UNSIGNED NOT NULL,
      search_id BIGINT UNSIGNED NULL,
      image_asset_id BIGINT UNSIGNED NULL,
      product_id INT UNSIGNED NULL,
      external_result_id BIGINT UNSIGNED NULL,
      item_type VARCHAR(30) NOT NULL,
      title VARCHAR(160) NOT NULL,
      image_url VARCHAR(500) NULL,
      price DECIMAL(10,2) NULL,
      currency CHAR(3) NOT NULL DEFAULT 'BRL',
      store_name VARCHAR(120) NULL,
      product_url VARCHAR(700) NULL,
      availability VARCHAR(40) NULL,
      similarity DECIMAL(5,2) NULL,
      metadata_json MEDIUMTEXT NULL,
      is_favorite TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_hfsi_user_catalog (user_id, catalog_id, created_at),
      KEY idx_hfsi_user_fav (user_id, is_favorite, updated_at),
      KEY idx_hfsi_product (product_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_external_results (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      search_id BIGINT UNSIGNED NOT NULL,
      provider VARCHAR(40) NOT NULL,
      external_id VARCHAR(120) NULL,
      name VARCHAR(180) NOT NULL,
      image_url VARCHAR(700) NULL,
      store_name VARCHAR(120) NULL,
      price DECIMAL(10,2) NULL,
      currency CHAR(3) NOT NULL DEFAULT 'BRL',
      product_url VARCHAR(700) NULL,
      availability VARCHAR(40) NULL,
      similarity DECIMAL(5,2) NULL,
      raw_status VARCHAR(30) NOT NULL DEFAULT 'sem_integracao',
      payload_json MEDIUMTEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_hfer_search (search_id),
      KEY idx_hfer_provider (provider, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_integration_configs (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      provider VARCHAR(40) NOT NULL,
      enabled TINYINT(1) NOT NULL DEFAULT 0,
      mode VARCHAR(20) NOT NULL DEFAULT 'disabled',
      base_url VARCHAR(255) NULL,
      timeout_ms INT NOT NULL DEFAULT 8000,
      monthly_budget_cents INT UNSIGNED NULL,
      cost_per_call_cents INT UNSIGNED NULL,
      config_json TEXT NULL,
      secret_ref VARCHAR(120) NULL,
      updated_by INT UNSIGNED NULL,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_hfic_provider (provider)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_events (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NULL,
      search_id BIGINT UNSIGNED NULL,
      event_type VARCHAR(40) NOT NULL,
      level VARCHAR(10) NOT NULL DEFAULT 'info',
      code VARCHAR(60) NULL,
      message_safe VARCHAR(255) NULL,
      meta_json TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_hfe_created (created_at),
      KEY idx_hfe_type_created (event_type, created_at),
      KEY idx_hfe_user (user_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    INSERT IGNORE INTO hype_find_settings (chave, valor) VALUES
      ('external_sources', ''),
      ('external_status', 'sem_integracao'),
      ('max_buscas_por_minuto', '10'),
      ('image_ttl_days', :ttl),
      ('image_max_mb', :maxMb)
  `, { ttl: String(config.hypeFind.imageTtlDays), maxMb: String(config.hypeFind.imageMaxMb) });

  await query(`
    INSERT IGNORE INTO hype_find_integration_configs (provider, enabled, mode, secret_ref)
    VALUES ('external_search', 0, 'disabled', NULL)
  `);

  const storageDir = config.hypeFind.storageDir || storagePadrao;
  await fs.mkdir(storageDir, { recursive: true });
}

async function main(): Promise<void> {
  console.log('Aplicando migração HYPE FIND v2...');
  await garantirTabelasHypeFindV2();
  console.log('Migração HYPE FIND v2 concluída.');
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  main()
    .catch((error: unknown) => {
      console.error('Falha na migração HYPE FIND v2:', error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}