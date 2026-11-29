import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-banners';
process.env.ADMIN_EMAILS ??= 'admin@example.test';

const { pool } = await import('../src/db.js');
const { signToken } = await import('../src/middleware/auth.js');

type Call = { sql: string; params: unknown };
let calls: Call[] = [];
let inexistente = false;

const executeOriginal = pool.execute;

before(() => {
  (pool as unknown as { execute: (...args: unknown[]) => Promise<unknown> }).execute = async (sql: string, params: unknown) => {
    calls.push({ sql, params });
    if (sql.includes('FROM banners') && sql.startsWith('SELECT')) {
      if (inexistente) return [[], undefined];
      return [[{
        id: 5, slot: 'home', title: 'DROP', subtitle: 'Exclusivo', image_url: '', link_to: '/catalogo',
        active: 1, starts_at: null, ends_at: null, sort_order: 0,
      }], undefined];
    }
    if (sql.startsWith('INSERT INTO banners')) return [{ insertId: 11, affectedRows: 1 }, undefined];
    if (sql.startsWith('DELETE FROM banners')) return [{ affectedRows: inexistente ? 0 : 1 }, undefined];
    return [{ affectedRows: 1 }, undefined];
  };
});

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
});

function reset() {
  calls = [];
  inexistente = false;
}

async function servidor() {
  const { bannersRouter } = await import('../src/routes/banners.js');
  const { adminBannersRouter } = await import('../src/routes/admin-banners.js');
  const app = express();
  app.use(express.json());
  app.use('/api', bannersRouter);
  app.use('/api/admin', adminBannersRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const endereco = server.address();
  assert.ok(endereco && typeof endereco !== 'string');
  return { base: `http://127.0.0.1:${endereco.port}`, server };
}

const { dataSql, paraBanner } = await import('../src/routes/banners.js');

test('banners: datas lidas do banco sobrevivem a uma edição', () => {
  const linha = {
    id: 5, slot: 'home', title: 'DROP', subtitle: '', image_url: '', link_to: '/catalogo',
    active: 1, starts_at: new Date('2026-05-01T00:00:00Z'), ends_at: new Date('2026-05-31T00:00:00Z'), sort_order: 0,
  };
  const banner = paraBanner(linha as never);
  assert.equal(banner.startsAt, '2026-05-01 00:00:00');
  assert.equal(banner.endsAt, '2026-05-31 00:00:00');
  assert.equal(dataSql(banner.startsAt), '2026-05-01 00:00:00');
  assert.equal(dataSql('2026-05-31T00:00:00.000Z'), '2026-05-31 00:00:00');
});

const adminToken = () => signToken({ id: 1, role: 'admin', email: 'admin@example.test' });
const customerToken = () => signToken({ id: 2, role: 'customer', email: 'cliente@example.test' });
const adminHeaders = { authorization: `Bearer ${adminToken()}`, 'content-type': 'application/json' };

test('banners: GET publico filtra ativos e janela de datas', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/banners?slot=home`);
  const corpo = await resposta.json() as Array<{ title?: string }>;

  assert.equal(resposta.status, 200);
  assert.equal(corpo[0]?.title, 'DROP');
  const select = calls.find((c) => c.sql.includes('FROM banners'));
  assert.ok(select, 'SELECT executado');
  assert.match(select!.sql, /active\s*=\s*1/);
  assert.match(select!.sql, /DATE_FORMAT\(starts_at/);
  assert.match(select!.sql, /DATE_FORMAT\(ends_at/);
});

test('banners: POST rejeita link javascript', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/banners`, {
    method: 'POST', headers: adminHeaders,
    body: JSON.stringify({ title: 'Banner', linkTo: 'javascript:alert(1)' }),
  });

  assert.equal(resposta.status, 400);
  assert.equal(calls.some((c) => c.sql.startsWith('INSERT INTO banners')), false);
});

test('banners: POST rejeita imagem externa e aceita /uploads/site', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const invalida = await fetch(`${base}/api/admin/banners`, {
    method: 'POST', headers: adminHeaders,
    body: JSON.stringify({ title: 'Banner', imageUrl: 'http://evil/x.png' }),
  });
  const valida = await fetch(`${base}/api/admin/banners`, {
    method: 'POST', headers: adminHeaders,
    body: JSON.stringify({ title: 'Banner', imageUrl: '/uploads/site/x.png' }),
  });
  const corpo = await valida.json() as { id?: number };

  assert.equal(invalida.status, 400);
  assert.equal(valida.status, 201);
  assert.equal(corpo.id, 11);
});

test('banners: PATCH status responde 200', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/banners/5/status`, {
    method: 'PATCH', headers: adminHeaders, body: JSON.stringify({ active: false }),
  });

  assert.equal(resposta.status, 200);
  assert.ok(calls.some((c) => c.sql.includes('UPDATE banners')));
});

test('banners: DELETE inexistente responde 404', async (t) => {
  reset();
  inexistente = true;
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const resposta = await fetch(`${base}/api/admin/banners/99`, {
    method: 'DELETE', headers: adminHeaders,
  });

  assert.equal(resposta.status, 404);
});

test('banners: rotas admin exigem administrador autorizado', async (t) => {
  reset();
  const { base, server } = await servidor();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const semToken = await fetch(`${base}/api/admin/banners`);
  const cliente = await fetch(`${base}/api/admin/banners`, {
    headers: { authorization: `Bearer ${customerToken()}` },
  });

  assert.equal(semToken.status, 401);
  assert.equal(cliente.status, 403);
});
