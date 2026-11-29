import assert from 'node:assert/strict';
import { test } from 'node:test';
import bcrypt from 'bcryptjs';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-bootstrap';
process.env.BOOTSTRAP_ADMIN_SECRET = '  ' + 'y'.repeat(32) + '  ';

const { config } = await import('../src/config.js');
const { criarAdminBootstrapHandler, criarAdminBootstrapRouter } = await import('../src/routes/admin-bootstrap.js');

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

test('chamada válida faz um único UPDATE com bcrypt e os três e-mails fixos', async () => {
  const chamadas: { sql: string; params: Record<string, string> }[] = [];
  const queryFn = async (sql: string, params: Record<string, string>) => {
    chamadas.push({ sql, params });
    return { affectedRows: 3 };
  };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  const { res, estado } = respostaFalsa();
  await handler(req({ 'x-bootstrap-secret': config.bootstrapAdminSecret }, {
    password: 'adm123', confirmPassword: 'adm123', emails: ['atacante@example.test'],
  }), res);
  assert.equal(estado.status, 200);
  assert.deepEqual(estado.corpo, { ok: true, atualizados: 3 });
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0].sql,
    'UPDATE users SET password_hash = :hash WHERE LOWER(email) IN (:e1, :e2, :e3)');
  assert.deepEqual(Object.keys(chamadas[0].params).sort(), ['e1', 'e2', 'e3', 'hash']);
  assert.deepEqual([chamadas[0].params.e1, chamadas[0].params.e2, chamadas[0].params.e3], [
    'briandomal@gmail.com', 'kaykiadriano67@gmail.com', 'joaogabriel@gmail.com',
  ]);
  assert.equal(await bcrypt.compare('adm123', chamadas[0].params.hash), true);
});

test('segunda chamada válida devolve 404 e não escreve de novo', async () => {
  const chamadas: unknown[] = [];
  const queryFn = async () => { chamadas.push(1); return { affectedRows: 3 }; };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  const corpo = { password: 'adm123', confirmPassword: 'adm123' };
  const cabecalho = { 'x-bootstrap-secret': config.bootstrapAdminSecret };
  const primeira = respostaFalsa();
  await handler(req(cabecalho, corpo), primeira.res);
  assert.equal(primeira.estado.status, 200);
  const segunda = respostaFalsa();
  await handler(req(cabecalho, corpo), segunda.res);
  assert.equal(segunda.estado.status, 404);
  assert.equal(chamadas.length, 1);
});

test('falha no banco devolve 500 genérico sem vazar segredo, senha ou hash', async () => {
  let falhar = true;
  const logs: unknown[][] = [];
  const consoleError = console.error;
  const queryFn = async () => {
    if (falhar) throw new Error('ADM123 segredoX hashY');
    return { affectedRows: 3 };
  };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  const corpo = { password: 'adm123', confirmPassword: 'adm123' };
  const cabecalho = { 'x-bootstrap-secret': config.bootstrapAdminSecret };
  const primeira = respostaFalsa();
  console.error = (...args: unknown[]) => { logs.push(args); };
  try {
    await handler(req(cabecalho, corpo), primeira.res);
  } finally {
    console.error = consoleError;
  }
  assert.equal(primeira.estado.status, 500);
  assert.deepEqual(primeira.estado.corpo, { error: 'Não foi possível concluir a operação.' });
  assert.deepEqual(logs, [['Falha no bootstrap administrativo temporário.']]);
  const texto = JSON.stringify(logs) + JSON.stringify(primeira.estado.corpo);
  for (const sensivel of ['ADM123', 'segredoX', 'hashY', config.bootstrapAdminSecret]) {
    assert.ok(!texto.includes(sensivel));
  }
  falhar = false;
  const segunda = respostaFalsa();
  await handler(req(cabecalho, corpo), segunda.res);
  assert.equal(segunda.estado.status, 200);
});

test('duas chamadas simultâneas fazem no máximo uma escrita', async () => {
  const chamadas: unknown[] = [];
  let liberar!: () => void;
  const barreira = new Promise<void>((resolve) => { liberar = resolve; });
  const queryFn = async () => { chamadas.push(1); await barreira; return { affectedRows: 3 }; };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  const corpo = { password: 'adm123', confirmPassword: 'adm123' };
  const cabecalho = { 'x-bootstrap-secret': config.bootstrapAdminSecret };
  const primeira = respostaFalsa();
  const segunda = respostaFalsa();
  const p1 = handler(req(cabecalho, corpo), primeira.res);
  const p2 = handler(req(cabecalho, corpo), segunda.res);
  liberar();
  await Promise.all([p1, p2]);
  assert.equal(chamadas.length, 1);
  assert.deepEqual([primeira.estado.status, segunda.estado.status], [200, 404]);
});

test('escrita parcial devolve 409 com a contagem e não é reportada como sucesso', async () => {
  const chamadas: unknown[] = [];
  const queryFn = async () => { chamadas.push(1); return { affectedRows: 2 }; };
  const handler = criarAdminBootstrapHandler({ secret: config.bootstrapAdminSecret, queryFn });
  const corpo = { password: 'adm123', confirmPassword: 'adm123' };
  const cabecalho = { 'x-bootstrap-secret': config.bootstrapAdminSecret };
  const primeira = respostaFalsa();
  await handler(req(cabecalho, corpo), primeira.res);
  assert.equal(primeira.estado.status, 409);
  assert.deepEqual(primeira.estado.corpo, { ok: false, atualizados: 2 });
  const segunda = respostaFalsa();
  await handler(req(cabecalho, corpo), segunda.res);
  assert.equal(segunda.estado.status, 404);
  assert.equal(chamadas.length, 1);
});

test('router expõe apenas POST / com o limitador', () => {
  const router = criarAdminBootstrapRouter({ secret: config.bootstrapAdminSecret });
  const rotas = (router as unknown as {
    stack: { route: { path: string; methods: Record<string, boolean>; stack: unknown[] } }[];
  }).stack;
  assert.equal(rotas.length, 1);
  assert.equal(rotas[0].route.path, '/');
  assert.equal(rotas[0].route.methods.post, true);
  assert.equal(rotas[0].route.stack.length, 2);
});
