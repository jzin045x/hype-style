import { Router } from 'express';
import { z } from 'zod';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

export const adminCouponsRouter = Router();
adminCouponsRouter.use(requireAdmin);

const codigo = z.string().trim().min(2).max(30).regex(/^[A-Za-z0-9._-]+$/)
  .transform((valor) => valor.toUpperCase());
const ids = z.array(z.number().int().positive()).nullable().optional();
const clientes = z.array(z.union([z.number().int().positive(), z.string().trim().min(1).max(190)])).nullable().optional();
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();

export const cupomSchema = z.object({
  code: codigo,
  discountType: z.enum(['percent', 'fixed']).default('percent'),
  percent: z.number().min(0).max(100).default(0),
  fixedValue: z.number().min(0).nullable().optional(),
  active: z.boolean().default(true),
  minValue: z.number().min(0).default(0),
  maxDiscount: z.number().min(0).nullable().optional(),
  validFrom: data,
  validUntil: data,
  eligibleProducts: ids,
  eligibleCategories: ids,
  usageLimit: z.number().int().min(1).nullable().optional(),
  exclusiveCustomers: clientes,
  stackable: z.boolean().default(false),
  conditionsText: z.string().trim().max(255).nullable().optional(),
}).refine(
  (valor) => !valor.validFrom || !valor.validUntil || valor.validFrom <= valor.validUntil,
  { message: 'A data de início não pode ser depois da validade.', path: ['validUntil'] },
).superRefine((valor, ctx) => {
  if (valor.discountType === 'fixed' && !(Number(valor.fixedValue) > 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Informe o valor fixo do cupom.', path: ['fixedValue'] });
  }
  if (valor.discountType === 'percent' && !(Number(valor.percent) > 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Informe o percentual do cupom.', path: ['percent'] });
  }
});

const paraJson = (valor: unknown[] | null | undefined): string | null =>
  valor && valor.length ? JSON.stringify(valor) : null;

const CAMPOS = `code, discount_type, percent, fixed_value, active, min_value, max_discount, valid_from, valid_until,
                eligible_products, eligible_categories, usage_limit, used_count,
                exclusive_customers, stackable, conditions_text`;

function valores(dados: z.infer<typeof cupomSchema>) {
  return {
    code: dados.code,
    discountType: dados.discountType,
    percent: dados.percent,
    fixedValue: dados.discountType === 'fixed' ? Number(dados.fixedValue) : null,
    active: dados.active ? 1 : 0,
    minValue: dados.minValue,
    maxDiscount: dados.maxDiscount ?? null,
    validFrom: dados.validFrom ?? null,
    validUntil: dados.validUntil ?? null,
    eligibleProducts: paraJson(dados.eligibleProducts),
    eligibleCategories: paraJson(dados.eligibleCategories),
    usageLimit: dados.usageLimit ?? null,
    exclusiveCustomers: paraJson(dados.exclusiveCustomers),
    stackable: dados.stackable ? 1 : 0,
    conditionsText: dados.conditionsText || null,
  };
}

adminCouponsRouter.get('/coupons', async (_req, res) => {
  try {
    const cupons = await query<RowDataPacket[]>(`SELECT ${CAMPOS} FROM coupons ORDER BY code`);
    res.json({ coupons: cupons });
  } catch (error) {
    console.error('Erro ao listar cupons:', error);
    res.status(500).json({ error: 'Não foi possível listar os cupons.' });
  }
});

adminCouponsRouter.get('/coupons/:code', async (req, res) => {
  try {
    const encontrados = await query<RowDataPacket[]>(
      `SELECT ${CAMPOS} FROM coupons WHERE code = :code`,
      { code: String(req.params.code).toUpperCase() },
    );
    if (!encontrados[0]) {
      res.status(404).json({ error: 'Cupom não encontrado.' });
      return;
    }
    res.json({ coupon: encontrados[0] });
  } catch (error) {
    console.error('Erro ao buscar cupom:', error);
    res.status(500).json({ error: 'Não foi possível buscar o cupom.' });
  }
});

adminCouponsRouter.post('/coupons', async (req, res) => {
  const parsed = cupomSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' });
    return;
  }
  try {
    await query<ResultSetHeader>(
      `INSERT INTO coupons (code, discount_type, percent, fixed_value, active, min_value, max_discount, valid_from, valid_until,
        eligible_products, eligible_categories, usage_limit, exclusive_customers, stackable, conditions_text)
       VALUES (:code, :discountType, :percent, :fixedValue, :active, :minValue, :maxDiscount, :validFrom, :validUntil,
        :eligibleProducts, :eligibleCategories, :usageLimit, :exclusiveCustomers, :stackable, :conditionsText)`,
      valores(parsed.data),
    );
    res.status(201).json({ ok: true, code: parsed.data.code });
  } catch (error) {
    if (String(error).includes('DUPLICATE')) {
      res.status(409).json({ error: 'Já existe um cupom com esse código.' });
      return;
    }
    console.error('Erro ao criar cupom:', error);
    res.status(500).json({ error: 'Não foi possível criar o cupom.' });
  }
});

adminCouponsRouter.put('/coupons/:code', async (req, res) => {
  const parsed = cupomSchema.safeParse({ ...(req.body ?? {}), code: req.body?.code ?? req.params.code });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' });
    return;
  }
  try {
    const resultado = await query<ResultSetHeader>(
      `UPDATE coupons SET discount_type = :discountType, percent = :percent, fixed_value = :fixedValue,
        active = :active, min_value = :minValue,
        max_discount = :maxDiscount, valid_from = :validFrom, valid_until = :validUntil,
        eligible_products = :eligibleProducts, eligible_categories = :eligibleCategories,
        usage_limit = :usageLimit, exclusive_customers = :exclusiveCustomers,
        stackable = :stackable, conditions_text = :conditionsText
       WHERE code = :code`,
      valores(parsed.data),
    );
    if (!resultado.affectedRows) {
      res.status(404).json({ error: 'Cupom não encontrado.' });
      return;
    }
    res.json({ ok: true, code: parsed.data.code });
  } catch (error) {
    console.error('Erro ao atualizar cupom:', error);
    res.status(500).json({ error: 'Não foi possível atualizar o cupom.' });
  }
});

adminCouponsRouter.patch('/coupons/:code/status', async (req, res) => {
  const ativo = z.boolean().safeParse(req.body?.active);
  if (!ativo.success) {
    res.status(400).json({ error: 'Informe active como true ou false.' });
    return;
  }
  try {
    const resultado = await query<ResultSetHeader>(
      'UPDATE coupons SET active = :active WHERE code = :code',
      { active: ativo.data ? 1 : 0, code: String(req.params.code).toUpperCase() },
    );
    if (!resultado.affectedRows) {
      res.status(404).json({ error: 'Cupom não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao alterar status do cupom:', error);
    res.status(500).json({ error: 'Não foi possível alterar o status.' });
  }
});

adminCouponsRouter.delete('/coupons/:code', async (req, res) => {
  try {
    const resultado = await query<ResultSetHeader>(
      'DELETE FROM coupons WHERE code = :code',
      { code: String(req.params.code).toUpperCase() },
    );
    if (!resultado.affectedRows) {
      res.status(404).json({ error: 'Cupom não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao excluir cupom:', error);
    res.status(500).json({ error: 'Não foi possível excluir o cupom.' });
  }
});
