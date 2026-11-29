import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-hype-find-admin';
process.env.ADMIN_EMAILS ??= 'admin@example.test';
process.env.HYPE_FIND_STORAGE_DIR ??= path.join(os.tmpdir(), 'hypestyle-hype-find-admin-test');

const { pool } = await import('../src/db.js');
const { adminRouter } = await import('../src/routes/admin.js');
const { signToken } = await import('../src/middleware/auth.js');

const executeOriginal = pool.execute;
let tabelasCriadas = false;

before(() => {
  (pool as unknown as { execute: (...args: unknown[]) => Promise<unknown> }).execute = async (sql: string) => {
    if (/CREATE TABLE IF NOT EXISTS hype_find_/.test(sql)) {
      tabelasCriadas = true;
      return [[], undefined];
    }
    if (/FROM information_schema\.COLUMNS/.test(sql)) return [[{ total: 1 }], undefined];
    if (/^\s*SELECT/i.test(sql) && /hype_find_/.test(sql) && !tabelasCriadas) {
      const erro = new Error("Table 'teste.hype_find_searches' doesn't exist") as Error & { code: string };
      erro.code = 'ER_NO_SUCH_TABLE';
      throw erro;
    }
    return [[], undefined];
  };
});

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
});

test('GET /api/admin/hype-find/stats cria tabelas v2 ausentes e responde 200', async (t) => {
  tabelasCriadas = false;
  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const endereco = server.address();
  assert.ok(endereco && typeof endereco !== 'string');
  const token = signToken({ id: 1, role: 'admin', email: 'admin@example.test' });

  const resposta = await fetch(`http://127.0.0.1:${endereco.port}/api/admin/hype-find/stats`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const corpo = await resposta.json() as { searches?: { total?: number }; error?: string };

  assert.equal(resposta.status, 200);
  assert.equal(corpo.searches?.total, 0);
});
