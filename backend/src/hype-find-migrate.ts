/**
 * Migração aditiva do HYPE FIND.
 * Roda com: npm run db:hype-find (ou npm run db:migrate)
 *
 * Cria tabelas novas e configurações iniciais. Nada é apagado ou alterado
 * em tabelas existentes. A foto do usuário nunca é salva: apenas seu hash.
 */
import { pool, query } from './db.js';

async function colunaExiste(tabela: string, coluna: string): Promise<boolean> {
  const linhas = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tabela AND COLUMN_NAME = :coluna`,
    { tabela, coluna },
  );
  return Number(linhas[0]?.total ?? 0) > 0;
}

async function garantirColuna(coluna: string, definicao: string): Promise<void> {
  if (!(await colunaExiste('hype_find_searches', coluna))) {
    await query(`ALTER TABLE hype_find_searches ADD COLUMN ${coluna} ${definicao}`);
    console.log(`  + hype_find_searches.${coluna}`);
  }
}

async function main(): Promise<void> {
  console.log('Aplicando migração do HYPE FIND...');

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
  console.log('  + hype_find_searches');
  await garantirColuna('grupo', "VARCHAR(16) NULL AFTER cor");

  await query(`
    CREATE TABLE IF NOT EXISTS hype_find_settings (
      chave VARCHAR(60) NOT NULL,
      valor TEXT NULL,
      atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (chave)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  console.log('  + hype_find_settings');

  await query(`
    INSERT IGNORE INTO hype_find_settings (chave, valor) VALUES
      ('external_sources', ''),
      ('external_status', 'sem_integracao'),
      ('max_buscas_por_minuto', '10')
  `);
  console.log('  + configurações iniciais (sem integração externa)');
  console.log('Migração do HYPE FIND concluída.');
}

main()
  .catch((error: unknown) => {
    console.error('Falha na migração do HYPE FIND:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
