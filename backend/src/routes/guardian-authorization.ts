import crypto from 'node:crypto';
import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { config } from '../config.js';
import { pool, query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

/**
 * Autorização local para compras feitas por menores de 18 anos.
 *
 * Fluxo de demonstração do TCC: o código é gerado no backend, exibido na tela
 * e "enviado" apenas como prévia simulada. Não há provedor de e-mail e a
 * confirmação acontece neste mesmo dispositivo. Fora de NODE_ENV=production
 * isso é explícito na resposta e na tela; em produção as rotas de geração e
 * confirmação são bloqueadas.
 */

export const IDADE_MINIMA = 18;
const VALIDADE_CODIGO_MS = 30 * 60_000;
const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type DataNascimento = string | Date | null | undefined;

function partesData(valor: DataNascimento): { ano: number; mes: number; dia: number } | null {
  if (valor instanceof Date) {
    // mysql2 entrega colunas DATE como Date no fuso local da conexão.
    if (Number.isNaN(valor.getTime())) return null;
    return { ano: valor.getFullYear(), mes: valor.getMonth() + 1, dia: valor.getDate() };
  }
  if (typeof valor !== 'string') return null;
  const encontrado = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (!encontrado) return null;
  const ano = Number(encontrado[1]);
  const mes = Number(encontrado[2]);
  const dia = Number(encontrado[3]);
  const conferido = new Date(ano, mes - 1, dia);
  if (conferido.getFullYear() !== ano || conferido.getMonth() + 1 !== mes || conferido.getDate() !== dia) {
    return null;
  }
  return { ano, mes, dia };
}

function dataCivil(valor: string | Date | number): Date | null {
  let data: Date;
  if (valor instanceof Date) {
    data = valor;
  } else if (typeof valor === 'number') {
    data = new Date(valor);
  } else if (typeof valor === 'string') {
    const texto = valor.trim();
    // TIMESTAMP do MySQL vem como "YYYY-MM-DD HH:mm:ss"; trata como UTC para
    // não depender do fuso do navegador/servidor ao avaliar a expiração.
    const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(texto)
      ? `${texto.replace(' ', 'T')}Z`
      : texto;
    data = new Date(iso);
  } else {
    return null;
  }
  return Number.isNaN(data.getTime()) ? null : data;
}

/** Idade civil em anos completos. `null` significa dado ausente/inválido/futuro. */
export function calcularIdade(nascimento: DataNascimento, hoje: Date = new Date()): number | null {
  const nasc = partesData(nascimento);
  if (!nasc) return null;
  const hojeCivil = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const nascido = new Date(nasc.ano, nasc.mes - 1, nasc.dia);
  if (nascido > hojeCivil) return null;
  let idade = hojeCivil.getFullYear() - nasc.ano;
  if (hojeCivil.getMonth() + 1 < nasc.mes ||
      (hojeCivil.getMonth() + 1 === nasc.mes && hojeCivil.getDate() < nasc.dia)) {
    idade -= 1;
  }
  return idade < 0 ? null : idade;
}

export function isMenor(nascimento: DataNascimento, hoje: Date = new Date()): boolean {
  const idade = calcularIdade(nascimento, hoje);
  return idade !== null && idade < IDADE_MINIMA;
}

/** Sem data nunca presume maioridade; menor só segue com autorização confirmada. */
export function precisaDeAutorizacao(
  nascimento: DataNascimento,
  autorizacaoConfirmada = false,
  hoje: Date = new Date(),
): boolean {
  const idade = calcularIdade(nascimento, hoje);
  if (idade === null) return true;
  if (idade >= IDADE_MINIMA) return false;
  return !autorizacaoConfirmada;
}

export function normalizarCodigo(codigo: string): string {
  return codigo.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function gerarCodigo(): string {
  let codigo = '';
  for (let indice = 0; indice < 8; indice += 1) {
    codigo += ALFABETO_CODIGO[crypto.randomInt(ALFABETO_CODIGO.length)];
  }
  return codigo;
}

/** HMAC com segredo do servidor: o código/CPF completo nunca é persistido. */
export function hashToken(codigo: string): string {
  return crypto.createHmac('sha256', config.jwt.secret)
    .update(`guardian-token:${normalizarCodigo(codigo)}`)
    .digest('hex');
}

export function hashCpf(cpf: string): string {
  const digitos = cpf.replace(/\D/g, '');
  return crypto.createHmac('sha256', config.jwt.secret)
    .update(`guardian-cpf:${digitos}`)
    .digest('hex');
}

function hashIgual(a: string, b: string): boolean {
  const esperado = Buffer.from(a);
  const recebido = Buffer.from(b);
  return esperado.length === recebido.length && crypto.timingSafeEqual(esperado, recebido);
}

export function codigoExpirado(expiraEm: Date | string | number, agora: Date = new Date()): boolean {
  const data = dataCivil(expiraEm);
  return !data || data.getTime() <= agora.getTime();
}

const cpfSchema = z.string().trim().refine((valor) => /^\d{11}$/.test(valor.replace(/\D/g, '')), {
  message: 'Informe um CPF com 11 dígitos.',
});

export const guardianSchema = z.object({
  guardianName: z.string().trim().min(2, 'Informe o nome completo do responsável.').max(120),
  guardianEmail: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  guardianCpf: cpfSchema.optional(),
}).superRefine((data, contexto) => {
  if (config.requireGuardianCpf && !data.guardianCpf) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['guardianCpf'],
      message: 'Informe o CPF do responsável.',
    });
  }
});

