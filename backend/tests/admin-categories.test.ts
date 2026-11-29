import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-categorias';
process.env.ADMIN_EMAILS ??= 'admin@example.test';

const { pool } = await import('../src/db.js');
const { signToken } = await import('../src/middleware/auth.js');

type Call = { sql: string; params: unknown };
let calls: Call[] = [];
let productsCount = 0;
let couponCount = 0;
let categoryExists = true;
let visible = false;

const executeOriginal = pool.execute;
const getConnectionOriginal = pool.getConnection;

before(() => {
  (pool as unknown as { execute: (...args: unknown[]) => Promise<unknown> }).execute = async (sql: string, params: unknown) => {
    calls.push({ sql, params });
    if (sql.includes('FROM categories WHERE slug') && sql.includes('LIMIT')) {
      const valores = params as { slug?: string };
      return valores.slug === 'nike' ? [[{ id: 7 }], undefined] : [[], undefined];
    }
    if (sql.includes('INSERT INTO categories')) return [{ insertId: 9, affectedRows: 1 }, undefined];
    return [[], undefined];
  };
  (pool as unknown as { getConnection: () => Promise<unknown> }).getConnection = async () => {
    const sqls: string[] = [];
    return {
      async beginTransaction() { sqls.push('BEGIN'); },
      async execute(sql: string, params: unknown) {
        calls.push({ sql, params });
        if (sql.includes('FROM categories WHERE id = :id')) return [[categoryExists ? { id: 7 } : null], undefined];
        if (sql.includes('COUNT(*) AS total FROM products')) return [[{ total: productsCount }], undefined];
        if (sql.includes('FROM coupons')) return [[{ total: couponCount }], undefined];
        if (sql.includes('UPDATE products')) return [{ affectedRows: productsCount }, undefined];
        if (sql.includes('DELETE FROM categories')) return [{ affectedRows: 1 }, undefined];
        if (sql.includes('INSERT INTO categories')) return [{ insertId: 9, affectedRows: 1 }, undefined];
        return [[], undefined];
      },
      async commit() { sqls.push('COMMIT'); visible = true; },
      async rollback() { sqls.push('ROLLBACK'); },
      release() { sqls.push('RELEASE'); },
      _sqls: sqls,
    };
  };
});

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
  (pool as unknown as { getConnection: unknown }).getConnection = getConnectionOriginal;
});

function reset() {
  calls = [];
  productsCount = 0;
  couponCount = 0;
  categoryExists = true;
  visible = false;
}

async function servidor() {
  const { adminCategoriesRouter } = await import('../src/routes/admin-categories.js');
  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminCategoriesRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const endereco = server.address();
  assert.ok(endereco && typeof endereco !== 'string');
  return { base: `http://127.0.0.1:${endereco.port}`, server };
}

const adminToken = () => signToken({ id: 1, role: 'admin', email: 'admin@example.test' });
const customerToken = () => signToken({ id: 2, role: 'customer', email: 'cliente@example.test' });

test('categorias: POST duplicado responde 409 sem INSERT', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/categories`, {
    method: 'POST',
    headers: { authorization: `Bearer ${adminToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Nike' }),
  });
  const corpo = await resposta.json() as { error?: string };

  assert.equal(resposta.status, 409);
  assert.ok(corpo.error);
  assert.equal(calls.some((c) => c.sql.startsWith('INSERT INTO categories')), false);
});

test('categorias: POST valido cria slug com 201', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/categories`, {
    method: 'POST',
    headers: { authorization: `Bearer ${adminToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Nova Categoria' }),
  });
  const corpo = await resposta.json() as { id?: number; slug?: string };

  assert.equal(resposta.status, 201);
  assert.equal(corpo.id, 9);
  assert.equal(corpo.slug, 'nova-categoria');
});

test('categorias: DELETE sem produtos responde 200', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/categories/7`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${adminToken()}` },
  });

  assert.equal(resposta.status, 200);
  assert.equal(visible, true);
});

test('categorias: DELETE com produtos reatribui e exclui no mesmo commit', async (t) => {
  reset();
  productsCount = 3;
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/categories/7`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${adminToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ targetCategoryId: 4 }),
  });

  assert.equal(resposta.status, 200);
  assert.equal(visible, true);
  const update = calls.find((c) => c.sql.includes('UPDATE products'));
  const del = calls.find((c) => c.sql.includes('DELETE FROM categories'));
  assert.ok(update, 'UPDATE products executado');
  assert.ok(del, 'DELETE categories executado');
  assert.equal((update?.params as { target?: number }).target, 4);
});

test('categorias: DELETE com produtos sem alvo faz rollback', async (t) => {
  reset();
  productsCount = 3;
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/categories/7`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${adminToken()}` },
  });
  const corpo = await resposta.json() as { error?: string };

  assert.equal(resposta.status, 409);
  assert.ok(corpo.error);
  assert.equal(visible, false);
  assert.equal(calls.some((c) => c.sql.includes('UPDATE products')), false);
  assert.equal(calls.some((c) => c.sql.includes('DELETE FROM categories')), false);
});

test('categorias: DELETE referenciada por cupom responde 409 sem apagar', async (t) => {
  reset();
  couponCount = 1;
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/categories/7`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${adminToken()}` },
  });

  assert.equal(resposta.status, 409);
  assert.equal(visible, false);
  assert.equal(calls.some((c) => c.sql.includes('DELETE FROM categories')), false);
  const consultaCupom = calls.find((c) => c.sql.includes('FROM coupons'));
  assert.ok(consultaCupom);
  assert.match(consultaCupom!.sql, /:idNum/);
  assert.equal((consultaCupom!.params as { idNum?: unknown }).idNum, 7);
});

test('categorias: rotas admin exigem admin autorizado', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const semToken = await fetch(`${base}/api/admin/categories`);
  const cliente = await fetch(`${base}/api/admin/categories`, {
    headers: { authorization: `Bearer ${customerToken()}` },
  });

  assert.equal(semToken.status, 401);
  assert.equal(cliente.status, 403);
});
