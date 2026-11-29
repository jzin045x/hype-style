import { createHash, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { limitar } from '../middleware/rate-limit.js';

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
}

function segredoCorreto(recebido: string, esperado: string): boolean {
  if (!recebido || esperado.length < 32) return false;
  const recebidoHash = createHash('sha256').update(recebido).digest();
  const esperadoHash = createHash('sha256').update(esperado).digest();
  return timingSafeEqual(recebidoHash, esperadoHash);
}

export function criarAdminBootstrapHandler({ secret, queryFn = query }: OpcoesBootstrap) {
  let executado = false;
  let emAndamento = false;
  return async (req: Request, res: Response): Promise<void> => {
    if (executado || emAndamento) {
      res.status(404).json({ error: 'Rota não encontrada.' });
      return;
    }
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
    try {
      emAndamento = true;
      const hash = await bcrypt.hash(dados.data.password, 10);
      const [e1, e2, e3] = EMAILS.map((email) => email.toLowerCase());
      const resultado = await queryFn(SQL, { hash, e1, e2, e3 });
      executado = true;
      const atualizados = Number((resultado as { affectedRows?: number }).affectedRows ?? 0);
      if (atualizados !== EMAILS.length) {
        res.status(409).json({ ok: false, atualizados });
        return;
      }
      res.status(200).json({ ok: true, atualizados });
    } catch {
      emAndamento = false;
      console.error('Falha no bootstrap administrativo temporário.');
      res.status(500).json({ error: 'Não foi possível concluir a operação.' });
    }
  };
}

export function criarAdminBootstrapRouter(opcoes: OpcoesBootstrap) {
  const router = express.Router();
  router.post('/', limitar({ nome: 'bootstrap-admins', janelaMs: 900_000, max: 5 }), criarAdminBootstrapHandler(opcoes));
  return router;
}