const confirmacaoSchema = z.object({
  code: z.string().trim().min(1, 'Informe o código enviado ao responsável.').max(30),
});

export interface GuardianCodeDelivery {
  deliver(input: { code: string; guardianEmail: string }): Promise<{ simulacao: string }>;
}

/** Entrega simulada: devolve apenas uma prévia, identificada como demonstração. */
export const entregaCodigo: GuardianCodeDelivery = {
  async deliver({ code, guardianEmail }) {
    return {
      simulacao: `DEMONSTRACAO - nenhum e-mail enviado. Destinatário simulado: ${guardianEmail}. Código: ${code}.`,
    };
  },
};

/**
 * Uma confirmação anterior continua válida mesmo que exista um pedido de
 * autorização mais recente (pendente, revogado ou expirado). Verificar apenas
 * a última linha pode negar indevidamente a compra de um menor autorizado.
 */
export function possuiAutorizacaoConfirmada(
  linhas: ReadonlyArray<{ status: string }>,
): boolean {
  return linhas.some((linha) => linha.status === 'confirmed');
}

export async function autorizacaoConfirmada(userId: number): Promise<boolean> {
  try {
    const linhas = await query<Array<RowDataPacket & { status: string }>>(
      `SELECT id, status FROM guardian_authorizations
       WHERE user_id = :userId AND status = 'confirmed' ORDER BY confirmed_at DESC LIMIT 1`,
      { userId },
    );
    return possuiAutorizacaoConfirmada(linhas);
  } catch {
    // Falha de consulta fecha a liberação: menor nunca é promovido por erro.
    return false;
  }
}

interface AutorizacaoRow extends RowDataPacket {
  id: number;
  user_id: number;
  guardian_name: string;
  guardian_email: string;
  guardian_cpf_hash: string | null;
  guardian_cpf_last4: string | null;
  token_hash: string;
  status: 'pending' | 'confirmed' | 'expired' | 'revoked';
  expires_at: Date | string;
  created_at: Date | string;
  confirmed_at: Date | string | null;
}

/** Nunca devolve token_hash nem CPF completo/hash. */
function visaoPublica(row: AutorizacaoRow) {
  return {
    id: row.id,
    status: row.status,
    guardianName: row.guardian_name,
    guardianEmail: row.guardian_email,
    guardianCpfLast4: row.guardian_cpf_last4 ?? '',
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at ?? null,
  };
}

export const guardianAuthorizationRouter = Router();
guardianAuthorizationRouter.use(requireAuth);

guardianAuthorizationRouter.post('/', async (req, res) => {
  try {
    const data = guardianSchema.parse(req.body);
    if (!config.demoMode) {
      res.status(403).json({ error: 'Autorização do responsável disponível apenas na demonstração local.' });
      return;
    }
    const digitos = data.guardianCpf?.replace(/\D/g, '') ?? '';

    // Uma autorização ativa por usuário: gerar outra revoga a anterior.
    await query(
      `UPDATE guardian_authorizations SET status = 'revoked'
       WHERE user_id = :userId AND status = 'pending'`,
      { userId: req.user!.id },
    );

    const codigo = gerarCodigo();
    const expiraEm = new Date(Date.now() + VALIDADE_CODIGO_MS);
    const resultado = await query<ResultSetHeader>(
      `INSERT INTO guardian_authorizations
        (user_id, guardian_name, guardian_email, guardian_cpf_hash, guardian_cpf_last4,
         token_hash, status, expires_at)
       VALUES
        (:userId, :guardianName, :guardianEmail, :guardianCpfHash, :guardianCpfLast4,
         :tokenHash, 'pending', :expiresAt)`,
      {
        userId: req.user!.id,
        guardianName: data.guardianName,
        guardianEmail: data.guardianEmail,
        guardianCpfHash: digitos ? hashCpf(digitos) : null,
        guardianCpfLast4: digitos ? digitos.slice(-4) : null,
        tokenHash: hashToken(codigo),
        expiresAt: expiraEm,
      },
    );

    const entrega = await entregaCodigo.deliver({ code: codigo, guardianEmail: data.guardianEmail });

    const linhas = await query<AutorizacaoRow[]>(
      'SELECT * FROM guardian_authorizations WHERE id = :id',
      { id: resultado.insertId },
    );
    res.status(201).json({ ...visaoPublica(linhas[0]), code: codigo, emailSimulado: entrega.simulacao });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao criar autorização do responsável:', error);
    res.status(500).json({ error: 'Não foi possível iniciar a autorização.' });
  }
});

