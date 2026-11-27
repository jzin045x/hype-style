/**
 * HYPE FIND — busca real no catálogo da HYPE STYLE.
 *
 * Fontes externas não têm integração configurada: o status devolvido ao
 * navegador é explícito e nenhum resultado é inventado. A foto enviada pelo
 * usuário é usada para extrair a cor dominante no navegador; no banco fica
 * apenas o hash da imagem, nunca a imagem (que pode conter dados pessoais).
 */
import { createHash } from 'node:crypto';
import { Router } from 'express';
import type { ResultSetHeader } from 'mysql2';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { arquivoValido } from '../utils/image.js';
import { analisarBusca, selecionarColecoesIlustrativas, selecionarReferenciasIlustrativas } from '../hype-find-references.js';

export const hypeFindRouter = Router();

// O status é somente leitura e não traz dados pessoais: fica antes do
// requireAuth para que a honestidade das fontes externas seja verificável
// sem login. Histórico e busca continuam protegidos pela middleware abaixo.
hypeFindRouter.get('/status', (_req, res) => {
  res.json({ ...statusExterno(), buscaInterna: 'disponivel' });
});

hypeFindRouter.use(requireAuth);

/** Paleta usada tanto no navegador quanto no filtro do catálogo. */
export const CORES_PERMITIDAS = [
  'Preto', 'Branco', 'Cinza', 'Azul', 'Vermelho', 'Verde',
  'Amarelo', 'Laranja', 'Rosa', 'Roxo', 'Marrom', 'Bege',
] as const;

export function normalizarCor(valor: string | null | undefined): string | null {
  if (typeof valor !== 'string') return null;
  const alvo = valor.trim().replace(/\s+/g, ' ').toLowerCase();
  return CORES_PERMITIDAS.find((cor) => cor.toLowerCase() === alvo) ?? null;
}

/** Tipos de peça que a ferramenta sabe filtrar, alinhados ao catálogo. */
export type GrupoHypeFind = 'roupas' | 'tenis';

/** Remove acentos para aceitar "roupa", "roupas", "tênis", "tenis", etc. */
function semAcento(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizarGrupo(valor: string | null | undefined): GrupoHypeFind | null {
  if (typeof valor !== 'string') return null;
  const alvo = semAcento(valor);
  if (['roupa', 'roupas', 'vestuario', 'vestimenta', 'moda'].includes(alvo)) return 'roupas';
  if (['tenis', 'calcado', 'calcados', 'sapato', 'sapatos'].includes(alvo)) return 'tenis';
  return null;
}

/** Um termo genérico como "roupa" também é tratado como filtro de tipo. */
export function termoParaGrupo(termo: string | null | undefined): GrupoHypeFind | null {
  return normalizarGrupo(termo);
}

export function statusExterno(): {
  status: 'sem_integracao';
  mensagem: string;
  fontes: string[];
} {
  return {
    status: 'sem_integracao',
    mensagem: 'Nenhuma integração externa configurada. Os resultados vêm apenas do catálogo HYPE STYLE.',
    fontes: [],
  };
}

/** Foto de busca aceita só imagem; PDF é exclusivo do comprovante de doador. */
export function fotoValida(dataUrl: string): boolean {
  return typeof dataUrl === 'string' && arquivoValido(dataUrl, false);
}

export const buscaSchema = z.object({
  termo: z.string().trim().min(1).max(120).optional(),
  cor: z.string().trim().min(1).max(24).optional(),
  grupo: z.string().trim().min(1).max(24).optional(),
  foto: z.string().optional(),
}).superRefine((valor, ctx) => {
  if (!valor.termo && !valor.cor && !valor.grupo && !valor.foto) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Informe um tipo, termo, cor ou foto.' });
  }
  if (valor.cor && !normalizarCor(valor.cor)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['cor'], message: 'Cor não reconhecida.' });
  }
  if (valor.grupo && !normalizarGrupo(valor.grupo)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['grupo'], message: 'Tipo de peça não reconhecido.' });
  }
  if (valor.foto && !fotoValida(valor.foto)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['foto'],
      message: 'Foto inválida. Use PNG, JPG ou WebP de até 1,5 MB.',
    });
  }
});

