import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-fronteira';
process.env.ADMIN_EMAILS ??= 'admin@example.test';
process.env.NODE_ENV = 'production';

const { signToken } = await import('../src/middleware/auth.js');
const { tccRouter } = await import('../src/routes/tcc-extra.js');
const { guardianAuthorizationRouter } = await import('../src/routes/guardian-authorization.js');

const app = express();
app.use(express.json());
app.use('/api', tccRouter);
app.use('/api/guardian-authorizations', guardianAuthorizationRouter);
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve) => server.once('listening', resolve));
const endereco = server.address();
assert.ok(endereco && typeof endereco !== 'string');
const base = `http://127.0.0.1:${endereco.port}/api`;

after(() => new Promise<void>((resolve) => server.close(() => resolve())));

test('producao nao devolve token demonstrativo de recuperacao', async () => {
  const resposta = await fetch(`${base}/auth/forgot`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'usuario@example.test' }),
  });
  const corpo = await resposta.json() as { token?: string; message?: string };

  assert.equal(resposta.status, 202);
  assert.equal(corpo.token, undefined);
  assert.ok(corpo.message && corpo.message.length > 0);
});

test('producao nao cria nem confirma autorizacao demonstravel', async () => {
  const token = signToken({ id: 1, role: 'customer', email: 'menor@example.test' });
  const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };

  const criacao = await fetch(`${base}/guardian-authorizations`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ guardianName: 'Responsavel', guardianEmail: 'resp@example.test' }),
  });
  const corpoCriacao = await criacao.json() as { code?: string; error?: string };
  assert.equal(criacao.status, 403);
  assert.equal(corpoCriacao.code, undefined);

  const confirmacao = await fetch(`${base}/guardian-authorizations/1/confirm`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ code: 'ABCD2345' }),
  });
  const corpoConfirmacao = await confirmacao.json() as { error?: string };
  assert.equal(confirmacao.status, 403);
  assert.ok(corpoConfirmacao.error);
});

test('producao nao aceita redefinir senha por codigo demonstrativo', async () => {
  const resposta = await fetch(`${base}/auth/reset`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: 'ABCD1234EFGH5678', password: 'novaSenha123', confirmPassword: 'novaSenha123' }),
  });
  const corpo = await resposta.json() as { ok?: boolean; error?: string };

  assert.equal(resposta.status, 403);
  assert.equal(corpo.ok, undefined);
  assert.ok(corpo.error);
});
