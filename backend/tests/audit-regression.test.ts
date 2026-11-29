import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import crypto from 'node:crypto';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-auditoria-final';
process.env.ADMIN_EMAILS ??= 'admin@example.test';
process.env.RENDER_JWT_SECRET ??= 'segredo-render-teste';

const { pool } = await import('../src/db.js');
const { config } = await import('../src/config.js');
const { authRouter } = await import('../src/routes/auth.js');
const { renderAuthRouter, lerTokenRender } = await import('../src/routes/render-auth.js');
const { adminSiteConfigRouter } = await import('../src/routes/site-config.js');
const { signToken } = await import('../src/middleware/auth.js');

config.renderJwtSecret = 'segredo-render-teste';

const executeOriginal = pool.execute;
const getConnectionOriginal = pool.getConnection;

function mockExecute(handler: (sql: string, params?: unknown) => Promise<unknown>) {
  (pool as unknown as { execute: (...args: unknown[]) => Promise<unknown> }).execute = async (sql: string, params?: unknown) => handler(sql, params);
}

function mockConnection(handler: (sql: string, params?: unknown) => Promise<unknown>) {
  (pool as unknown as { getConnection: () => Promise<unknown> }).getConnection = async () => ({
    execute: async (sql: string, params?: unknown) => handler(sql, params),
    beginTransaction: async () => undefined,
    commit: async () => undefined,
    rollback: async () => undefined,
    release: () => undefined,
  });
}

async function withServer(app: express.Express, fn: (base: string) => Promise<void>) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  try {
    await fn(`http://127.0.0.1:${addr.port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
  (pool as unknown as { getConnection: unknown }).getConnection = getConnectionOriginal;
});

test('register bloqueia e-mail da allowlist admin', async () => {
  mockExecute(async () => { throw new Error('DB não deveria ser chamado'); });
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Teste', email: 'admin@example.test', password: 'segredo123', birthDate: '2000-01-01' }),
    });
    const body = await res.json() as { error?: string };
    assert.equal(res.status, 409);
    assert.match(body.error ?? '', /não pode ser usado/i);
  });
});

function tokenRender(payload: Record<string, unknown>, secret: string) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

test('render-auth rejeita token sem exp', async () => {
  mockExecute(async () => [[], undefined]);
  const semExp = tokenRender({ email: 'a@b.com', nome: 'A' }, 'segredo-render-teste');
  const res = lerTokenRender(semExp);
  assert.equal(res, null);
});

test('render-auth rejeita token expirado e aceita token com exp válido', async () => {
  const expirado = tokenRender({ email: 'a@b.com', exp: Math.floor(Date.now() / 1000) - 10 }, 'segredo-render-teste');
  const valido = tokenRender({ email: 'a@b.com', exp: Math.floor(Date.now() / 1000) + 3600 }, 'segredo-render-teste');
  assert.equal(lerTokenRender(expirado), null);
  assert.equal(lerTokenRender(valido)?.email, 'a@b.com');
});

test('db-status admin não expõe database/host', async () => {
  mockExecute(async (sql: string) => {
    if (/FROM `site_config`/i.test(sql)) return [[{ draft_json: '{}', published_json: '{}', updated_at: null, published_at: null }], undefined];
    if (/COUNT\(\*\)/i.test(sql)) return [[{ total: 0 }], undefined];
    return [[{ total: 0 }], undefined];
  });
  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminSiteConfigRouter);
  const token = signToken({ id: 1, role: 'admin', email: 'admin@example.test' });
  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/admin/site-config/db-status`, { headers: { authorization: `Bearer ${token}` } });
    const body = await res.json() as Record<string, unknown>;
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal('database' in body, false);
    assert.equal('host' in body, false);
    assert.ok(Array.isArray(body.tables));
  });
});

