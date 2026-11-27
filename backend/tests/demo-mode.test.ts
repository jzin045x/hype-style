import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-demo';
process.env.ADMIN_EMAILS ??= 'admin@example.test';
process.env.NODE_ENV = 'development';

const { pool } = await import('../src/db.js');
const { signToken } = await import('../src/middleware/auth.js');
const { tccRouter } = await import('../src/routes/tcc-extra.js');
const { guardianAuthorizationRouter } = await import('../src/routes/guardian-authorization.js');

const executeOriginal = pool.execute;
(pool as unknown as { execute: (...args: unknown[]) => Promise<unknown> }).execute = async (sql: string) => {
  if (sql.startsWith('UPDATE')) return [{ affectedRows: 0 }, undefined];
  if (sql.includes('SELECT id FROM users')) return [[{ id: 1 }], undefined];
  if (sql.startsWith('INSERT INTO password_resets')) return [{ affectedRows: 1 }, undefined];
  if (sql.startsWith('INSERT INTO guardian_authorizations')) return [{ insertId: 7 }, undefined];
  if (sql.includes('SELECT * FROM guardian_authorizations WHERE id')) {
    return [[{
      id: 7,
      user_id: 1,
      guardian_name: 'Responsavel',
      guardian_email: 'resp@example.test',
      guardian_cpf_hash: null,
      guardian_cpf_last4: '',
      token_hash: 'hash',
      status: 'pending',
      expires_at: new Date(Date.now() + 60_000),
      created_at: new Date(),
      confirmed_at: null,
    }], undefined];
  }
  return [[], undefined];
};

const app = express();
app.use(express.json());
app.use('/api', tccRouter);
app.use('/api/guardian-authorizations', guardianAuthorizationRouter);
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve) => server.once('listening', resolve));
const endereco = server.address();
assert.ok(endereco && typeof endereco !== 'string');
const base = `http://127.0.0.1:${endereco.port}/api`;

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
  return new Promise<void>((resolve) => server.close(() => resolve()));
});

test('demo devolve token ficticio e avisa que o e-mail e simulado', async () => {
  const resposta = await fetch(`${base}/auth/forgot`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'usuario@example.test' }),
  });
  const corpo = await resposta.json() as { token?: string; simulacaoEmail?: string };

  assert.equal(resposta.status, 200);
  assert.match(corpo.token ?? '', /^[A-F0-9]{16}$/);
  assert.match(corpo.simulacaoEmail ?? '', /DEMONSTRACAO/);
});

test('demo devolve codigo e identifica o envio como simulado', async () => {
  const token = signToken({ id: 1, role: 'customer', email: 'menor@example.test' });
  const resposta = await fetch(`${base}/guardian-authorizations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ guardianName: 'Responsavel', guardianEmail: 'resp@example.test' }),
  });
  const corpo = await resposta.json() as { code?: string; emailSimulado?: string };

  assert.equal(resposta.status, 201);
  assert.match(corpo.code ?? '', /^[A-Z2-9]{8}$/);
  assert.match(corpo.emailSimulado ?? '', /DEMONSTRACAO/);
});
