/** Limite usado pelo resumo administrativo (`stock <= 5`). */
export const LIMITE_ESTOQUE_BAIXO = 5;

export type FiltroEstoque = 'todos' | 'indisponiveis' | 'baixo';

export function filtrarPorEstoque<T extends { stock: number }>(produtos: T[], filtro: FiltroEstoque): T[] {
  if (filtro === 'indisponiveis') return produtos.filter((produto) => produto.stock === 0);
  if (filtro === 'baixo') return produtos.filter((produto) => produto.stock <= LIMITE_ESTOQUE_BAIXO);
  return produtos;
}

export type ProdutoForm = { name: string; categoryId: number; price: string; stock: string };

export function validarProduto(form: ProdutoForm): string | null {
  if (form.name.trim().length < 2) return 'Informe o nome do produto (mínimo de 2 caracteres).';
  if (!Number.isInteger(form.categoryId) || form.categoryId <= 0) return 'Selecione uma categoria.';

  const preco = Number(form.price || 0);
  const estoque = Number(form.stock || 0);
  if (!Number.isFinite(preco) || preco < 0) return 'Informe um preço válido.';
  if (!Number.isInteger(estoque) || estoque < 0) return 'Informe um estoque válido (número inteiro).';

  return null;
}