test('profile PUT não aplica cupom vindo do cliente', async () => {
  const { tccRouter } = await import('../src/routes/tcc-extra.js');
  let sqlExecutado = '';
  let paramsExecutados: Record<string, unknown> = {};
  mockExecute(async (sql: string, params?: unknown) => {
    sqlExecutado += `\n${sql}`;
    if (params && typeof params === 'object') paramsExecutados = params as Record<string, unknown>;
    if (/SELECT \* FROM users WHERE id = :id/i.test(sql)) return [[{ id: 1, name: 'A', phone: '', cpf: '', birth_date: null, is_donor: 0, is_elderly: 0, is_disabled: 0, drop_alerts: 0, coupon: null }], undefined];
    if (/UPDATE users SET/i.test(sql)) return [{ affectedRows: 1 }, undefined];
    return [[], undefined];
  });
  const app = express();
  app.use(express.json());
  app.use('/api', tccRouter);
  const token = signToken({ id: 1, role: 'customer', email: 'user@example.test' });
  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/profile`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: 'Ana Teste', coupon: 'HYPE40' }),
    });
    assert.equal(res.status, 200);
    assert.equal(/coupon/i.test(sqlExecutado), false);
    assert.equal('coupon' in paramsExecutados, false);
  });
});

test('orders rejeita DOADOR35 no caminho genérico de cupom', async () => {
  const { ordersRouter } = await import('../src/routes/orders.js');
  mockConnection(async (sql: string) => {
    if (/SELECT birth_date FROM users/i.test(sql)) return [[{ birth_date: '2000-01-01' }], undefined];
    if (/SELECT id FROM guardian_authorizations/i.test(sql)) return [[], undefined];
    if (/SELECT id FROM carts/i.test(sql)) return [[{ id: 10 }], undefined];
    if (/FROM cart_items ci/i.test(sql)) return [[{ product_id: 1, quantity: 1, name: 'P', price: 100, stock: 5 }], undefined];
    if (/SELECT is_donor, email FROM users/i.test(sql)) return [[{ is_donor: 0, email: 'user@example.test' }], undefined];
    if (/FROM products WHERE id IN/i.test(sql)) return [[{ id: 1, name: 'P', price: 100, stock: 5, sizes: null, active: 1, category_id: 1 }], undefined];
    return [[], undefined];
  });
  const app = express();
  app.use(express.json());
  app.use('/api/orders', ordersRouter);
  const token = signToken({ id: 1, role: 'customer', email: 'user@example.test' });
  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/orders/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        items: [{ productId: 1, quantity: 1 }],
        customerName: 'Teste Nome',
        customerEmail: 'user@example.test',
        shippingAddress: 'Rua Teste 123',
        shippingCity: 'Sao Paulo',
        shippingZip: '01001-000',
        paymentMethod: 'pix',
        coupon: 'DOADOR35',
      }),
    });
    const body = await res.json() as { error?: string };
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.match(body.error ?? '', /doador/i);
  });
});

test('orders fail-close para exclusive_customers JSON inválido', async () => {
  const { ordersRouter } = await import('../src/routes/orders.js');
  mockConnection(async (sql: string) => {
    if (/SELECT birth_date FROM users/i.test(sql)) return [[{ birth_date: '2000-01-01' }], undefined];
    if (/SELECT id FROM guardian_authorizations/i.test(sql)) return [[], undefined];
    if (/SELECT id FROM carts/i.test(sql)) return [[{ id: 10 }], undefined];
    if (/FROM cart_items ci/i.test(sql)) return [[{ product_id: 1, quantity: 1, name: 'P', price: 100, stock: 5 }], undefined];
    if (/SELECT is_donor, email FROM users/i.test(sql)) return [[{ is_donor: 0, email: 'user@example.test' }], undefined];
    if (/FROM products WHERE id IN/i.test(sql)) return [[{ id: 1, name: 'P', price: 100, stock: 5, sizes: null, active: 1, category_id: 1 }], undefined];
    if (/FROM coupons WHERE code = :code/i.test(sql)) return [[{
      code: 'X10', percent: 10, min_value: 0, max_discount: null, valid_from: null, valid_until: null,
      eligible_products: null, eligible_categories: null, usage_limit: null, used_count: 0,
      exclusive_customers: '{invalido', stackable: 0,
    }], undefined];
    return [[], undefined];
  });
  const app = express();
  app.use(express.json());
  app.use('/api/orders', ordersRouter);
  const token = signToken({ id: 1, role: 'customer', email: 'user@example.test' });
  await withServer(app, async (base) => {
    const res = await fetch(`${base}/api/orders/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        items: [{ productId: 1, quantity: 1 }],
        customerName: 'Teste Nome',
        customerEmail: 'user@example.test',
        shippingAddress: 'Rua Teste 123',
        shippingCity: 'Sao Paulo',
        shippingZip: '01001-000',
        paymentMethod: 'pix',
        coupon: 'X10',
      }),
    });
    const body = await res.json() as { error?: string };
    assert.equal(res.status, 400);
    assert.match(body.error ?? '', /Cupom indisponível|indisponível/i);
  });
});

test('admin content: GET /content não existe no router admin e PUT /content existe', async () => {
  const { adminSiteContentRouter } = await import('../src/routes/site-content.js');
  const rotas = (adminSiteContentRouter as unknown as { stack: Array<{ route?: { path: string; methods: Record<string, boolean> } }> }).stack
    .filter((l) => l.route)
    .map((l) => ({ path: l.route!.path, methods: Object.keys(l.route!.methods).filter((m) => l.route!.methods[m]) }));
  assert.equal(rotas.some((r) => r.path === '/content' && r.methods.includes('get')), false);
  assert.equal(rotas.some((r) => r.path === '/content' && r.methods.includes('put')), true);
});
