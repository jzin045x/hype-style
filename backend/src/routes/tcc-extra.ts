import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  autorizacaoConfirmada,
  calcularIdade,
  isMenor,
  precisaDeAutorizacao,
} from './guardian-authorization.js';

/** Funcionalidades descritas no TCC: perfil, favoritos, cupons e senha. */
export const tccRouter = Router();

interface ProfileRow {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string | null;
  cpf: string | null;
  is_donor: number;
  is_elderly: number;
  is_disabled: number;
  birth_date?: string | Date | null;
  drop_alerts: number;
  coupon: string | null;
}

function dataIso(valor: string | Date | null | undefined): string {
  if (!valor) return '';
  if (valor instanceof Date) {
    const ano = valor.getFullYear();
    const mes = String(valor.getMonth() + 1).padStart(2, '0');
    const dia = String(valor.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }
  return String(valor).slice(0, 10);
}

function publicProfile(row: ProfileRow, confirmada = false) {
  const nascimento = row.birth_date ?? null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone ?? '',
    cpf: row.cpf ?? '',
    birthDate: dataIso(nascimento),
    isDonor: Boolean(row.is_donor),
    isElderly: Boolean(row.is_elderly),
    isDisabled: Boolean(row.is_disabled),
    isMinor: isMenor(nascimento),
    missingBirthDate: calcularIdade(nascimento) === null,
    needsGuardianAuthorization: precisaDeAutorizacao(nascimento, confirmada),
    dropAlerts: Boolean(row.drop_alerts),
    coupon: row.coupon ?? '',
  };
}

tccRouter.get('/profile', requireAuth, async (req, res) => {
  try {
    const rows = await query<ProfileRow[]>('SELECT * FROM users WHERE id = :id', { id: req.user!.id });
    if (!rows.length) {
      res.status(404).json({ error: 'Perfil não encontrado.' });
      return;
    }
    res.json(publicProfile(rows[0], await autorizacaoConfirmada(req.user!.id)));
  } catch (error) {
    console.error('Erro ao ler perfil:', error);
    res.status(500).json({ error: 'Não foi possível carregar o perfil.' });
  }
});

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  cpf: z.string().trim().max(20).optional(),
  // Data de nascimento é corrigida separadamente do CPF: nenhuma substitui a outra.
  birthDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data de nascimento válida.')
    .refine((valor) => calcularIdade(valor) !== null, 'Data de nascimento inválida.')
    .optional(),
  // isDonor não é editável aqui: só o pedido com carteirinha + anexo válidos
  // pode gravar a condição, na mesma transação (orders.ts).
  dropAlerts: z.boolean().optional(),
  // Declaracoes opcionais do cadastro; ausencia preserva o valor atual.
  isElderly: z.boolean().optional(),
  isDisabled: z.boolean().optional(),
  coupon: z.string().trim().max(30).optional(),
});

tccRouter.put('/profile', requireAuth, async (req, res) => {
  try {
    const data = profileSchema.parse(req.body);
    const atual = await query<ProfileRow[]>('SELECT * FROM users WHERE id = :id', { id: req.user!.id });
    if (!atual.length) {
      res.status(404).json({ error: 'Perfil não encontrado.' });
      return;
    }
    const perfil = atual[0];
    if (data.coupon) {
      const cupons = await query<{ code: string }[]>(
        'SELECT code FROM coupons WHERE code = :code AND active = 1',
        { code: data.coupon },
      );
      if (!cupons.length) {
        res.status(400).json({ error: 'Cupom inválido ou expirado.' });
        return;
      }
    }
    await query(
      `UPDATE users SET name = :name, phone = :phone, cpf = :cpf,
        is_donor = :isDonor, is_elderly = :isElderly, is_disabled = :isDisabled,
        birth_date = :birthDate, drop_alerts = :dropAlerts,
        coupon = COALESCE(:coupon, coupon) WHERE id = :id`,
      {
        id: req.user!.id,
        name: data.name ?? perfil.name,
        phone: data.phone ?? perfil.phone ?? '',
        cpf: data.cpf ?? perfil.cpf ?? '',
        birthDate: (data.birthDate ?? dataIso(perfil.birth_date)) || null,
        isDonor: perfil.is_donor,
        isElderly: data.isElderly === undefined ? perfil.is_elderly : Number(data.isElderly),
        isDisabled: data.isDisabled === undefined ? perfil.is_disabled : Number(data.isDisabled),
        dropAlerts: data.dropAlerts === undefined ? perfil.drop_alerts : Number(data.dropAlerts),
        coupon: data.coupon ?? null,
      },
    );
    const atualizado = await query<ProfileRow[]>('SELECT * FROM users WHERE id = :id', { id: req.user!.id });
    res.json(publicProfile(atualizado[0], await autorizacaoConfirmada(req.user!.id)));
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao salvar perfil:', error);
    res.status(500).json({ error: 'Não foi possível salvar o perfil.' });
  }
});

