import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-site-config';
process.env.ADMIN_EMAILS ??= 'admin@example.test';

const { pool } = await import('../src/db.js');
const { siteConfigRouter, adminSiteConfigRouter } = await import('../src/routes/site-config.js');
const { signToken } = await import('../src/middleware/auth.js');

const executeOriginal = pool.execute;
let tabelaCriada = false;
let criacoes = 0;

before(() => {
  (pool as unknown as { execute: (...args: unknown[]) => Promise<unknown> }).execute = async (sql: string) => {
    if (sql.startsWith('CREATE TABLE IF NOT EXISTS site_config')) {
      tabelaCriada = true;
      criacoes++;
      return [[], undefined];
    }
    if (sql.includes('FROM site_config ') && !tabelaCriada) {
      const erro = new Error("Table 'teste.site_config' doesn't exist") as Error & { code: string };
      erro.code = 'ER_NO_SUCH_TABLE';
      throw erro;
    }
    if (sql.includes('FROM site_config_history')) return [[], undefined];
    return [[], undefined];
  };
});

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
});

async function servidor() {
  const app = express();
  app.use(express.json());
  app.use('/api', siteConfigRouter);
  app.use('/api/admin', adminSiteConfigRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const endereco = server.address();
  assert.ok(endereco && typeof endereco !== 'string');
  return { base: `http://127.0.0.1:${endereco.port}`, server };
}

test('GET /api/site-config cria tabela ausente e devolve configuração padrão', async (t) => {
  tabelaCriada = false;
  criacoes = 0;
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/site-config`);
  const corpo = await resposta.json() as { config?: { store?: { name?: string } }; error?: string };

  assert.equal(resposta.status, 200);
  assert.equal(corpo.config?.store?.name, 'HYPE STYLE');
  assert.equal(criacoes, 2);
});

test('GET /api/admin/site-config funciona com banco sem tabelas de configuração', async (t) => {
  tabelaCriada = false;
  criacoes = 0;
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const token = signToken({ id: 1, role: 'admin', email: 'admin@example.test' });

  const resposta = await fetch(`${base}/api/admin/site-config`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const corpo = await resposta.json() as { draft?: { store?: { name?: string } }; history?: unknown[]; error?: string };

  assert.equal(resposta.status, 200);
  assert.equal(corpo.draft?.store?.name, 'HYPE STYLE');
  assert.deepEqual(corpo.history, []);
});
