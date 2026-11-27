import type { CartItem } from '../api';

/** Chave temporária da compra direta: não é usada para itens do carrinho. */
export const DIRECT_KEY = 'hypestyle_compra_direta';
export const DIRECT_PARAM = 'direta';

export interface DirectItem {
  productId: number;
  quantity: number;
  size: string;
  name: string;
  slug: string;
  price: number;
  imageUrl: string;
}

interface Handoff {
  token: string;
  items: DirectItem[];
}

function novoToken(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Guarda a compra direta antes de sair da página do produto.
 * O token impede que uma visita posterior ao checkout reaproveite itens antigos.
 */
export function guardarCompraDireta(itens: DirectItem[]): string {
  const token = novoToken();
  try {
    sessionStorage.setItem(DIRECT_KEY, JSON.stringify({ token, items: itens } satisfies Handoff));
  } catch {
    /* sessão sem storage: o estado da navegação ainda pode conduzir o checkout */
  }
  return token;
}

function itemValido(valor: unknown): valor is DirectItem {
  if (!valor || typeof valor !== 'object') return false;
  const item = valor as Record<string, unknown>;
  return typeof item.productId === 'number' && Number.isInteger(item.productId) && item.productId > 0
    && typeof item.quantity === 'number' && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99
    && typeof item.size === 'string' && item.size.length <= 10
    && typeof item.name === 'string' && item.name.length > 0 && item.name.length <= 160
    && typeof item.slug === 'string' && item.slug.length <= 200
    && typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
    && typeof item.imageUrl === 'string' && item.imageUrl.length <= 1000;
}

/** Valida itens vindos da sessão ou do estado da navegação. */
export function itensValidados(valor: unknown): DirectItem[] | null {
  if (!Array.isArray(valor) || valor.length === 0 || !valor.every(itemValido)) return null;
  return valor;
}

/** Lê o handoff apenas quando o token da navegação confere com o guardado. */
export function lerCompraDireta(token: string | null): DirectItem[] | null {
  if (!token) return null;
  try {
    const bruto = sessionStorage.getItem(DIRECT_KEY);
    if (!bruto) return null;
    const dados = JSON.parse(bruto) as Partial<Handoff>;
    if (!dados || dados.token !== token) return null;
    return itensValidados(dados.items);
  } catch {
    return null;
  }
}

export function limparCompraDireta(): void {
  try {
    sessionStorage.removeItem(DIRECT_KEY);
  } catch {
    /* sem storage para limpar */
  }
}

/** Adapta a compra direta para os componentes existentes do resumo do checkout. */
export function comoItensDeResumo(itens: DirectItem[]): CartItem[] {
  return itens.map((item, indice) => ({
    id: indice + 1,
    product_id: item.productId,
    quantity: item.quantity,
    name: item.name,
    slug: item.slug,
    price: item.price,
    image_url: item.imageUrl,
    stock: item.quantity,
    subtotal: Number((item.price * item.quantity).toFixed(2)),
    size: item.size || null,
  }));
}