tccRouter.get('/wishlist', requireAuth, async (req, res) => {
  try {
    const itens = await query(
      `SELECT p.id, p.name, p.slug, p.price, p.image_url, p.stock, p.brand,
              c.name AS category_name
       FROM wishlists w JOIN products p ON p.id = w.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = :userId ORDER BY w.created_at DESC`,
      { userId: req.user!.id },
    );
    res.json(itens);
  } catch (error) {
    console.error('Erro ao listar favoritos:', error);
    res.status(500).json({ error: 'Não foi possível carregar os favoritos.' });
  }
});

tccRouter.post('/wishlist/:productId', requireAuth, async (req, res) => {
  try {
    const productId = Number(req.params.productId);
    await query('INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (:userId, :productId)', {
      userId: req.user!.id,
      productId,
    });
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Erro ao favoritar:', error);
    res.status(500).json({ error: 'Não foi possível salvar o favorito.' });
  }
});

tccRouter.delete('/wishlist/:productId', requireAuth, async (req, res) => {
  try {
    await query('DELETE FROM wishlists WHERE user_id = :userId AND product_id = :productId', {
      userId: req.user!.id,
      productId: Number(req.params.productId),
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao remover favorito:', error);
    res.status(500).json({ error: 'Não foi possível remover o favorito.' });
  }
});

interface CupomRow {
  code: string;
  percent: number | string;
  min_value: number | string | null;
  max_discount: number | string | null;
  valid_from: string | null;
  valid_until: string | null;
  eligible_products: string | null;
  eligible_categories: string | null;
  usage_limit: number | string | null;
  used_count: number | string;
  exclusive_customers: string | null;
  stackable: number | null;
  conditions_text: string | null;
}

tccRouter.get('/coupons', async (_req, res) => {
  try {
    const cupons = await query<CupomRow[]>(
      `SELECT code, percent, min_value, max_discount, valid_from, valid_until,
              eligible_products, eligible_categories, usage_limit, used_count,
              exclusive_customers, stackable, conditions_text
       FROM coupons WHERE active = 1 ORDER BY percent DESC`,
    );
    const ids = new Set<number>();
    const preparados = cupons.map((cupom) => {
      let produtos: number[] | null = null;
      if (cupom.eligible_products) {
        try {
          const bruto: unknown = JSON.parse(cupom.eligible_products);
          if (Array.isArray(bruto)) produtos = bruto.map(Number).filter((id) => Number.isFinite(id));
        } catch {
          produtos = null;
        }
      }
      produtos?.forEach((id) => ids.add(id));
      return { cupom, produtos };
    });

    const nomes = new Map<number, string>();
    if (ids.size) {
      const lista = [...ids];
      const marcadores = lista.map(() => '?').join(',');
      const encontrados = await query<{ id: number; name: string }[]>(
        `SELECT id, name FROM products WHERE id IN (${marcadores})`, lista,
      );
      encontrados.forEach((produto) => nomes.set(produto.id, produto.name));
    }

    res.json(preparados.map(({ cupom, produtos }) => ({
      code: cupom.code,
      percent: Number(cupom.percent),
      min_value: Number(cupom.min_value ?? 0),
      max_discount: cupom.max_discount === null ? null : Number(cupom.max_discount),
      valid_from: cupom.valid_from,
      valid_until: cupom.valid_until,
      eligible_products: produtos
        ? produtos.map((id) => ({ id, name: nomes.get(id) ?? `Produto #${id}` }))
        : null,
      eligible_categories: cupom.eligible_categories,
      usage_limit: cupom.usage_limit === null ? null : Number(cupom.usage_limit),
      used_count: Number(cupom.used_count ?? 0),
      // A lista real de clientes exclusivos é usada apenas na validação do
      // checkout (servidor) e no painel admin. Aqui não vaza IDs/e-mails.
      exclusive_customers: cupom.exclusive_customers
        ? 'Reservado a clientes selecionados'
        : null,
      stackable: Boolean(cupom.stackable),
      conditions_text: cupom.conditions_text,
    })));
  } catch (error) {
    console.error('Erro ao listar cupons:', error);
    res.status(500).json({ error: 'Não foi possível carregar os cupons.' });
  }
});

// Demonstração do TCC: sem e-mail real, o código aparece na tela apenas fora
// de produção. Contas de administração ficam de fora dessa demonstração.
tccRouter.post('/auth/forgot', async (req, res) => {
  try {
    const data = z.object({ email: z.string().trim().toLowerCase().email('E-mail inválido.') }).parse(req.body);
    if (!config.demoMode) {
      res.status(202).json({ message: 'Recuperação de senha disponível apenas na demonstração local.' });
      return;
    }
    // Contas do painel não recebem código pela tela: sem isso, qualquer pessoa
    // poderia redefinir a senha de um administrador apenas sabendo o e-mail.
    const usuarios = config.adminEmails.includes(data.email)
      ? []
      : await query<{ id: number }[]>('SELECT id FROM users WHERE email = :email', { email: data.email });
    if (!usuarios.length) {
      res.status(202).json({ message: 'Se a conta existir e permitir recuperação, as instruções foram enviadas.' });
      return;
    }
    const token = crypto.randomBytes(8).toString('hex').toUpperCase();
    await query('INSERT INTO password_resets (user_id, token) VALUES (:userId, :token)', {
      userId: usuarios[0].id,
      token,
    });
    res.json({
      token,
      message: 'Use o código abaixo para criar uma nova senha.',
      simulacaoEmail: 'DEMONSTRACAO - código fictício gerado localmente; nenhum e-mail foi enviado.',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao gerar recuperação:', error);
    res.status(500).json({ error: 'Não foi possível iniciar a recuperação.' });
  }
});

tccRouter.post('/auth/reset', async (req, res) => {
  try {
    if (!config.demoMode) {
      res.status(403).json({ error: 'Redefinição de senha disponível apenas na demonstração local.' });
      return;
    }
    const data = z.object({
      token: z.string().trim().min(1, 'Informe o código.'),
      password: z.string().min(6, 'A senha precisa de pelo menos 6 caracteres.'),
      confirmPassword: z.string().min(1, 'Confirme a senha.'),
    }).parse(req.body);
    if (data.password !== data.confirmPassword) {
      res.status(400).json({ error: 'As senhas não coincidem.' });
      return;
    }
    const linhas = await query<{ id: number; user_id: number; used: number; created_at: string }[]>(
      'SELECT id, user_id, used, created_at FROM password_resets WHERE token = :token ORDER BY id DESC LIMIT 1',
      { token: data.token },
    );
    const linha = linhas[0];
    if (!linha || linha.used || Date.now() - new Date(linha.created_at).getTime() > 3600000) {
      res.status(400).json({ error: 'Código inválido ou expirado.' });
      return;
    }
    const hash = await bcrypt.hash(data.password, 10);
    await query('UPDATE users SET password_hash = :hash WHERE id = :userId', { hash, userId: linha.user_id });
    await query('UPDATE password_resets SET used = 1 WHERE id = :id', { id: linha.id });
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao redefinir senha:', error);
    res.status(500).json({ error: 'Não foi possível redefinir a senha.' });
  }
});
