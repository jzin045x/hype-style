import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { pool, query } from './db.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const databaseDir = path.resolve(currentDir, '../../database');
const schema = fs.readFileSync(path.join(databaseDir, 'schema.sql'), 'utf8');
const seed = fs.readFileSync(path.join(databaseDir, 'seed.sql'), 'utf8');

const dbConfig = {
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  multipleStatements: true,
};

/**
 * Remove CREATE DATABASE/USE dos arquivos SQL. O alvo é sempre o banco definido
 * em DB_NAME: no Render o usuario nao tem permissao para criar databases e o
 * nome do banco é diferente de `hype_style`.
 */
function semSelecaoDeBanco(sql: string): string {
  return sql
    .replace(/^\s*CREATE\s+DATABASE[\s\S]*?;\s*$/im, '')
    .replace(/^\s*USE\s+`?[\w-]+`?\s*;\s*$/gim, '');
}

async function main(): Promise<void> {
  // O schema usa CREATE TABLE IF NOT EXISTS: nenhuma tabela é derrubada.
  console.log('Preparando banco (nenhum dado existente é apagado)...');
  const bootstrap = mysql.createPool(dbConfig);
  await bootstrap.query(semSelecaoDeBanco(schema));
  await bootstrap.end();

  const categorias = await query<{ total: number }[]>('SELECT COUNT(*) AS total FROM categories');
  if (Number(categorias[0]?.total ?? 0) === 0) {
    console.log('Inserindo dados iniciais...');
    await pool.query(semSelecaoDeBanco(seed));
  } else {
    console.log('Dados iniciais já presentes; nada foi inserido.');
  }

  if (!config.adminPassword) {
    throw new Error('Defina ADMIN_PASSWORD no .env antes de executar db:setup.');
  }
  const adminHash = await bcrypt.hash(config.adminPassword, 10);
  // INSERT IGNORE preserva a senha do administrador já cadastrado.
  await pool.query(
    `INSERT IGNORE INTO users (name, email, password_hash, role)
     VALUES ('Admin HYPE', 'admin@hypestyle.com', :hash, 'admin')`,
    { hash: adminHash },
  );

  console.log('✅ Banco pronto! A senha do administrador não é exibida.');
  await pool.end();
}

main().catch((error) => {
  console.error('Erro na preparação do banco:', error);
  process.exit(1);
});
