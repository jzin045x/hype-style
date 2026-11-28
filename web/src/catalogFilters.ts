/** Extrai as cores realmente cadastradas no atributo `colors` dos produtos. */
export function coresDisponiveis(produtos: Array<{ colors?: string | null }>): string[] {
  const vistas = new Set<string>();
  const cores: string[] = [];

  for (const produto of produtos) {
    for (const parte of String(produto.colors ?? '').split(',')) {
      // O backend remove espaços do valor cadastrado antes de comparar (FIND_IN_SET).
      const cor = parte.trim().replace(/ /g, '');
      if (!cor) continue;
      const chave = cor.toLocaleLowerCase('pt-BR');
      if (vistas.has(chave)) continue;
      vistas.add(chave);
      cores.push(cor);
    }
  }

  return cores;
}
