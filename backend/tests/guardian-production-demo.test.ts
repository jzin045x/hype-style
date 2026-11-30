import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-autorizacao-producao';
process.env.ADMIN_EMAILS ??= 'admin@example.test';
process.env.NODE_ENV = 'production';
process.env.GUARDIAN_DEMO_MODE = '1';

const { pool } = await import('../src/db.js');
const { config } = await import('../src/config.js');
const { signToken } = await import('../src/middleware/auth.js');
const { guardianAuthorizationRouter } = await import('../src/routes/guardian-authorization.js');

type Params = Record<string, unknown>;
type Registro = {
  id: number;
  user_id: number;
  guardian_name: string;
  guardian_email: string;
  guardian_cpf_hash: string | null;
  guardian_cpf_last4: string | null;
  token_hash: string;
  status: 'pending' | 'confirmed' | 'expired' | 'revoked';
  expires_at: Date;
  created_at: Date;
  confirmed_at: Date | null;
};

const executeOriginal = pool.execute;
const getConnectionOriginal = pool.getConnection;
let insertSql = '';
let insertParams: Params = {};
let registro: Registro | null = null;
let atualizacoesConfirmacao = 0;

(pool as unknown as { execute: unknown }).execute = async (sql: string, params?: Params) => {
  if (sql.startsWith('UPDATE guardian_authorizations SET status')) return [{ affectedRows: 0 }, undefined];
  if (sql.startsWith('INSERT INTO guardian_authorizations')) {
    insertSql = sql;
    insertParams = { ...(params ?? {}) };
    registro = {
      id: 7,
      user_id: 1,
      guardian_name: String(insertParams.guardianName),
      guardian_email: String(insertParams.guardianEmail),
      guardian_cpf_hash: null,
      guardian_cpf_last4: null,
      token_hash: String(insertParams.tokenHash),
      status: 'pending',
      expires_at: new Date(Date.now() + 60_000),
      created_at: new Date(),
      confirmed_at: null,
    };
    return [{ insertId: 7 }, undefined];
  }
  if (sql.includes('SELECT * FROM guardian_authorizations WHERE id')) {
    return [registro ? [registro] : [], undefined];
  }
  return [[], undefined];
};

const conexao = {
  beginTransaction: async () => undefined,
  execute: async (sql: string, params?: Params) => {
    if (sql.startsWith('SELECT * FROM guardian_authorizations') && registro) {
      return [[registro], undefined];
    }
    if (sql.startsWith('UPDATE guardian_authorizations')) {
      atualizacoesConfirmacao += 1;
      registro = {
        ...registro!,
        status: 'confirmed',
        confirmed_at: new Date(),
        token_hash: String(params?.novoHash),
      };
      return [{ affectedRows: 1 }, undefined];
    }
    return [{ affectedRows: 0 }, undefined];
  },
  commit: async () => undefined,
  rollback: async () => undefined,
  release: () => undefined,
};
(pool as unknown as { getConnection: unknown }).getConnection = async () => conexao;

const app = express();
app.use(express.json());
app.use('/api/guardian-authorizations', guardianAuthorizationRouter);
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve) => server.once('listening', resolve));
const endereco = server.address();
assert.ok(endereco && typeof endereco !== 'string');
const base = `http://127.0.0.1:${endereco.port}/api/guardian-authorizations`;
const token = signToken({ id: 1, role: 'customer', email: 'menor@example.test' });
const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };

after(() => {
  (pool as unknown as { execute: unknown }).execute = executeOriginal;
  (pool as unknown as { getConnection: unknown }).getConnection = getConnectionOriginal;
  return new Promise<void>((resolve) => server.close(() => resolve()));
});

test('producao gera codigo demonstrativo, nao guarda CPF e valida o codigo no backend', async () => {
  assert.equal(config.guardianDemoMode, true);

  const criacao = await fetch(base, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      guardianName: 'Maria Silva',
      guardianEmail: 'maria@example.test',
      guardianCpf: '123.456.789-09',
    }),
  });
  const corpo = await criacao.json() as {
    code?: string;
    guardianCpfLast4?: string;
    emailSimulado?: string;
    error?: string;
  };

  assert.equal(criacao.status, 201, corpo.error);
  assert.match(corpo.code ?? '', /^[A-Z2-9]{8}$/);
  assert.equal(corpo.guardianCpfLast4, '');
  assert.match(corpo.emailSimulado ?? '', /DEMONSTRACAO ACADEMICA/);
  assert.doesNotMatch(insertSql, /guardian_cpf/);
  assert.equal(Object.keys(insertParams).some((chave) => /cpf/i.test(chave)), false);

  const codigo = corpo.code!;
  const invalido = codigo === 'ZZZZ7777' ? 'AAAA2222' : 'ZZZZ7777';
  const recusa = await fetch(`${base}/7/confirm`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ code: invalido }),
  });
  const corpoRecusa = await recusa.json() as { error?: string };
  assert.equal(recusa.status, 400);
  assert.match(corpoRecusa.error ?? '', /Código incorreto/);
  assert.equal(registro?.status, 'pending');
  assert.equal(atualizacoesConfirmacao, 0);

  const confirmacao = await fetch(`${base}/7/confirm`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ code: codigo.toLowerCase() }),
  });
  const corpoConfirmacao = await confirmacao.json() as { status?: string; error?: string };
  assert.equal(confirmacao.status, 200, corpoConfirmacao.error);
  assert.equal(corpoConfirmacao.status, 'confirmed');
  assert.equal(registro?.status, 'confirmed');
  assert.equal(atualizacoesConfirmacao, 1);

  const repeticao = await fetch(`${base}/7/confirm`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ code: codigo }),
  });
  assert.equal(repeticao.status, 200);
  assert.equal(atualizacoesConfirmacao, 1);
});
