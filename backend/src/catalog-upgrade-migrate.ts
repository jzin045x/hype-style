/** Roda com: npm run db:catalog-upgrade */
import { pool } from './db.js';
import { garantirSchemaCatalogo } from './catalog-upgrade-schema.js';

console.log('Aplicando migração aditiva de catálogo e cupons...');
try {
  await garantirSchemaCatalogo();
  console.log('✅ Migração de catálogo aplicada.');
} catch (error) {
  console.error('Erro na migração de catálogo:', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