guardianAuthorizationRouter.get('/me', async (req, res) => {
  try {
    const usuarios = await query<RowDataPacket[]>(
      'SELECT birth_date FROM users WHERE id = :userId',
      { userId: req.user!.id },
    );
    const linhas = await query<AutorizacaoRow[]>(
      `SELECT * FROM guardian_authorizations WHERE user_id = :userId
       ORDER BY created_at DESC, id DESC`,
      { userId: req.user!.id },
    );
    // Mostra a confirmação válida mesmo quando um pedido mais recente está pendente.
    const registro = linhas.find((linha) => linha.status === 'confirmed') ?? linhas[0] ?? null;
    const nascimento = usuarios[0]?.birth_date ?? null;
    res.json({
      authorization: registro ? visaoPublica(registro) : null,
      isMinor: isMenor(nascimento),
      missingBirthDate: calcularIdade(nascimento) === null,
      needsGuardianAuthorization: precisaDeAutorizacao(
        nascimento,
        possuiAutorizacaoConfirmada(linhas),
      ),
    });
  } catch (error) {
    console.error('Erro ao consultar autorização do responsável:', error);
    res.status(500).json({ error: 'Não foi possível consultar a autorização.' });
  }
});

guardianAuthorizationRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Autorização inválida.' });
    return;
  }
  try {
    const linhas = await query<AutorizacaoRow[]>(
      'SELECT * FROM guardian_authorizations WHERE id = :id AND user_id = :userId',
      { id, userId: req.user!.id },
    );
    if (!linhas.length) {
      res.status(404).json({ error: 'Autorização não encontrada.' });
      return;
    }
    res.json(visaoPublica(linhas[0]));
  } catch (error) {
    console.error('Erro ao consultar autorização:', error);
    res.status(500).json({ error: 'Não foi possível consultar a autorização.' });
  }
});

guardianAuthorizationRouter.post('/:id/confirm', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Autorização inválida.' });
    return;
  }
  if (!config.demoMode) {
    res.status(403).json({ error: 'Confirmação disponível apenas na demonstração local.' });
    return;
  }

  const connection = await pool.getConnection();
  try {
    const { code } = confirmacaoSchema.parse(req.body);
    await connection.beginTransaction();
    const [linhas] = await connection.execute<RowDataPacket[]>(
      `SELECT * FROM guardian_authorizations
       WHERE id = :id AND user_id = :userId FOR UPDATE`,
      { id, userId: req.user!.id },
    );
    const registro = linhas[0] as AutorizacaoRow | undefined;
    if (!registro) {
      await connection.rollback();
      res.status(404).json({ error: 'Autorização não encontrada.' });
      return;
    }
    if (registro.status === 'confirmed') {
      await connection.commit();
      res.json(visaoPublica(registro));
      return;
    }
    if (registro.status !== 'pending') {
      await connection.rollback();
      res.status(409).json({ error: 'Esta autorização não está mais disponível. Gere um novo código.' });
      return;
    }
    if (codigoExpirado(registro.expires_at)) {
      await connection.execute(
        `UPDATE guardian_authorizations SET status = 'expired'
         WHERE id = :id AND status = 'pending'`,
        { id },
      );
      await connection.commit();
      res.status(410).json({ error: 'O código expirou. Gere um novo código para continuar.' });
      return;
    }
    if (!hashIgual(hashToken(code), registro.token_hash)) {
      await connection.rollback();
      res.status(400).json({ error: 'Código incorreto. Confira e tente novamente.' });
      return;
    }

    // Confirmação de uso único: troca o hash e grava o instante da confirmação.
    await connection.execute(
      `UPDATE guardian_authorizations
       SET status = 'confirmed', confirmed_at = NOW(), token_hash = :novoHash
       WHERE id = :id AND status = 'pending'`,
      { id, novoHash: hashToken(gerarCodigo()) },
    );
    await connection.commit();
    res.json(visaoPublica({
      ...registro,
      status: 'confirmed',
      confirmed_at: new Date(),
    }));
  } catch (error) {
    await connection.rollback();
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao confirmar autorização:', error);
    res.status(500).json({ error: 'Não foi possível confirmar a autorização.' });
  } finally {
    connection.release();
  }
});
