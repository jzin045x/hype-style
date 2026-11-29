/** Schema aditivo da evolução final do catálogo/cupons. Nada é removido ou modificado. */
import { query } from './db.js';

async function colunaExiste(tabela: string, coluna: string): Promise<boolean> {
  const rows = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tabela AND COLUMN_NAME = :coluna`,
    { tabela, coluna },
  );
  return Number(rows[0]?.total ?? 0) > 0;
}

async function garantirColuna(tabela: string, coluna: string, definicao: string): Promise<void> {
  if (!(await colunaExiste(tabela, coluna))) {
    await query(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${definicao}`);
    console.log(`  + ${tabela}.${coluna}`);
  }
}

/** Única fonte das colunas aditivas: nenhuma definição pode remover ou alterar dados. */
export const COLUNAS_ADITIVAS = [
  { tabela: 'products', coluna: 'promo_price', definicao: 'DECIMAL(10,2) NULL AFTER price' },
  { tabela: 'products', coluna: 'sort_order', definicao: 'INT NOT NULL DEFAULT 0 AFTER featured' },
  { tabela: 'products', coluna: 'variants_json', definicao: 'TEXT NULL AFTER colors' },
  { tabela: 'categories', coluna: 'active', definicao: 'TINYINT(1) NOT NULL DEFAULT 1' },
  { tabela: 'categories', coluna: 'sort_order', definicao: 'INT NOT NULL DEFAULT 0' },
  { tabela: 'coupons', coluna: 'discount_type', definicao: "VARCHAR(10) NOT NULL DEFAULT 'percent' AFTER percent" },
  { tabela: 'coupons', coluna: 'fixed_value', definicao: 'DECIMAL(10,2) NULL AFTER discount_type' },
] as const;

let promessaDeSchema: Promise<void> | null = null;

export function garantirSchemaCatalogo(): Promise<void> {
  if (!promessaDeSchema) {
    promessaDeSchema = (async () => {
      for (const { tabela, coluna, definicao } of COLUNAS_ADITIVAS) {
        await garantirColuna(tabela, coluna, definicao);
      }
    })().catch((error) => {
      promessaDeSchema = null;
      throw error;
    });
  }
  return promessaDeSchema;
}
