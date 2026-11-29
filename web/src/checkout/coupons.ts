import type { CheckoutCoupon } from './types';

export const CUPONS_BASE: CheckoutCoupon[] = [
  { code: 'HYPE40', percent: 40, minValue: 0, maxDiscount: null, validFrom: null, validUntil: null, eligibleProducts: null, eligibleCategories: null, usageLimit: null, usedCount: 0, exclusiveCustomers: null, stackable: false, conditionsText: null },
  { code: 'DOADOR35', percent: 35, minValue: 0, maxDiscount: null, validFrom: null, validUntil: null, eligibleProducts: null, eligibleCategories: null, usageLimit: null, usedCount: 0, exclusiveCustomers: null, stackable: false, conditionsText: 'Reservado a doadores; não acumula com outros cupons.' },
  { code: 'HYPE15', percent: 15, minValue: 0, maxDiscount: null, validFrom: null, validUntil: null, eligibleProducts: null, eligibleCategories: null, usageLimit: null, usedCount: 0, exclusiveCustomers: null, stackable: false, conditionsText: null },
  { code: 'BEMVINDO10', percent: 10, minValue: 0, maxDiscount: null, validFrom: null, validUntil: null, eligibleProducts: null, eligibleCategories: null, usageLimit: null, usedCount: 0, exclusiveCustomers: null, stackable: false, conditionsText: null },
];

export function cupomAtivoHoje(cupom: CheckoutCoupon): boolean {
  const hoje = new Date().toISOString().slice(0, 10);
  if (cupom.validFrom && hoje < cupom.validFrom) return false;
  if (cupom.validUntil && hoje > cupom.validUntil) return false;
  return true;
}

/** Espelha a regra autoritativa do backend: doador 35% tem prioridade e não acumula. */
export function calcularDesconto(params: {
  subtotal: number;
  itens: Array<{ product_id: number; subtotal: number }>;
  cupom: CheckoutCoupon | undefined;
  usarDoador: boolean;
}): { percentual: number; desconto: number; total: number; codigo: string; indisponivel: string | null } {
  const { subtotal, itens, cupom, usarDoador } = params;
  if (usarDoador) {
    const desconto = Number((subtotal * 0.35).toFixed(2));
    return { percentual: 35, desconto, total: Number((subtotal - desconto).toFixed(2)), codigo: 'DOADOR35', indisponivel: null };
  }
  if (!cupom || !cupomAtivoHoje(cupom)) {
    if (cupom && !cupomAtivoHoje(cupom)) {
      return { percentual: 0, desconto: 0, total: subtotal, codigo: '', indisponivel: 'Cupom fora da validade.' };
    }
    return { percentual: 0, desconto: 0, total: subtotal, codigo: '', indisponivel: null };
  }
  if (cupom.usageLimit !== null && cupom.usageLimit > 0 && cupom.usedCount >= cupom.usageLimit) {
    return { percentual: 0, desconto: 0, total: subtotal, codigo: '', indisponivel: 'Este cupom atingiu o limite de utilizações.' };
  }
  if (subtotal < cupom.minValue) {
    return {
      percentual: 0, desconto: 0, total: subtotal, codigo: '',
      indisponivel: `Este cupom exige compra mínima de R$ ${cupom.minValue.toFixed(2).replace('.', ',')}.`,
    };
  }
  const elegiveis = cupom.eligibleProducts?.map((produto) => produto.id) ?? null;
  const base = elegiveis
    ? itens.filter((item) => elegiveis.includes(item.product_id)).reduce((soma, item) => soma + Number(item.subtotal), 0)
    : subtotal;
  if (base <= 0) {
    return { percentual: 0, desconto: 0, total: subtotal, codigo: '', indisponivel: 'Este cupom não se aplica aos itens do carrinho.' };
  }
  let desconto = cupom.discountType === 'fixed'
    ? Math.min(Number(cupom.fixedValue ?? 0), base)
    : Number((base * Number(cupom.percent) / 100).toFixed(2));
  const teto = cupom.maxDiscount;
  if (teto !== null && Number.isFinite(teto) && teto > 0 && desconto > teto) desconto = teto;
  return {
    percentual: Number(cupom.percent), desconto, total: Number((subtotal - desconto).toFixed(2)),
    codigo: cupom.code, indisponivel: null,
  };
}

export function dataBR(data: string | null): string {
  if (!data) return 'Sem validade definida';
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function descricaoProdutos(cupom: CheckoutCoupon): string {
  if (!cupom.eligibleProducts?.length) return 'Todos os produtos';
  return cupom.eligibleProducts.map((produto) => produto.name).join(', ');
}

export function descricaoAcumulo(cupom: CheckoutCoupon): string {
  // O checkout aplica no máximo um cupom por pedido, inclusive quando o cadastro marca stackable.
  return cupom.stackable
    ? 'Marcado como acumulável no cadastro; neste checkout é aplicado um cupom por pedido.'
    : 'Não acumula com outros cupons.';
}

export function descricaoUso(cupom: CheckoutCoupon): string {
  if (cupom.usageLimit === null) return `Sem limite de utilizações (${cupom.usedCount} usado${cupom.usedCount === 1 ? '' : 's'}).`;
  return `${cupom.usedCount} de ${cupom.usageLimit} utilizações.`;
}

export function descricaoExclusividade(cupom: CheckoutCoupon): string {
  if (!cupom.exclusiveCustomers) return 'Todos os clientes';
  try {
    const bruto: unknown = JSON.parse(cupom.exclusiveCustomers);
    if (Array.isArray(bruto) && bruto.length) return bruto.map(String).join(', ');
  } catch {
    /* conteúdo inválido: exibe o bruto abaixo */
  }
  return cupom.exclusiveCustomers;
}
