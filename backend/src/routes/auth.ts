import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { config } from '../config.js';
import { query } from '../db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import type { Role } from '../types.js';
import {
  autorizacaoConfirmada,
  calcularIdade,
  isMenor,
  precisaDeAutorizacao,
} from './guardian-authorization.js';

export const authRouter = Router();

const birthDateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data de nascimento válida.')
  .refine((valor) => calcularIdade(valor) !== null, 'Data de nascimento inválida.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(120),
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  password: z.string().min(6, 'A senha precisa de pelo menos 6 caracteres.'),
  birthDate: birthDateSchema,
  // Opcionais: o visitante declara apenas se quiser; ausência significa "não".
  isElderly: z.boolean().optional().default(false),
  isDisabled: z.boolean().optional().default(false),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  is_elderly: number;
  is_disabled: number;
  birth_date?: string | Date | null;
  created_at: string;
}

// Hash sem conta real: usado para igualar o tempo de resposta quando o e-mail
// não está na allowlist ou não existe, evitando enumerar contas por timing.
const HASH_DUMMY = bcrypt.hashSync('conta-inexistente', 10);

export function emailAutorizadoNoPainel(email: string): boolean {
  return config.adminEmails.includes(email.trim().toLowerCase());
}

/**
 * Dados públicos do login: nunca altera o papel que veio do banco e nunca
 * devolve a data completa — apenas as flags necessárias ao checkout.
 */
export function usuarioPublico(user: UserRow, confirmada = false) {
  const nascimento = user.birth_date ?? null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isElderly: Boolean(user.is_elderly),
    isDisabled: Boolean(user.is_disabled),
    isMinor: isMenor(nascimento),
    missingBirthDate: calcularIdade(nascimento) === null,
    needsGuardianAuthorization: precisaDeAutorizacao(nascimento, confirmada),
  };
}

authRouter.post('/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    if (emailAutorizadoNoPainel(data.email)) {
      res.status(409).json({ error: 'Este e-mail não pode ser usado neste cadastro.' });
      return;
    }
    const existing = await query<UserRow[]>('SELECT id FROM users WHERE email = :email', { email: data.email });
    if (existing.length) {
      res.status(409).json({ error: 'Já existe uma conta com este e-mail.' });
      return;
    }
    const passwordHash = await bcrypt.hash(data.password, 10);
    const result = await query<{ insertId: number }>(
      `INSERT INTO users (name, email, password_hash, role, is_elderly, is_disabled, birth_date)
       VALUES (:name, :email, :passwordHash, :role, :isElderly, :isDisabled, :birthDate)`,
      {
        name: data.name,
        email: data.email,
        passwordHash,
        role: 'customer',
        isElderly: Number(data.isElderly),
        isDisabled: Number(data.isDisabled),
        birthDate: data.birthDate,
      },
    );
    const users = await query<UserRow[]>('SELECT * FROM users WHERE id = :id', { id: result.insertId });
    const user = users[0];
    res.status(201).json({ token: signToken(user), user: usuarioPublico(user) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro no cadastro:', error);
    res.status(500).json({ error: 'Não foi possível criar a conta.' });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    const users = await query<UserRow[]>('SELECT * FROM users WHERE email = :email', { email: data.email });
    const user = users[0];
    if (!user || !(await bcrypt.compare(data.password, user.password_hash))) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }
    res.json({
      token: signToken(user),
      user: usuarioPublico(user, await autorizacaoConfirmada(user.id)),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Não foi possível entrar.' });
  }
});

/**
 * Login exclusivo do painel. Usa a mesma validação de senha do login normal,
 * mas só emite token de administrador para as contas da allowlist.
 * Nenhum papel é alterado no banco: a elevação existe apenas no token.
 */
authRouter.post('/admin-login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    if (!emailAutorizadoNoPainel(data.email)) {
      await bcrypt.compare(data.password, HASH_DUMMY);
      res.status(401).json({ error: 'Credenciais inválidas ou sem permissão para o painel.' });
      return;
    }
    const users = await query<UserRow[]>('SELECT * FROM users WHERE email = :email', { email: data.email });
    const user = users[0];
    if (!user || !(await bcrypt.compare(data.password, user.password_hash))) {
      if (!user) await bcrypt.compare(data.password, HASH_DUMMY);
      // Mensagem única: não revela se o e-mail existe ou está na allowlist.
      res.status(401).json({ error: 'Credenciais inválidas ou sem permissão para o painel.' });
      return;
    }
    const administrador: UserRow = { ...user, role: 'admin' };
    res.json({
      token: signToken(administrador),
      user: usuarioPublico(administrador, await autorizacaoConfirmada(administrador.id)),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro no login administrativo:', error);
    res.status(500).json({ error: 'Não foi possível entrar no painel.' });
  }
});

authRouter.get('/me', requireAuth, async (req, res) => {
  try {
    const users = await query<UserRow[]>('SELECT id, name, email, role, is_elderly, is_disabled, birth_date, created_at FROM users WHERE id = :id', {
      id: req.user!.id,
    });
    if (!users.length) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }
    const perfil = usuarioPublico(users[0], await autorizacaoConfirmada(req.user!.id));
    // A elevação administrativa vive no token, não no banco. Preserva o papel
    // do token após recarregar a página para não derrubar a sessão do painel.
    if (req.user?.role === 'admin' && emailAutorizadoNoPainel(req.user.email ?? '')) {
      perfil.role = 'admin';
    }
    res.json(perfil);
  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({ error: 'Não foi possível carregar seu perfil.' });
  }
});