interface ResultadoCatalogo {
  id: number;
  name: string;
  slug: string;
  price: number | string;
  image_url: string;
  brand: string | null;
  colors: string | null;
  sizes: string | null;
  stock: number | string;
  category_name: string | null;
  category_slug: string | null;
}

export interface ResultadoHypeFindPublico {
  id: number;
  name: string;
  slug: string;
  price: number;
  image_url: string;
  brand: string | null;
  colors: string[];
  sizes: string[];
  stock: number;
  category: string | null;
  similarity: number;
  similarityLabel: string;
  available: boolean;
}

interface BuscaCatalogo {
  itens: ResultadoHypeFindPublico[];
  total: number;
}

const SLUGS_ROUPAS = "'camisetas','moletons','jaquetas','calcas','conjuntos','bermudas'";

function parseLista(valor: string | null | undefined): string[] {
  if (!valor) return [];
  const bruto = valor.trim();
  if (!bruto) return [];
  if (bruto.startsWith('[')) {
    try {
      const parsed = JSON.parse(bruto);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch { /* cai para CSV */ }
  }
  return bruto.split(',').map((v) => v.trim()).filter(Boolean);
}

function calcularSimilaridade(item: ResultadoCatalogo, termo?: string, cor?: string | null, grupo?: GrupoHypeFind | null): { score: number; label: string } {
  let score = 35; // base: está no catálogo ativo e passou no filtro
  const cores = parseLista(item.colors).map((c) => normalizarCor(c) ?? c.toLowerCase());
  const texto = `${item.name} ${item.brand ?? ''} ${item.category_name ?? ''}`.toLowerCase();
  if (cor) {
    const corNorm = normalizarCor(cor);
    if (corNorm && cores.some((c) => (normalizarCor(c) ?? c.toLowerCase()) === corNorm)) score += 35;
  }
  if (termo) {
    const t = termo.toLowerCase().trim();
    if (t && texto.includes(t)) score += 20;
    if (t && (item.brand ?? '').toLowerCase().includes(t)) score += 10;
  }
  if (grupo) score += 10;
  if (Number(item.stock) > 0) score += 5;
  score = Math.max(0, Math.min(99, score));
  const label = score >= 75 ? 'Alta' : score >= 50 ? 'Média' : 'Baixa';
  return { score, label };
}

async function buscarNoCatalogo(
  termo?: string,
  cor?: string | null,
  grupo?: GrupoHypeFind | null,
): Promise<BuscaCatalogo> {
  const where = ["p.active = 1", "p.status = 'published'"];
  const params: Record<string, string> = {};
  if (grupo === 'roupas') {
    where.push(`c.slug IN (${SLUGS_ROUPAS})`);
  }
  if (grupo === 'tenis') {
    where.push("c.slug = 'tenis'");
  }
  if (termo) {
    where.push('(p.name LIKE :termo OR p.description LIKE :termo OR p.brand LIKE :termo)');
    params.termo = `%${termo}%`;
  }
  if (cor) {
    where.push("FIND_IN_SET(:cor, REPLACE(COALESCE(p.colors, ''), ' ', '')) > 0");
    params.cor = cor;
  }

  const filtro = where.join(' AND ');
  const [contagem] = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE ${filtro}`,
    params,
  );
  const itens = await query<ResultadoCatalogo[]>(
    `SELECT p.id, p.name, p.slug, p.price, p.image_url, p.brand, p.colors, p.sizes, p.stock,
            c.name AS category_name, c.slug AS category_slug
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE ${filtro}
     ORDER BY p.created_at DESC LIMIT 24`,
    params,
  );
  const publicos: ResultadoHypeFindPublico[] = itens.map((item) => {
    const sim = calcularSimilaridade(item, termo, cor, grupo);
    const stock = Number(item.stock ?? 0);
    return {
      id: Number(item.id),
      name: item.name,
      slug: item.slug,
      price: Number(item.price),
      image_url: item.image_url,
      brand: item.brand ?? null,
      colors: parseLista(item.colors),
      sizes: parseLista(item.sizes),
      stock,
      category: item.category_name ?? null,
      similarity: sim.score,
      similarityLabel: sim.label,
      available: stock > 0,
    };
  }).sort((a, b) => b.similarity - a.similarity || a.price - b.price);
  return { itens: publicos, total: Number(contagem?.total ?? 0) };
}

hypeFindRouter.post('/', async (req, res) => {
  try {
    const dados = buscaSchema.parse(req.body);
    const grupoTermo = termoParaGrupo(dados.termo);
    const grupo = normalizarGrupo(dados.grupo) ?? grupoTermo;
    // "roupa" e "tênis" são sinônimos de tipo, não de nome de produto.
    const termo = grupoTermo ? undefined : dados.termo;
    const cor = normalizarCor(dados.cor);
    const fotoHash = dados.foto
      ? createHash('sha256').update(Buffer.from(dados.foto.slice(dados.foto.indexOf(',') + 1), 'base64')).digest('hex')
      : null;
    const { itens, total } = await buscarNoCatalogo(termo, cor, grupo);
    const analise = analisarBusca({ termo: termo ?? null, cor, grupo, temFoto: Boolean(fotoHash) });
    if (cor && dados.foto) analise.cor.origem = 'heuristica_foto';
    const referenciasIlustrativas = selecionarReferenciasIlustrativas({ termo: termo ?? null, cor, grupo });
    const colecoesIlustrativas = selecionarColecoesIlustrativas({ termo: termo ?? null, cor, grupo });
    const produtosReais = itens.map((item) => ({ ...item, kind: 'REAL' as const }));
    const filtrosAplicaveis = {
      categorias: Array.from(new Set(itens.map((i) => i.category).filter(Boolean) as string[])).sort(),
      cores: Array.from(new Set(itens.flatMap((i) => i.colors))).sort(),
      estilos: Array.from(new Set([...referenciasIlustrativas.map((r) => r.estilo), ...colecoesIlustrativas.map((c) => c.estilo)])).sort(),
    };
    const inserido = await query<ResultSetHeader>(
      `INSERT INTO hype_find_searches (user_id, termo, cor, grupo, foto_hash, resultados_json, total)
       VALUES (:userId, :termo, :cor, :grupo, :fotoHash, :resultados, :total)`,
      {
        userId: req.user!.id,
        termo: termo ?? null,
        cor,
        grupo,
        fotoHash,
        resultados: JSON.stringify({ produtosReais, referenciasIlustrativas, colecoesIlustrativas, analise }),
        total,
      },
    );
    res.json({
      id: Number(inserido.insertId),
      termo: termo ?? null,
      cor,
      grupo,
      temFoto: Boolean(fotoHash),
      total,
      exibidos: itens.length,
      resultados: produtosReais,
      produtosReais,
      referenciasIlustrativas,
      colecoesIlustrativas,
      analise,
      filtrosAplicaveis,
      externo: statusExterno(),
      observacao: total > itens.length
        ? `Mostrando ${itens.length} de ${total} produtos reais encontrados no catálogo HYPE STYLE. Coleções/marcas externas exibidas aqui são ilustrativas (demonstração da visão). Nenhuma loja externa foi consultada.`
        : 'Resultados reais do catálogo HYPE STYLE. Coleções/marcas e referências ilustrativas são demonstração visual da visão HYPE FIND: sem preço, estoque, loja ou link de compra. Nenhuma loja externa foi consultada.',
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao buscar no HYPE FIND:', error);
    res.status(500).json({ error: 'Não foi possível realizar a busca.' });
  }
});

interface BuscaSalva {
  id: number;
  termo: string | null;
  cor: string | null;
  grupo: GrupoHypeFind | null;
  total: number | string;
  tem_foto: number;
  created_at: string;
}

hypeFindRouter.get('/me', async (req, res) => {
  try {
    const buscas = await query<BuscaSalva[]>(
      `SELECT id, termo, cor, grupo, total, (foto_hash IS NOT NULL) AS tem_foto, created_at
       FROM hype_find_searches WHERE user_id = :userId ORDER BY id DESC LIMIT 20`,
      { userId: req.user!.id },
    );
    res.json(buscas.map((busca) => ({
      id: busca.id,
      termo: busca.termo,
      cor: busca.cor,
      grupo: busca.grupo,
      total: Number(busca.total),
      temFoto: Boolean(busca.tem_foto),
      createdAt: busca.created_at,
    })));
  } catch (error) {
    console.error('Erro ao listar buscas do HYPE FIND:', error);
    res.status(500).json({ error: 'Não foi possível carregar o histórico.' });
  }
});
