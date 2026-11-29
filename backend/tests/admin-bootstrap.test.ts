import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-bootstrap';
process.env.BOOTSTRAP_ADMIN_SECRET = '  ' + 'y'.repeat(32) + '  ';

const { config } = await import('../src/config.js');
const { criarAdminBootstrapHandler } = await import('../src/routes/admin-bootstrap.js');

type Corpo = { error?: string; ok?: boolean; atualizados?: number };

function respostaFalsa() {
  const estado = { status: 0, corpo: {} as Corpo };
  const res = {
    status(codigo: number) { estado.status = codigo; return this; },
    json(corpo: Corpo) { estado.corpo = corpo; return this; },
  } as never;
  return { res, estado };
}

const req = (headers: Record<string, string>, body: unknown) => ({ headers, body }) as never;

test('config expõe o segredo temporário trimado, sem torná-lo obrigatório', () => {
  assert.equal(config.bootstrapAdminSecret, 'y'.repeat(32));
});

test('segredo ausente, curto ou errado devolve 401 sem tocar no banco', async () => {
  const chamadas: unknown[] = [];
  const queryFn = async () => { chamadas.push(1); return { affectedRows: 3 }; };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  for (const cabecalho of ['', 'x'.repeat(10), 'z'.repeat(32)]) {
    const { res, estado } = respostaFalsa();
    await handler(req(cabecalho ? { 'x-bootstrap-secret': cabecalho } : {}, {
      password: 'adm123', confirmPassword: 'adm123',
    }), res);
    assert.equal(estado.status, 401);
    assert.equal(estado.corpo.error, 'Credencial inválida.');
  }
  assert.equal(chamadas.length, 0);
});

test('corpo inválido devolve 400 sem tocar no banco e sem ecoar valores', async () => {
  const chamadas: unknown[] = [];
  const queryFn = async () => { chamadas.push(1); return { affectedRows: 3 }; };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  const cabecalho = { 'x-bootstrap-secret': config.bootstrapAdminSecret };
  for (const body of [
    { password: 'abc', confirmPassword: 'abc' },
    { password: 'adm123', confirmPassword: 'outra123' },
  ]) {
    const { res, estado } = respostaFalsa();
    await handler(req(cabecalho, body), res);
    assert.equal(estado.status, 400);
    assert.equal(estado.corpo.error, 'Dados inválidos.');
    assert.ok(!JSON.stringify(estado.corpo).includes('adm123'));
  }
  assert.equal(chamadas.length, 0);
});
