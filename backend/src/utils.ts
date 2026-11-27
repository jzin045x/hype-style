// Helpers compartilhados entre produtos e importação.

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface BrandRule {
  tokens: string[];
  brand: string;
  category: string;
}

// Marcas reconhecidas no nome do arquivo ou no texto lido da imagem (OCR).
const BRAND_RULES: BrandRule[] = [
  { tokens: ['nike'], brand: 'Nike', category: 'nike' },
  { tokens: ['adidas'], brand: 'Adidas', category: 'adidas' },
  { tokens: ['puma'], brand: 'Puma', category: 'puma' },
  { tokens: ['lacoste'], brand: 'Lacoste', category: 'lacoste' },
  { tokens: ['compacta'], brand: 'Compacta', category: 'compacta' },
];

interface TypeRule {
  tokens: string[];
  label: string;
  category: string;
}

// A ordem importa: "camisa polo" precisa ser encontrada antes de "camisa".
const TYPE_RULES: TypeRule[] = [
  { tokens: ['polo'], label: 'Camisa Polo', category: 'camisetas' },
  { tokens: ['camiseta', 'tshirt', 'tshirts', 'shirt', 'tee'], label: 'Camiseta', category: 'camisetas' },
  { tokens: ['camisa'], label: 'Camisa', category: 'camisetas' },
  { tokens: ['moletom', 'moleton', 'hoodie', 'sweat'], label: 'Moletom', category: 'moletons' },
  { tokens: ['bermuda', 'shorts'], label: 'Bermuda', category: 'bermudas' },
  { tokens: ['calca', 'pants', 'jeans'], label: 'Calça', category: 'calcas' },
  { tokens: ['jaqueta', 'jacket', 'casaco'], label: 'Jaqueta', category: 'jaquetas' },
  { tokens: ['tenis', 'sneaker', 'sapatilha'], label: 'Tênis', category: 'tenis' },
  { tokens: ['acessorio', 'bone', 'mochila', 'cinto', 'bolsa'], label: 'Acessório', category: 'acessorios' },
  { tokens: ['conjunto'], label: 'Conjunto', category: 'conjuntos' },
];

export interface Inference {
  name: string;
  brand: string | null;
  categorySlug: string | null;
  brandInferred: boolean;
  categoryInferred: boolean;
}

function normalizedWords(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function matches(words: string[], tokens: string[]): boolean {
  return words.some((word) => tokens.some((token) => word.startsWith(token)));
}

/**
 * Monta o nome no formato "Tipo Marca" a partir do nome do arquivo e do texto
 * lido na imagem. Marca não reconhecida fica null: nunca é inventada.
 * Não infere preço, tamanho, cor ou estoque.
 */
export function inferMetadata(fileName: string, ocrText = ''): Inference {
  const words = normalizedWords(`${fileName} ${ocrText}`);
  const brandRule = BRAND_RULES.find((rule) => matches(words, rule.tokens));
  const typeRule = TYPE_RULES.find((rule) => matches(words, rule.tokens));

  const brand = brandRule?.brand ?? null;
  const name = [typeRule?.label, brand].filter(Boolean).join(' ') || 'Produto importado';

  return {
    name,
    brand,
    categorySlug: typeRule?.category ?? brandRule?.category ?? null,
    brandInferred: Boolean(brand),
    categoryInferred: Boolean(typeRule || brandRule),
  };
}
