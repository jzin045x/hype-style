import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { query } from '../db.js';

const EMAILS = [
  'briandomal@gmail.com',
  'kaykiadriano67@gmail.com',
  'joaogabriel@gmail.com',
] as const;

const SQL = 'UPDATE users SET password_hash = :hash WHERE LOWER(email) IN (:e1, :e2, :e3)';

const corpoSchema = z.object({
  password: z.string().min(6).max(128),
  confirmPassword: z.string().min(6).max(128),
}).refine((dados) => dados.password === dados.confirmPassword);

export type QueryFn = (sql: string, params: Record<string, string>) => Promise<unknown>;

export interface OpcoesBootstrap {
  secret: string;
  queryFn?: QueryFn;
  emails?: readonly string[];
}

function segredoCorreto(recebido: string, esperado: string): boolean {
  if (!recebido || esperado.length < 32) return false;
  const recebidoHash = createHash('sha256').update(recebido).digest();
  const esperadoHash = createHash('sha256').update(esperado).digest();
  return timingSafeEqual(recebidoHash, esperadoHash);
}

export function criarAdminBootstrapHandler({ secret, queryFn = query, emails = EMAILS }: OpcoesBootstrap) {
  return async (req: Request, res: Response): Promise<void> => {
    const cabecalho = req.headers['x-bootstrap-secret'];
    const recebido = typeof cabecalho === 'string' ? cabecalho : '';
    if (!segredoCorreto(recebido, secret)) {
      res.status(401).json({ error: 'Credencial inválida.' });
      return;
    }
    const dados = corpoSchema.safeParse(req.body);
    if (!dados.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    res.status(501).json({ error: 'Operação não disponível.' });
  };
}
