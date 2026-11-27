import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { query } from '../db.js';
import { signToken } from '../middleware/auth.js';
import { config } from '../config.js';
import type { Role } from '../types.js';
import { autorizacaoConfirmada, calcularIdade, isMenor, precisaDeAutorizacao } from './guardian-authorization.js';

export const renderAuthRouter = Router();

/**
 * Ponte entre a conta do Render e a conta local da HYPE.
 *
 * Quem entra pelo Render nao tem senha no banco local, e por isso nao
 * conseguia usar carrinho/checkout (que exigem o token JWT local).
 * Aqui verificamos a assinatura do token do Render e devolvemos um token
 * local, criando a conta local correspondente quando ela ainda nao existe.
 */
// Sem segredo configurado a ponte permanece fechada: nunca aceita token com segredo fixo.
const SEGREDO_RENDER = config.renderJwtSecret;

interface RenderPayload {
  email?: string;
  nome?: string;
  tipo?: string;
  exp?: number;
}

interface LocalUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  birth_date?: string | Date | null;
}

function publicUser(user: LocalUser, confirmada = false) {
  const nascimento = user.birth_date ?? null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    // Conta criada pelo Render sem data não é considerada maior de 18 anos.
    isMinor: isMenor(nascimento),
    missingBirthDate: calcularIdade(nascimento) === null,
    needsGuardianAuthorization: precisaDeAutorizacao(nascimento, confirmada),
  };
}

function lerTokenRender(valor: unknown): RenderPayload | null {
  if (!SEGREDO_RENDER) return null;
  if (typeof valor !== 'string' || !valor) return null;
  const [corpo, assinatura] = valor.replace(/^Bearer\s+/i, '').split('.');
  if (!corpo || !assinatura) return null;
  const esperada = Buffer.from(crypto.createHmac('sha256', SEGREDO_RENDER).update(corpo).digest('base64url'));
  const recebida = Buffer.from(assinatura);
  if (recebida.length !== esperada.length || !crypto.timingSafeEqual(recebida, esperada)) return null;
  try {
    const dados = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8')) as RenderPayload;
    // Tokens antigos sem exp continuam valendo; se houver expiração, respeita-a.
    if (dados.exp !== undefined && Number.isFinite(Number(dados.exp)) && Date.now() >= Number(dados.exp) * 1000) {
      return null;
    }
    return dados;
  } catch {
    return null;
  }
}

renderAuthRouter.post('/render', async (req, res) => {
  const { token, nome, email } = req.body ?? {};
  if (!token || !email) {
    res.status(400).json({ error: 'Sessão do Render inválida.' });
    return;
  }

  const dados = lerTokenRender(token);
  if (!dados || String(dados.email ?? '').toLowerCase() !== String(email).toLowerCase()) {
    res.status(401).json({ error: 'Sessão do Render inválida.' });
    return;
  }

  try {
    const emailLocal = String(email).trim().toLowerCase();
    const nomeLocal = String(nome || dados.nome || emailLocal.split('@')[0]).trim().slice(0, 120) || 'Cliente';

    const encontrados = await query<LocalUser[]>('SELECT id, name, email, role, birth_date FROM users WHERE email = :email', {
      email: emailLocal,
    });

    let usuario = encontrados[0];
    if (!usuario) {
      // Senha aleatoria: a autenticacao continua sendo feita pelo Render.
      const senhaHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      // A ponte do Render nunca cria administrador: o painel só é aberto por
      // /auth/admin-login com e-mail da allowlist e senha validada no banco.
      const criado = await query<{ insertId: number }>(
        'INSERT INTO users (name, email, password_hash, role) VALUES (:name, :email, :passwordHash, :role)',
        { name: nomeLocal, email: emailLocal, passwordHash: senhaHash, role: 'customer' as Role },
      );
      const novos = await query<LocalUser[]>('SELECT id, name, email, role, birth_date FROM users WHERE id = :id', {
        id: criado.insertId,
      });
      usuario = novos[0];
    }

    res.json({
      token: signToken(usuario),
      user: publicUser(usuario, await autorizacaoConfirmada(usuario.id)),
    });
  } catch (error) {
    console.error('Erro ao vincular conta do Render:', error);
    res.status(500).json({ error: 'Não foi possível liberar o acesso de compras.' });
  }
});
