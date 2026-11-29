import assert from 'node:assert/strict';
import { test } from 'node:test';

const { tratarErro } = await import('../src/middleware/error-handler.js');

type Corpo = { error?: string };

function respostaFalsa() {
  const estado = { status: 0, corpo: {} as Corpo };
  const res = {
    status(codigo: number) { estado.status = codigo; return this; },
    json(corpo: Corpo) { estado.corpo = corpo; return this; },
  } as never;
  return { res, estado };
}

test('erro de parsing do corpo devolve 400 sem registrar o corpo recebido', () => {
  const logs: unknown[][] = [];
  const consoleError = console.error;
  console.error = (...args: unknown[]) => { logs.push(args); };
  const erro = Object.assign(new Error('Unexpected token'), {
    status: 400,
    type: 'entity.parse.failed',
    body: { password: 'conteudo-que-nao-deve-ser-logado' },
  });
  const { res, estado } = respostaFalsa();
  try {
    tratarErro(erro, {} as never, res, {} as never);
  } finally {
    console.error = consoleError;
  }
  assert.equal(estado.status, 400);
  assert.deepEqual(estado.corpo, { error: 'JSON inválido.' });
  assert.deepEqual(logs, [['Erro não tratado:', 'Unexpected token']]);
  assert.ok(!JSON.stringify(logs).includes('conteudo-que-nao-deve-ser-logado'));
  assert.ok(!JSON.stringify(estado.corpo).includes('conteudo-que-nao-deve-ser-logado'));
});

test('erro interno continua 500 genérico, sem detalhes na resposta', () => {
  const consoleError = console.error;
  console.error = () => {};
  const { res, estado } = respostaFalsa();
  try {
    tratarErro(new Error('detalhe-interno'), {} as never, res, {} as never);
  } finally {
    console.error = consoleError;
  }
  assert.equal(estado.status, 500);
  assert.deepEqual(estado.corpo, { error: 'Erro interno do servidor.' });
  assert.ok(!JSON.stringify(estado.corpo).includes('detalhe-interno'));
});
