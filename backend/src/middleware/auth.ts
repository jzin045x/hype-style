import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import type { AuthUser, Role } from '../types.js';

const secret = config.jwt.secret;
const expiresIn = config.jwt.expiresIn;

export function signToken(user: AuthUser): string {
  const payload: Record<string, unknown> = { id: user.id, role: user.role };
  // O e-mail viaja no token para que a autorização administrativa seja
  // conferida no backend, sem depender apenas do estado da interface.
  if (user.email) payload.email = user.email.trim().toLowerCase();
  if (user.name) payload.name = user.name;
  return jwt.sign(payload, secret, {
    expiresIn: expiresIn as jwt.SignOptions['expiresIn'],
  });
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Você precisa entrar na sua conta.' });
    return;
  }
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as Partial<AuthUser> & jwt.JwtPayload;
    const id = Number(payload.id);
    const role = payload.role;
    if (!Number.isInteger(id) || id <= 0 || (role !== 'customer' && role !== 'admin')) {
      res.status(401).json({ error: 'Sessão inválida. Entre novamente.' });
      return;
    }
    req.user = {
      id,
      role: role as Role,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : undefined,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Sua sessão expirou. Entre novamente.' });
  }
}

/**
 * Regra única de acesso administrativo. O painel e qualquer rota que veja
 * dados de outros clientes precisam exigir as duas coisas: papel de admin no
 * token e e-mail presente em ADMIN_EMAILS. Assim um admin técnico fora da
 * lista não abre o painel nem consulta pedidos de terceiros.
 */
export function isAdminAutorizado(user: AuthUser | undefined): boolean {
  const email = user?.email?.trim().toLowerCase() ?? '';
  return user?.role === 'admin' && config.adminEmails.includes(email);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!isAdminAutorizado(req.user)) {
      res.status(403).json({ error: 'Acesso restrito à administração.' });
      return;
    }
    next();
  });
}
