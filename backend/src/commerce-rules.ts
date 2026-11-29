/** Regras puras de preço, desconto e variantes, compartilhadas pelas rotas. */

/** Expressão SQL do preço efetivo: promo vale só quando é maior que zero e menor que o preço. */
export const SQL_PRECO_EFETIVO = 'CASE WHEN p.promo_price > 0 AND p.promo_price < p.price THEN p.promo_price ELSE p.price END';

export interface VariantRow {
  size: string;
  color: string;
  stock: number | null;
}

export function precoEfetivo(price: unknown, promoPrice?: unknown): number {
  const normal = Number(price);
  const promo = promoPrice === null || promoPrice === undefined || promoPrice === ''
    ? null
    : Number(promoPrice);
  if (!Number.isFinite(normal) || normal < 0) return 0;
  if (promo !== null && Number.isFinite(promo) && promo > 0 && promo < normal) {
    return Number(promo.toFixed(2));
  }
  return Number(normal.toFixed(2));
}

export function calcularDescontoCupom(params: {
  tipo: unknown;
  percent?: unknown;
  fixedValue?: unknown;
  base: number;
  teto?: number | null;
}): number {
  const base = Number.isFinite(Number(params.base)) ? Math.max(0, Number(params.base)) : 0;
  const valorBruto = params.tipo === 'fixed'
    ? Number(params.fixedValue)
    : base * Number(params.percent) / 100;
  if (!Number.isFinite(valorBruto) || valorBruto <= 0 || base <= 0) return 0;
  let desconto = Number(valorBruto.toFixed(2));
  const teto = Number(params.teto);
  if (Number.isFinite(teto) && teto > 0) desconto = Math.min(desconto, teto);
  return Number(Math.min(desconto, base).toFixed(2));
}

export function normalizarVariantes(json: unknown): VariantRow[] {
  if (typeof json !== 'string' || !json.trim()) return [];
  let bruto: unknown;
  try {
    bruto = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(bruto)) return [];
  const vistos = new Set<string>();
  const linhas: VariantRow[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== 'object') continue;
    const linha = item as Record<string, unknown>;
    const size = String(linha.size ?? '').trim().slice(0, 20);
    const color = String(linha.color ?? '').trim().slice(0, 40);
    if (!size || !color) continue;
    const chave = `${size.toLocaleLowerCase('pt-BR')}|${color.toLocaleLowerCase('pt-BR')}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const stockRaw = linha.stock;
    const stock = stockRaw === null || stockRaw === undefined || stockRaw === ''
      ? null
      : Number(stockRaw);
    linhas.push({
      size,
      color,
      stock: stock !== null && Number.isInteger(stock) && stock >= 0 ? stock : null,
    });
    if (linhas.length >= 100) break;
  }
  return linhas;
}

export function variantesParaFiltros(linhas: VariantRow[]): { sizes: string; colors: string } {
  const unicos = (valor: string) => valor.trim().toLocaleLowerCase('pt-BR');
  const sizes: string[] = [];
  const colors: string[] = [];
  const vistosSizes = new Set<string>();
  const vistosColors = new Set<string>();
  for (const linha of linhas) {
    if (linha.size && !vistosSizes.has(unicos(linha.size))) {
      vistosSizes.add(unicos(linha.size));
      sizes.push(linha.size);
    }
    if (linha.color && !vistosColors.has(unicos(linha.color))) {
      vistosColors.add(unicos(linha.color));
      colors.push(linha.color);
    }
  }
  return { sizes: sizes.join(','), colors: colors.join(',') };
}
