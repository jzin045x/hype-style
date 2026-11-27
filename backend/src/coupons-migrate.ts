/**
 * Migração aditiva dos cupons avançados.
 * Roda com: npm run db:coupons
 *
 * Nada é apagado: a tabela é criada se não existir e as colunas novas são
 * adicionadas com valores neutros, preservando exatamente as regras antigas.
 */
import { pool, query } from './db.js';

async function colunaExiste(tabela: string, coluna: string): Promise<boolean> {
  const rows = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tabela AND COLUMN_NAME = :coluna`,
    { tabela, coluna },
  );
  return Number(rows[0]?.total ?? 0) > 0;
}

async function garantirColuna(coluna: string, definicao: string): Promise<void> {
  if (!(await colunaExiste('coupons', coluna))) {
    await query(`ALTER TABLE coupons ADD COLUMN ${coluna} ${definicao}`);
    console.log(`  + coupons.${coluna}`);
  }
}

async function main(): Promise<void> {
  console.log('Aplicando migração de cupons avançados...');

  // Banco novo: cria a tabela completa. Banco existente: CREATE ... IF NOT EXISTS não altera nada.
  await query(`
    CREATE TABLE IF NOT EXISTS coupons (
      code VARCHAR(30) NOT NULL,
      percent DECIMAL(5,2) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      min_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      max_discount DECIMAL(10,2) NULL,
      valid_from DATE NULL,
      valid_until DATE NULL,
      eligible_products TEXT NULL,
      eligible_categories TEXT NULL,
      usage_limit INT UNSIGNED NULL,
      used_count INT UNSIGNED NOT NULL DEFAULT 0,
      exclusive_customers TEXT NULL,
      stackable TINYINT(1) NOT NULL DEFAULT 0,
      conditions_text VARCHAR(255) NULL,
      PRIMARY KEY (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // NULL = sem teto / sem limite / todos os produtos / todos os clientes:
  // os quatro cupons existentes continuam com o comportamento de antes.
  await garantirColuna('min_value', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER active');
  await garantirColuna('max_discount', 'DECIMAL(10,2) NULL AFTER min_value');
  await garantirColuna('valid_from', 'DATE NULL AFTER max_discount');
  await garantirColuna('valid_until', 'DATE NULL AFTER valid_from');
  await garantirColuna('eligible_products', 'TEXT NULL AFTER valid_until');
  await garantirColuna('eligible_categories', 'TEXT NULL AFTER eligible_products');
  await garantirColuna('usage_limit', 'INT UNSIGNED NULL AFTER eligible_categories');
  await garantirColuna('used_count', 'INT UNSIGNED NOT NULL DEFAULT 0 AFTER usage_limit');
  await garantirColuna('exclusive_customers', 'TEXT NULL AFTER used_count');
  await garantirColuna('stackable', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER exclusive_customers');
  await garantirColuna('conditions_text', 'VARCHAR(255) NULL AFTER stackable');

  const cupons: Array<[string, number]> = [
    ['BEMVINDO10', 10], ['HYPE15', 15], ['HYPE40', 40], ['DOADOR35', 35], ['CARIDADE10', 10],
  ];
  for (const [code, percent] of cupons) {
    await query(
      'INSERT IGNORE INTO coupons (code, percent, active) VALUES (:code, :percent, 1)',
      { code, percent },
    );
  }

  await query(
    `UPDATE coupons SET conditions_text = :texto
     WHERE code = 'DOADOR35' AND (conditions_text IS NULL OR conditions_text = '')`,
    {
      texto: 'Reservado a doadores; exige caixinha marcada, numero e anexo da carteirinha (foto ou PDF). Nao acumula com outros cupons.',
    },
  );

  await query(
    `UPDATE coupons SET conditions_text = :texto
     WHERE code = 'CARIDADE10' AND (conditions_text IS NULL OR conditions_text = '')`,
    {
      texto: 'Cupom de caridade: 10% OFF para quem apoia instituicoes de caridade. Use o codigo no checkout. Nao acumula com outros cupons.',
    },
  );

  console.log('✅ Migração de cupons aplicada.');
  await pool.end();
}

main().catch((error) => {
  console.error('Erro na migração de cupons:', error);
  process.exit(1);
});
