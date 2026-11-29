import { createElement, useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { api, imageUrl, money, priceLabel, type AdminCategory, type AdminCoupon, type AdminCouponInput, type AdminHypeFindSearch, type AdminHypeFindSettings, type AdminHypeFindStats, type AdminMeuCatalogoStats, type AdminSummary, type AdminUser, type Banner, type Category, type ImportResult, type OrderDetail, type Product, type ProductImage, type ProductVariantInput, type SiteAsset, type SiteConfigData } from '../api';
import { GRUPOS_TEXTO, SLOTS_IMAGEM_HOME, SLOTS_LOGO, TEXTOS_PADRAO, mesclarConteudoEditado, validarTextosSite, type ChaveTexto, type SlotLogo } from '../content-defaults';
import { bannerInputDoFormulario, bannerVazio, formularioDeBanner, linkBannerValido, textosDaHome, type BannerFormState } from '../adminHelpers';
import { notificarConteudoAlterado } from '../content';
import { DEFAULT_CONFIG, notifySiteConfigUpdated } from '../site-config';
import { Button, EmptyView, Field, LoadingView, StatusPill } from '../components';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { C, s } from '../theme';
import { filtrarPorEstoque, LIMITE_ESTOQUE_BAIXO, validarProduto, type FiltroEstoque } from '../adminFilters';

type Tab = 'resumo' | 'produtos' | 'categorias' | 'banners' | 'importar' | 'revisao' | 'pedidos' | 'cupons' | 'usuarios' | 'conteudo' | 'config' | 'hypefind' | 'meucatalogo';
type AdminOrder = OrderDetail & { customer: string };

type CouponForm = {
  code: string;
  discountType: 'percent' | 'fixed';
  percent: string;
  fixedValue: string;
  active: boolean;
  minValue: string;
  maxDiscount: string;
  validFrom: string;
  validUntil: string;
  usageLimit: string;
  eligibleProducts: string;
  eligibleCategories: string;
  exclusiveCustomers: string;
  stackable: boolean;
  conditionsText: string;
};

const cupomVazio: CouponForm = {
  code: '', discountType: 'percent', percent: '', fixedValue: '', active: true, minValue: '0', maxDiscount: '',
  validFrom: '', validUntil: '', usageLimit: '', eligibleProducts: '',
  eligibleCategories: '', exclusiveCustomers: '', stackable: false, conditionsText: '',
};

function listaIds(texto: string): number[] | null {
  const ids = texto.split(',').map((valor) => Number(valor.trim()))
    .filter((valor) => Number.isInteger(valor) && valor > 0);
  return ids.length ? [...new Set(ids)] : null;
}

function listaClientes(texto: string): Array<number | string> | null {
  const valores = texto.split(',').map((valor) => valor.trim()).filter(Boolean)
    .map((valor) => (/^\d+$/.test(valor) ? Number(valor) : valor));
  return valores.length ? valores : null;
}

function paraFormulario(cupom: AdminCoupon): CouponForm {
  return {
    code: cupom.code,
    discountType: cupom.discount_type === 'fixed' ? 'fixed' : 'percent',
    percent: String(cupom.percent),
    fixedValue: cupom.fixed_value === null || cupom.fixed_value === undefined ? '' : String(cupom.fixed_value),
    active: Boolean(cupom.active),
    minValue: String(cupom.min_value ?? 0),
    maxDiscount: cupom.max_discount === null || cupom.max_discount === undefined ? '' : String(cupom.max_discount),
    validFrom: cupom.valid_from ?? '',
    validUntil: cupom.valid_until ?? '',
    usageLimit: cupom.usage_limit === null || cupom.usage_limit === undefined ? '' : String(cupom.usage_limit),
    eligibleProducts: cupom.eligible_products ?? '',
    eligibleCategories: cupom.eligible_categories ?? '',
    exclusiveCustomers: cupom.exclusive_customers ?? '',
    stackable: Boolean(cupom.stackable),
    conditionsText: cupom.conditions_text ?? '',
  };
}

const emptyForm = {
  name: '', categoryId: 0, description: '', price: '', promoPrice: '', sortOrder: '0', stock: '',
  imageUrl: '', badge: '', featured: false, active: true,
  brand: '', sizes: '', colors: '', status: 'draft' as 'draft' | 'published',
};

function variantesDoProduto(produto: Product): ProductVariantInput[] {
  if (!produto.variants_json) return [];
  try {
    const bruto: unknown = JSON.parse(produto.variants_json);
    if (!Array.isArray(bruto)) return [];
    return bruto.filter((item): item is ProductVariantInput =>
      Boolean(item && typeof item.size === 'string' && typeof item.color === 'string'));
  } catch {
    return [];
  }
}

export function AdminScreen() {
  const { isAdmin, user } = useAuth();
  const { show } = useToast();
  const [tab, setTab] = useState<Tab>('resumo');
  const [filtroEstoque, setFiltroEstoque] = useState<FiltroEstoque>('todos');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderDetail, setOrderDetail] = useState<any | null>(null);
  const [orderLoadingId, setOrderLoadingId] = useState<number | null>(null);
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled'>('all');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cupons, setCupons] = useState<AdminCoupon[]>([]);
  const [cupomEditando, setCupomEditando] = useState<string | null>(null);
  const [cupomForm, setCupomForm] = useState<CouponForm>({ ...cupomVazio });
  const [cupomFormAberto, setCupomFormAberto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hypeFindStats, setHypeFindStats] = useState<AdminHypeFindStats | null>(null);
  const [hypeFindSearches, setHypeFindSearches] = useState<AdminHypeFindSearch[]>([]);
  const [hypeFindSettings, setHypeFindSettings] = useState<AdminHypeFindSettings | null>(null);
  const [meuCatalogoStats, setMeuCatalogoStats] = useState<AdminMeuCatalogoStats | null>(null);
  const [hypeFindError, setHypeFindError] = useState('');
  const [meuCatalogoError, setMeuCatalogoError] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [variantesForm, setVariantesForm] = useState<ProductVariantInput[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [extraImages, setExtraImages] = useState<ProductImage[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const extraInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [textosSite, setTextosSite] = useState<Record<string, string>>({});
  const [assetsSite, setAssetsSite] = useState<SiteAsset[]>([]);
  const [salvandoConteudo, setSalvandoConteudo] = useState(false);
  const [slotEnviando, setSlotEnviando] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [novoTextoChave, setNovoTextoChave] = useState('');
  const [novoTextoValor, setNovoTextoValor] = useState('');
  const [novoSlotNome, setNovoSlotNome] = useState('');
  const [siteCfg, setSiteCfg] = useState<SiteConfigData | null>(null);
  const [siteCfgHistory, setSiteCfgHistory] = useState<Array<{ id: number; action: string; created_at: string }>>([]);
  const [siteCfgLoading, setSiteCfgLoading] = useState(false);
  const [siteCfgError, setSiteCfgError] = useState('');
  const [siteCfgSaving, setSiteCfgSaving] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [siteDbStatus, setSiteDbStatus] = useState<import('../api').SiteConfigDbStatus | null>(null);
  const [siteDbLoading, setSiteDbLoading] = useState(false);
  const blockImageInputRef = useRef<HTMLInputElement | null>(null);
  const [blockImageTarget, setBlockImageTarget] = useState<{ pIdx: number; bIdx: number } | null>(null);
  const bannerImageInputRef = useRef<HTMLInputElement | null>(null);
  const [categoriasAdmin, setCategoriasAdmin] = useState<AdminCategory[]>([]);
  const [categoriaForm, setCategoriaForm] = useState({ name: '', slug: '', active: true, sortOrder: '0' });
  const [categoriaEditando, setCategoriaEditando] = useState<number | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannerForm, setBannerForm] = useState<BannerFormState>({ ...bannerVazio });
  const [bannerEditando, setBannerEditando] = useState<number | null>(null);
  const [previewLargura, setPreviewLargura] = useState<number | null>(null);
  const textosRef = useRef(textosSite);
  const assetsRef = useRef(assetsSite);

  const drafts = products.filter((product) => product.status === 'draft');
  const produtosVisiveis = filtrarPorEstoque(products, filtroEstoque);

  const load = useCallback(async () => {
    if (!isAdmin) { setLoading(false); return; }
    setLoading(true);
    setError('');
    setHypeFindError('');
    setMeuCatalogoError('');
    try {
      // Cada fonte é independente: a falha de uma API opcional não pode apagar as demais.
      const [s, p, o, u, c, cp, ca, ba] = await Promise.allSettled([
        api.adminSummary(), api.adminProducts(), api.adminOrders(), api.adminUsers(), api.categories(), api.adminCoupons(),
        api.adminCategories(), api.adminBanners(),
      ]);
      if (s.status === 'fulfilled') setSummary(s.value); else setError((s.reason as Error)?.message || 'Não foi possível carregar o resumo.');
      if (p.status === 'fulfilled') setProducts(p.value); else setError((prev) => prev || 'Não foi possível carregar os produtos.');
      if (o.status === 'fulfilled') setOrders(o.value as unknown as AdminOrder[]); else setError((prev) => prev || 'Não foi possível carregar os pedidos.');
      if (u.status === 'fulfilled') setUsers(u.value); else setError((prev) => prev || 'Não foi possível carregar os usuários.');
      if (c.status === 'fulfilled') setCategories(c.value); else setError((prev) => prev || 'Não foi possível carregar as categorias.');
      // Cupons são opcionais: sem eles o restante do painel continua utilizável.
      if (cp.status === 'fulfilled') setCupons(cp.value);
      if (ca.status === 'fulfilled') setCategoriasAdmin(ca.value);
      else setError((prev) => prev || (ca.reason as Error)?.message || 'Não foi possível carregar as categorias administradas.');
      if (ba.status === 'fulfilled') setBanners(ba.value);
      else setError((prev) => prev || (ba.reason as Error)?.message || 'Não foi possível carregar os banners.');
    } finally {
      setLoading(false);
    }

    const [hfStats, hfSearches, hfSettings, mcStats] = await Promise.allSettled([
      api.adminHypeFindStats(),
      api.adminHypeFindSearches(),
      api.adminHypeFindSettings(),
      api.adminMeuCatalogoStats(),
    ]);
    if (hfStats.status === 'fulfilled') setHypeFindStats(hfStats.value); else setHypeFindError((hfStats.reason as Error)?.message || 'Não foi possível carregar estatísticas do HYPE FIND.');
    if (hfSearches.status === 'fulfilled') setHypeFindSearches(hfSearches.value); else setHypeFindError((prev) => prev || (hfSearches.reason as Error)?.message || 'Não foi possível carregar buscas do HYPE FIND.');
    if (hfSettings.status === 'fulfilled') setHypeFindSettings(hfSettings.value); else setHypeFindError((prev) => prev || (hfSettings.reason as Error)?.message || 'Não foi possível carregar configurações do HYPE FIND.');
    if (mcStats.status === 'fulfilled') setMeuCatalogoStats(mcStats.value); else setMeuCatalogoError((mcStats.reason as Error)?.message || 'Não foi possível carregar estatísticas do Meu Catálogo.');
  }, [isAdmin]);

  useEffect(() => { void load(); }, [load]);

  const carregarConteudo = useCallback(async () => {
    try {
      const dados = await api.content();
      textosRef.current = dados.texts ?? {};
      assetsRef.current = dados.assets ?? [];
      setTextosSite(textosRef.current);
      setAssetsSite(assetsRef.current);
    } catch {
      // Sem conexão, os valores padrão continuam valendo.
    }
  }, []);

  useEffect(() => { void carregarConteudo(); }, [carregarConteudo]);
  useEffect(() => { textosRef.current = textosSite; }, [textosSite]);
  useEffect(() => { assetsRef.current = assetsSite; }, [assetsSite]);

  const carregarSiteConfig = useCallback(async () => {
    setSiteCfgLoading(true);
    setSiteCfgError('');
    try {
      const dados = await api.adminSiteConfig();
      setSiteCfg(mesclarConteudoEditado(dados.draft ?? dados.config ?? {}, textosRef.current, assetsRef.current));
      setSiteCfgHistory(dados.history ?? []);
    } catch (err) {
      const mensagem = (err as Error).message || 'Não foi possível carregar as configurações.';
      setSiteCfg(null);
      setSiteCfgError(mensagem);
      show(mensagem);
    } finally {
      setSiteCfgLoading(false);
    }
  }, [show]);

  const carregarDbStatus = useCallback(async () => {
    setSiteDbLoading(true);
    try {
      const dados = await api.siteConfigDbStatus();
      setSiteDbStatus(dados);
    } catch (err) {
      show((err as Error).message);
    } finally {
      setSiteDbLoading(false);
    }
  }, [show]);

  useEffect(() => { if (isAdmin) void carregarSiteConfig(); }, [isAdmin, carregarSiteConfig]);
  useEffect(() => { if (isAdmin && tab === 'config') void carregarDbStatus(); }, [isAdmin, tab, carregarDbStatus]);

  async function salvarSiteConfig(publicar = false): Promise<boolean> {
    if (!siteCfg || siteCfgSaving) return false;
    setSiteCfgSaving(true);
    try {
      const textos = textosDaHome(siteCfg);
      if (Object.keys(textos).length) {
        const invalido = validarTextosSite(textos);
        if (invalido) { show(invalido, true); return false; }
      }
      await api.saveSiteConfig(siteCfg);
      if (publicar) {
        if (Object.keys(textos).length) {
          await api.saveContent(textos);
          textosRef.current = { ...textosRef.current, ...textos };
          setTextosSite(textosRef.current);
          notificarConteudoAlterado();
        }
        await api.publishSiteConfig();
        notifySiteConfigUpdated();
        show('Configurações publicadas. O site já foi atualizado.');
      } else {
        show('Rascunho salvo.');
      }
      await carregarSiteConfig();
      return true;
    } catch (err) {
      show((err as Error).message, true);
      return false;
    } finally {
      setSiteCfgSaving(false);
    }
  }

  async function abrirPreview(largura: number) {
    if (previewLargura !== null) { setPreviewLargura(largura); return; }
    if (await salvarSiteConfig(false)) setPreviewLargura(largura);
  }

  async function recarregarAdmin() {
    const [cats, produtos, bannersSalvos] = await Promise.allSettled([
      api.adminCategories(), api.adminProducts(), api.adminBanners(),
    ]);
    if (cats.status === 'fulfilled') setCategoriasAdmin(cats.value);
    if (produtos.status === 'fulfilled') setProducts(produtos.value);
    if (bannersSalvos.status === 'fulfilled') setBanners(bannersSalvos.value);
  }

  function limparCategoria() {
    setCategoriaEditando(null);
    setCategoriaForm({ name: '', slug: '', active: true, sortOrder: '0' });
  }

  function editarCategoria(cat: AdminCategory) {
    setCategoriaEditando(cat.id);
    setCategoriaForm({ name: cat.name, slug: cat.slug, active: Boolean(cat.active), sortOrder: String(cat.sort_order ?? 0) });
  }

  async function salvarCategoria() {
    const name = categoriaForm.name.trim();
    if (name.length < 2) { show('Informe um nome com pelo menos 2 caracteres.', true); return; }
    const slug = categoriaForm.slug.trim() || undefined;
    try {
      const opcoes = { active: categoriaForm.active, sortOrder: Number(categoriaForm.sortOrder || 0) };
      if (categoriaEditando) await api.adminUpdateCategory(categoriaEditando, { name, slug, ...opcoes });
      else await api.adminCreateCategory(name, slug, opcoes);
      show('Categoria salva.');
      limparCategoria();
      await recarregarAdmin();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function excluirCategoria(cat: AdminCategory) {
    if (!window.confirm(`Excluir a categoria "${cat.name}"?`)) return;
    let targetCategoryId: number | undefined;
    if (cat.productCount > 0) {
      const resposta = window.prompt(
        `Esta categoria tem ${cat.productCount} produto(s). Informe o ID da categoria que receberá esses produtos:`,
      );
      if (!resposta) return;
      targetCategoryId = Number(resposta.trim());
      if (!Number.isInteger(targetCategoryId) || targetCategoryId <= 0) {
        show('Informe um ID de categoria válido.', true);
        return;
      }
    }
    try {
      await api.adminDeleteCategory(cat.id, targetCategoryId);
      show('Categoria excluída.');
      if (categoriaEditando === cat.id) limparCategoria();
      await recarregarAdmin();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  function limparBanner() {
    setBannerEditando(null);
    setBannerForm({ ...bannerVazio });
  }

  function setBannerCampo<K extends keyof BannerFormState>(campo: K, valor: BannerFormState[K]) {
    setBannerForm((atual) => ({ ...atual, [campo]: valor }));
  }

  function editarBanner(banner: Banner) {
    setBannerEditando(banner.id);
    setBannerForm(formularioDeBanner(banner));
  }

  async function salvarBanner() {
    const titulo = bannerForm.title.trim();
    if (!titulo) { show('Informe o título do banner.', true); return; }
    if (!linkBannerValido(bannerForm.linkTo.trim())) {
      show('O link do banner deve ser uma rota interna (ex.: /catalogo).', true);
      return;
    }
    const dados = { ...bannerInputDoFormulario(bannerForm), title: titulo };
    try {
      if (bannerEditando) await api.adminUpdateBanner(bannerEditando, dados);
      else await api.adminCreateBanner(dados);
      show('Banner salvo.');
      limparBanner();
      await recarregarAdmin();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function enviarImagemBanner(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    try {
      const resposta = await api.adminUploadBanner(arquivo);
      setBannerForm((atual) => ({ ...atual, imageUrl: resposta.imageUrl }));
      show('Imagem enviada. Salve o banner para aplicar.');
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function alternarBanner(banner: Banner) {
    try {
      await api.adminBannerStatus(banner.id, !banner.active);
      await recarregarAdmin();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function excluirBanner(banner: Banner) {
    if (!window.confirm(`Excluir o banner "${banner.title}"?`)) return;
    try {
      await api.adminDeleteBanner(banner.id);
      show('Banner excluído.');
      if (bannerEditando === banner.id) limparBanner();
      await recarregarAdmin();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function restaurarSiteConfig(id: number) {
    if (!window.confirm('Restaurar este snapshot para o rascunho?')) return;
    try {
      await api.restoreSiteConfig(id);
      await carregarSiteConfig();
      show('Snapshot restaurado no rascunho. Publique para aplicar no site.');
    } catch (err) {
      show((err as Error).message);
    }
  }

  function abrirUploadBloco(pIdx: number, bIdx: number) {
    setBlockImageTarget({ pIdx, bIdx });
    blockImageInputRef.current?.click();
  }

  async function enviarImagemBloco(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    const target = blockImageTarget;
    evento.target.value = '';
    if (!arquivo || !target) return;
    try {
      const res = await api.uploadSiteConfigImage(arquivo);
      setSiteCfg((prev: any) => {
        if (!prev) return prev;
        const pages = Array.isArray(prev.customPages) ? [...prev.customPages] : [];
        const pg = { ...(pages[target.pIdx] ?? {}) };
        const blocks = Array.isArray(pg.blocks) ? [...pg.blocks] : [];
        blocks[target.bIdx] = { ...(blocks[target.bIdx] ?? {}), image: res.url };
        pg.blocks = blocks;
        pages[target.pIdx] = pg;
        return { ...prev, customPages: pages };
      });
      show('Imagem enviada ao bloco. Salve o rascunho para persistir.');
    } catch (err) {
      show((err as Error).message);
    } finally {
      setBlockImageTarget(null);
    }
  }

  async function uploadHomeSectionImage(secIdx: number, key: string, file: File) {
    try {
      const res = await api.uploadSiteConfigImage(file);
      setSiteCfg((prev: any) => {
        if (!prev) return prev;
        const next = Array.isArray(prev.homeSections) ? [...prev.homeSections] : [];
        const sec = { ...(next[secIdx] ?? {}) };
        sec.content = { ...(sec.content ?? {}), [key]: res.url };
        next[secIdx] = sec;
        return { ...prev, homeSections: next };
      });
      show('Imagem enviada. Salve o rascunho para persistir.');
    } catch (err) {
      show((err as Error).message);
    }
  }

  function textoAtual(chave: string): string {
    return textosSite[chave] ?? (TEXTOS_PADRAO as Record<string, string>)[chave] ?? '';
  }

  function AssetPorSlot(slot: string): SiteAsset | undefined {
    return assetsSite.find((item) => item.slot === slot);
  }

  async function salvarTextos() {
    if (salvandoConteudo) return;
    const textos: Record<string, string> = { ...textosSite };
    const invalido = validarTextosSite(textos);
    if (invalido) { show(invalido); return; }
    setSalvandoConteudo(true);
    try {
      await api.saveContent(textos);
      notificarConteudoAlterado();
      show('Textos salvos. A loja já mostra as novidades.');
    } catch (err) {
      show((err as Error).message);
    } finally {
      setSalvandoConteudo(false);
    }
  }

  async function salvarPosicao(slot: string, posX: number, posY: number, widthPct: number) {
    try {
      await api.saveAssetPositions([{ slot, posX, posY, widthPct, imageUrl: '', positioned: true, visible: true }]);
      notificarConteudoAlterado();
      await carregarConteudo();
      show(`Posição de ${SLOTS_LOGO.find((item) => item.slot === slot)?.rotulo ?? slot} salva.`);
    } catch (err) {
      show((err as Error).message);
    }
  }

  function abrirUpload(slot: string) {
    setSlotEnviando(slot);
    logoInputRef.current?.click();
  }

  async function enviarLogo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    const slot = slotEnviando;
    evento.target.value = '';
    if (!arquivo || !slot) return;
    const atual = AssetPorSlot(slot);
    try {
      await api.uploadAsset(slot, arquivo, atual?.posX ?? 70, atual?.posY ?? 50, atual?.widthPct ?? 40);
      notificarConteudoAlterado();
      await carregarConteudo();
      show('Imagem enviada. Arraste o quadrado para ajustar a posição.');
    } catch (err) {
      show((err as Error).message);
    } finally {
      setSlotEnviando(null);
    }
  }

  async function restaurarLogo(slot: string) {
    try {
      await api.resetAsset(slot);
      notificarConteudoAlterado();
      await carregarConteudo();
      show('Imagem removida/restaurada.');
    } catch (err) {
      show((err as Error).message);
    }
  }

  function previewLogo(slot: string) {
    const info = SLOTS_LOGO.find((item) => item.slot === slot);
    const ativo = AssetPorSlot(slot);
    const imagem = ativo?.imageUrl || info?.imagem || '';
    const rotulo = info?.rotulo ?? slot;
    const posX = ativo?.positioned ? ativo.posX : 70;
    const posY = ativo?.positioned ? ativo.posY : 50;
    const aoSoltar = (evento: DragEvent<HTMLDivElement>) => {
      evento.preventDefault();
      const origem = (arrastando ?? evento.dataTransfer.getData('text/plain')) as string;
      setArrastando(null);
      if (!origem) return;
      const caixa = evento.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, Math.round(((evento.clientX - caixa.left) / caixa.width) * 100)));
      const y = Math.max(0, Math.min(100, Math.round(((evento.clientY - caixa.top) / caixa.height) * 100)));
      void salvarPosicao(origem, x, y, ativo?.widthPct ?? 40);
    };
    return createElement('div', {
      key: slot,
      testID: `hs-preview-${slot}`,
      draggable: true,
      title: 'Arraste para posicionar',
      onDragStart: (evento: DragEvent<HTMLDivElement>) => {
        evento.dataTransfer.setData('text/plain', slot);
        setArrastando(slot);
      },
      onDragEnd: () => setArrastando(null),
      onDragOver: (evento: DragEvent<HTMLDivElement>) => evento.preventDefault(),
      onDrop: aoSoltar,
      style: {
        position: 'absolute',
        left: `${posX}%`,
        top: `${posY}%`,
        width: `${ativo?.widthPct ?? 40}%`,
        height: '70%',
        transform: 'translate(-50%, -50%)',
        backgroundImage: `url("${imagem}")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
        backgroundSize: 'contain',
        border: `2px dashed ${arrastando === slot ? '#22D3EE' : 'rgba(96,165,250,0.7)'}`,
        borderRadius: 14,
        cursor: 'grab',
      },
    }, createElement('span', {
      style: {
        position: 'absolute', bottom: 6, left: 6, padding: '3px 8px', borderRadius: 8,
        background: 'rgba(0,0,0,0.7)', color: '#BFDBFE', fontSize: 11, fontWeight: 800,
      },
    }, rotulo));
  }

  const chavesPadrao = new Set<string>(Object.keys(TEXTOS_PADRAO));
  const textosCustom = Object.keys(textosSite)
    .filter((chave) => !chavesPadrao.has(chave))
    .sort((a, b) => a.localeCompare(b));
  const slotsBase = new Set<string>([...SLOTS_LOGO.map((item) => item.slot), ...SLOTS_IMAGEM_HOME.map((item) => item.slot)]);
  const assetsCustom = assetsSite.filter((item) => !slotsBase.has(item.slot));

  function adicionarTextoCustom() {
    const chave = novoTextoChave.trim();
    if (!chave) { show('Informe a chave do texto (ex.: home.hero.titulo).'); return; }
    if (!/^[A-Za-z0-9_.-]{1,80}$/.test(chave)) { show('Chave inválida. Use letras, números, ponto, hífen ou underline.'); return; }
    if (chavesPadrao.has(chave)) { show('Essa chave já existe nos textos padrão acima. Edite ela lá.'); return; }
    setTextosSite((atual) => ({ ...atual, [chave]: atual[chave] ?? novoTextoValor }));
    setNovoTextoChave('');
    setNovoTextoValor('');
    show('Campo adicionado. Edite o valor e clique em "Salvar textos".');
  }

  async function removerTextoCustom(chave: string) {
    if (!window.confirm(`Remover o campo "${chave}"?`)) return;
    try {
      await api.deleteContentText(chave);
      setTextosSite((atual) => {
        const copia = { ...atual };
        delete copia[chave];
        return copia;
      });
      notificarConteudoAlterado();
      show('Campo removido.');
    } catch (err) {
      show((err as Error).message);
    }
  }

  function adicionarSlotCustom() {
    const slot = novoSlotNome.trim().toLowerCase();
    if (!slot) { show('Informe o nome do slot/imagem (ex.: sobre.banner).'); return; }
    if (!/^[a-z0-9][a-z0-9_.-]{0,39}$/i.test(slot)) { show('Nome de slot inválido. Use letras, números, ponto, hífen ou underline (máx. 40).'); return; }
    setNovoSlotNome('');
    abrirUpload(slot);
  }

  function openNew() {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? 0 });
    setVariantesForm([]);
    setExtraFiles([]);
    setExtraImages([]);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      categoryId: product.category_id,
      description: product.description,
      price: String(product.price),
      promoPrice: product.promo_price === null || product.promo_price === undefined ? '' : String(product.promo_price),
      sortOrder: String(product.sort_order ?? 0),
      stock: String(product.stock),
      imageUrl: product.image_url,
      badge: product.badge ?? '',
      featured: Boolean(product.featured),
      active: Boolean(product.active),
      brand: product.brand ?? '',
      sizes: product.sizes ?? '',
      colors: product.colors ?? '',
      status: product.status ?? 'published',
    });
    setVariantesForm(variantesDoProduto(product));
    setExtraFiles([]);
    setExtraImages(product.images ?? []);
    setFormOpen(true);
  }

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveProduct() {
    if (savingProduct) return;
    const invalido = validarProduto(form);
    if (invalido) { show(invalido, true); return; }
    if (form.status === 'published' && (!editing || editing.status !== 'published')) {
      if (!window.confirm('Publicar este produto no catálogo?')) return;
    }
    setSavingProduct(true);
    try {
      const data = {
        name: form.name.trim(),
        categoryId: Number(form.categoryId),
        description: form.description.trim(),
        price: Number(form.price),
        promoPrice: form.promoPrice.trim() ? Number(form.promoPrice) : null,
        sortOrder: Number(form.sortOrder || 0),
        stock: Number(form.stock),
        imageUrl: form.imageUrl.trim(),
        badge: form.badge.trim() || null,
        featured: form.featured,
        active: form.active,
        brand: form.brand.trim() || null,
        sizes: form.sizes.trim() || null,
        colors: form.colors.trim() || null,
        variants: variantesForm,
        status: form.status,
      };
      if (editing) await api.adminUpdateProduct(editing.id, data);
      else await api.adminCreateProduct(data);
      show(editing ? 'Produto atualizado.' : 'Produto criado.');
      setFormOpen(false);
      await load();
    } catch (err) {
      show((err as Error).message, true);
    } finally {
      setSavingProduct(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Excluir o produto "${product.name}"? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.adminDeleteProduct(product.id);
      show('Produto excluído.');
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  function missingFields(product: Product): string[] {
    // Descrição, preço, tamanho, cor e estoque são opcionais na importação.
    const missing: string[] = [];
    if (!product.name?.trim() || product.name.trim().length < 2) missing.push('nome');
    if (!product.category_id) missing.push('categoria');
    if (!product.image_url?.trim()) missing.push('foto');
    return missing;
  }

  async function publishSelected() {
    if (!selected.length) return;
    if (!window.confirm(`Publicar ${selected.length} produto(s) selecionado(s) no catálogo?`)) return;
    try {
      const result = await api.adminPublish(selected);
      if (result.published) show(`${result.published} produto(s) publicado(s).`);
      if (result.errors.length) {
        const details = result.errors.map((item) => `#${item.id}: ${item.reason}`).join(' | ');
        show(`${result.errors.length} não publicado(s). ${details.slice(0, 260)}`, true);
      }
      setSelected([]);
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function runImport() {
    if (!importFiles.length) return;
    setImporting(true);
    try {
      const result = await api.adminImport(importFiles);
      setImportResult(result);
      if (result.warnings.length) {
        show(`${result.created} rascunho(s) criado(s). ${result.warnings[0].slice(0, 160)}`, true);
      } else {
        show(`${result.created} rascunho(s) criado(s) para revisão.`);
      }
      setImportFiles([]);
      await load();
    } catch (err) {
      show((err as Error).message, true);
    } finally {
      setImporting(false);
    }
  }

  async function addExtraPhotos() {
    if (!editing || !extraFiles.length) return;
    try {
      const result = await api.adminAddImages(editing.id, extraFiles);
      setExtraImages((current) => [...current, ...result.images]);
      setExtraFiles([]);
      show(`${result.images.length} foto(s) adicionada(s).`);
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function removeExtraPhoto(imageId: number) {
    if (!editing) return;
    try {
      await api.adminDeleteImage(editing.id, imageId);
      setExtraImages((current) => current.filter((image) => image.id !== imageId));
      show('Foto removida.');
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  const statusLabel = (st: string) => ({ pending: 'Pendente', paid: 'Pago', shipped: 'Enviado', delivered: 'Entregue', cancelled: 'Cancelado' } as Record<string,string>)[st] || st;
  const statusColor = (st: string) => ({ pending: '#F59E0B', paid: C.blueLight, shipped: '#A78BFA', delivered: '#86EFAC', cancelled: '#FCA5A5' } as Record<string,string>)[st] || C.muted;
  const nextStatus = (st: string) => { const seq=['pending','paid','shipped','delivered']; const i=seq.indexOf(st); return i>=0 && i<seq.length-1 ? seq[i+1] : null; };
  const fmtDate = (v: any) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v||'—') : d.toLocaleString('pt-BR'); };
    async function changeStatus(id: number, status: string) {
    try {
      await api.adminOrderStatus(id, status);
      show('Status atualizado.');
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  function setCupom<K extends keyof CouponForm>(key: K, value: CouponForm[K]) {
    setCupomForm((current) => ({ ...current, [key]: value }));
  }

  function abrirNovoCupom() {
    setCupomEditando(null);
    setCupomForm({ ...cupomVazio });
    setCupomFormAberto(true);
  }

  function abrirEditarCupom(cupom: AdminCoupon) {
    setCupomEditando(cupom.code);
    setCupomForm(paraFormulario(cupom));
    setCupomFormAberto(true);
  }

  async function salvarCupom() {
    try {
      const dados: AdminCouponInput = {
        code: cupomForm.code.trim(),
        discountType: cupomForm.discountType,
        percent: Number(cupomForm.percent || 0),
        fixedValue: cupomForm.discountType === 'fixed' ? Number(cupomForm.fixedValue || 0) : null,
        active: cupomForm.active,
        minValue: Number(cupomForm.minValue || 0),
        maxDiscount: cupomForm.maxDiscount.trim() ? Number(cupomForm.maxDiscount) : null,
        validFrom: cupomForm.validFrom || null,
        validUntil: cupomForm.validUntil || null,
        eligibleProducts: listaIds(cupomForm.eligibleProducts),
        eligibleCategories: listaIds(cupomForm.eligibleCategories),
        usageLimit: cupomForm.usageLimit.trim() ? Number(cupomForm.usageLimit) : null,
        exclusiveCustomers: listaClientes(cupomForm.exclusiveCustomers),
        stackable: cupomForm.stackable,
        conditionsText: cupomForm.conditionsText.trim() || null,
      };
      if (cupomEditando) await api.adminUpdateCoupon(cupomEditando, dados);
      else await api.adminCreateCoupon(dados);
      show(cupomEditando ? 'Cupom atualizado.' : 'Cupom criado.');
      setCupomFormAberto(false);
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function alternarCupom(cupom: AdminCoupon) {
    try {
      await api.adminCouponStatus(cupom.code, !Boolean(cupom.active));
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function excluirCupom(cupom: AdminCoupon) {
    if (!window.confirm(`Excluir o cupom ${cupom.code}? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.adminDeleteCoupon(cupom.code);
      show('Cupom excluído.');
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function changeRole(target: AdminUser) {
    if (!window.confirm(`Alterar a permissão de ${target.name} para ${target.role === 'admin' ? 'cliente' : 'administrador'}?`)) return;
    try {
      await api.adminUserRole(target.id, target.role === 'admin' ? 'customer' : 'admin');
      show('Permissão atualizada.');
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function deleteUser(target: AdminUser) {
    if (!window.confirm(`Excluir o usuário ${target.name}? Esta ação não pode ser desfeita.`)) return;
    try {
      await api.adminDeleteUser(target.id);
      show('Usuário excluído.');
      await load();
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  function renderProductForm() {
    if (!formOpen) return null;
    return (
      <View style={[s.formCard, { maxWidth: 800, marginBottom: 24, alignSelf: 'stretch' }]}>
        <Text style={[s.formTitle, { fontSize: 22, marginBottom: 18 }]}>{editing ? 'Editar produto' : 'Novo produto'}</Text>

        <Text style={s.label}>Status</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
          {(['draft', 'published'] as const).map((value) => (
            <TouchableOpacity
              key={value}
              onPress={() => set('status', value)}
              style={{
                paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8,
                backgroundColor: form.status === value ? C.blue : C.surface2,
                borderWidth: 1, borderColor: form.status === value ? C.blue : C.line,
              }}
            >
              <Text style={{ color: C.white, fontSize: 12 }}>{value === 'draft' ? 'Rascunho' : 'Publicado'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Field label="Nome" value={form.name} onChangeText={(v) => set('name', v)} placeholder="Nome da peça" />
        <Text style={s.label}>Categoria</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => set('categoryId', cat.id)}
              style={{
                paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8, marginRight: 8,
                backgroundColor: form.categoryId === cat.id ? C.blue : C.surface2,
                borderWidth: 1, borderColor: form.categoryId === cat.id ? C.blue : C.line,
              }}
            >
              <Text style={{ color: C.white, fontSize: 12 }}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Field label="Marca" value={form.brand} onChangeText={(v) => set('brand', v)} placeholder="Ex.: Nike (deixe vazio se desconhecida)" />
        <Field label="Descrição (opcional)" value={form.description} onChangeText={(v) => set('description', v)} placeholder="Descreva a peça" multiline />
        <Field label="Preço (opcional)" value={form.price} onChangeText={(v) => set('price', v)} placeholder="Em branco = preço a definir" keyboardType="numeric" />
        <Field label="Preço promocional (opcional)" value={form.promoPrice} onChangeText={(v) => set('promoPrice', v)} placeholder="Usado quando menor que o preço" keyboardType="numeric" />
        <Field label="Ordem no catálogo" value={form.sortOrder} onChangeText={(v) => set('sortOrder', v)} placeholder="0" keyboardType="numeric" />
        <Field label="Estoque (opcional)" value={form.stock} onChangeText={(v) => set('stock', v)} placeholder="40" keyboardType="numeric" />
        <Field label="Tamanhos" value={form.sizes} onChangeText={(v) => set('sizes', v)} placeholder="Ex.: P, M, G, GG" />
        <Field label="Cores" value={form.colors} onChangeText={(v) => set('colors', v)} placeholder="Ex.: preto, branco" />
        <View style={{ marginBottom: 18 }}>
          <Text style={s.label}>Variantes estruturadas</Text>
          <Text style={s.mutedText}>Registro estruturado de tamanho, cor e estoque por linha. A vitrine usa os campos Tamanhos/Cores acima; estas linhas ficam salvas no produto.</Text>
          {variantesForm.map((variante, indice) => (
            <View key={indice} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              <View style={{ flex: 1, minWidth: 100 }}><Field label="Tamanho" value={variante.size} onChangeText={(v) => setVariantesForm((atual) => atual.map((item, i) => i === indice ? { ...item, size: v } : item))} /></View>
              <View style={{ flex: 1, minWidth: 100 }}><Field label="Cor" value={variante.color} onChangeText={(v) => setVariantesForm((atual) => atual.map((item, i) => i === indice ? { ...item, color: v } : item))} /></View>
              <View style={{ flex: 1, minWidth: 90 }}><Field label="Estoque" value={variante.stock === null || variante.stock === undefined ? '' : String(variante.stock)} onChangeText={(v) => setVariantesForm((atual) => atual.map((item, i) => i === indice ? { ...item, stock: v.trim() ? Number(v) : null } : item))} keyboardType="numeric" /></View>
              <TouchableOpacity onPress={() => setVariantesForm((atual) => atual.filter((_, i) => i !== indice))} style={{ alignSelf: 'flex-end', paddingBottom: 12 }}>
                <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Remover</Text>
              </TouchableOpacity>
            </View>
          ))}
          <Button title="+ Variante" small variant="outline" onPress={() => setVariantesForm((atual) => [...atual, { size: '', color: '', stock: null }])} />
        </View>
        <Field label="URL da imagem" value={form.imageUrl} onChangeText={(v) => set('imageUrl', v)} placeholder="/assets/produtos/peca.jpg" />
        <Field label="Selo (opcional)" value={form.badge} onChangeText={(v) => set('badge', v)} placeholder="NOVO, DESTAQUE..." />

        {editing ? (
          <View style={{ marginBottom: 18 }}>
            <Text style={s.label}>Fotos adicionais ({extraImages.length}/10)</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              {extraImages.map((image) => (
                <View key={image.id}>
                  <Image source={{ uri: imageUrl(image.image_url) }} style={{ width: 72, height: 72, borderRadius: 6 }} resizeMode="cover" />
                  <TouchableOpacity
                    onPress={() => void removeExtraPhoto(image.id)}
                    style={{ position: 'absolute', top: -6, right: -6, backgroundColor: C.danger, borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12 }}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
            {createElement('input', {
              ref: extraInputRef,
              type: 'file',
              multiple: true,
              accept: 'image/*',
              style: { display: 'none' },
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                setExtraFiles(Array.from(event.target.files ?? []).slice(0, 10 - extraImages.length));
                event.target.value = '';
              },
            })}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Button title={`Selecionar fotos${extraFiles.length ? ` (${extraFiles.length})` : ''}`} small variant="outline" onPress={() => extraInputRef.current?.click()} />
              {extraFiles.length ? <Button title="Enviar fotos" small onPress={() => void addExtraPhotos()} /> : null}
            </View>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginBottom: 20 }}>
          <TouchableOpacity onPress={() => set('featured', !form.featured)} style={s.row}>
            <Text style={{ color: form.featured ? C.blueLight : C.muted, fontSize: 13 }}>{form.featured ? '☑' : '☐'} Destaque</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => set('active', !form.active)} style={s.row}>
            <Text style={{ color: form.active ? C.blueLight : C.muted, fontSize: 13 }}>{form.active ? '☑' : '☐'} Ativo</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title={savingProduct ? 'Salvando...' : 'Salvar'} onPress={() => void saveProduct()} disabled={!form.name.trim() || savingProduct} />
          <Button title="Cancelar" variant="outline" onPress={() => setFormOpen(false)} />
        </View>
      </View>
    );
  }

  if (!user || !isAdmin) {
    return <View style={[s.container, s.authWrap]}><EmptyView title="Acesso restrito" text="Esta área é exclusiva para administradores." /></View>;
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'conteudo', label: 'Conteúdo' },
    { id: 'config', label: 'Central' },
    { id: 'produtos', label: 'Produtos' },
    { id: 'categorias', label: 'Categorias' },
    { id: 'banners', label: 'Banners' },
    { id: 'importar', label: 'Importar fotos' },
    { id: 'revisao', label: `Revisão (${drafts.length})` },
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'cupons', label: 'Cupons' },
    { id: 'usuarios', label: 'Usuários' },
    { id: 'hypefind', label: 'HYPE FIND' },
    { id: 'meucatalogo', label: 'Meu Catálogo' },
  ];

  return (
    <View nativeID="hs-admin-page" style={[s.container, { paddingTop: 50, paddingBottom: 60 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Administração</Text>
      <Text style={s.pageTitle}>Painel admin</Text>
      <Text style={s.pageText}>Gerencie produtos, pedidos, clientes e o estoque da loja.</Text>

      <View nativeID="hs-admin-tabs" style={[s.tabs, { marginTop: 24 }]}>
        {tabs.map((item) => (
          <TouchableOpacity key={item.id} onPress={() => setTab(item.id)} style={[s.tab, tab === item.id && s.tabActive]}>
            <Text style={[s.tabText, tab === item.id && s.tabTextActive]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <EmptyView title="Erro ao carregar" text={error} /> : null}
      {loading ? <LoadingView label="Carregando painel..." /> : null}

      {!loading && tab === 'resumo' && summary ? (
        <View>
          <View style={s.wrap}>
            <View style={s.statCard}><Text style={s.statCardLabel}>Produtos</Text><Text style={s.statCardValue}>{summary.products}</Text></View>
            <View style={s.statCard}><Text style={s.statCardLabel}>Pedidos não cancelados</Text><Text style={s.statCardValue}>{summary.orders}</Text></View>
            <View style={s.statCard}><Text style={s.statCardLabel}>Receita (não cancelada)</Text><Text style={s.statCardValue}>{money(summary.revenue)}</Text></View>
            <View style={s.statCard}><Text style={s.statCardLabel}>Clientes</Text><Text style={s.statCardValue}>{summary.users}</Text></View>
            <TouchableOpacity style={s.statCard} accessibilityRole="button" accessibilityLabel="Ver produtos com estoque baixo" onPress={() => { setFiltroEstoque('baixo'); setTab('produtos'); }}>
              <Text style={s.statCardLabel}>Estoque baixo (≤ {LIMITE_ESTOQUE_BAIXO})</Text>
              <Text style={s.statCardValue}>{summary.lowStock}</Text>
            </TouchableOpacity>
          </View>
          <View style={[s.card, { padding: 24, marginTop: 24 }]}>
            <Text style={s.summaryTitle}>Acesso rápido</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 }}>
              <Button title="Novo produto" onPress={openNew} />
              <Button title="Ver produtos" variant="outline" onPress={() => setTab('produtos')} />
              <Button title="Ver pedidos" variant="outline" onPress={() => setTab('pedidos')} />
            </View>
          </View>
        </View>
      ) : null}

      {!loading && tab === 'categorias' ? (
        <View style={{ gap: 18 }}>
          <Text style={s.pageText}>Cadastre, renomeie e exclua categorias. Se uma categoria tiver produtos, informe a categoria destino na exclusão; nenhum produto é apagado.</Text>
          <View style={[s.table, { padding: 18, gap: 12 }]}>
            <Text style={[s.footerTitle, { marginBottom: 0 }]}>{categoriaEditando ? 'Editar categoria' : 'Nova categoria'}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flex: 1, minWidth: 220 }}><Field label="Nome" value={categoriaForm.name} onChangeText={(valor) => setCategoriaForm((atual) => ({ ...atual, name: valor }))} placeholder="Ex.: Tênis" /></View>
              <View style={{ flex: 1, minWidth: 220 }}><Field label="Slug (opcional)" value={categoriaForm.slug} onChangeText={(valor) => setCategoriaForm((atual) => ({ ...atual, slug: valor }))} placeholder="tenis" /></View>
              <View style={{ flex: 1, minWidth: 140 }}><Field label="Ordem" value={categoriaForm.sortOrder} onChangeText={(valor) => setCategoriaForm((atual) => ({ ...atual, sortOrder: valor }))} keyboardType="numeric" /></View>
            </View>
            <TouchableOpacity testID="hs-categoria-ativa" accessibilityRole="checkbox" accessibilityState={{ checked: categoriaForm.active }} onPress={() => setCategoriaForm((atual) => ({ ...atual, active: !atual.active }))}>
              <Text style={{ color: categoriaForm.active ? '#86EFAC' : C.muted, fontSize: 13 }}>{categoriaForm.active ? '☑ Ativa no catálogo' : '☐ Oculta no catálogo'}</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title={categoriaEditando ? 'Salvar alterações' : 'Criar categoria'} small onPress={() => void salvarCategoria()} disabled={categoriaForm.name.trim().length < 2} />
              {categoriaEditando ? <Button title="Cancelar" small variant="outline" onPress={limparCategoria} /> : null}
            </View>
          </View>
          <ScrollView horizontal>
            <View style={[s.table, { minWidth: 560 }]}>
              <View style={s.tableHead}>
                <Text style={[s.th, { flex: 0.4 }]}>ID</Text>
                <Text style={[s.th, { flex: 1 }]}>Nome</Text>
                <Text style={[s.th, { flex: 1 }]}>Slug</Text>
                <Text style={[s.th, { flex: 0.5 }]}>Ordem</Text>
                <Text style={[s.th, { flex: 0.6 }]}>Produtos</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Status</Text>
                <Text style={[s.th, { flex: 1 }]}>Ações</Text>
              </View>
              {categoriasAdmin.map((cat) => (
                <View key={cat.id} style={s.tableRow}>
                  <Text style={[s.td, { flex: 0.4, color: C.muted }]}>{cat.id}</Text>
                  <Text style={[s.td, { flex: 1, fontWeight: '700' }]}>{cat.name}</Text>
                  <Text style={[s.td, { flex: 1, color: C.muted }]}>{cat.slug}</Text>
                  <Text style={[s.td, { flex: 0.5 }]}>{cat.sort_order ?? 0}</Text>
                  <Text style={[s.td, { flex: 0.6 }]}>{cat.productCount}</Text>
                  <Text style={[s.td, { flex: 0.8, color: Boolean(cat.active) ? '#86EFAC' : '#FCA5A5' }]}>{Boolean(cat.active) ? 'Ativa' : 'Oculta'}</Text>
                  <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <TouchableOpacity onPress={() => editarCategoria(cat)}><Text style={{ color: C.blueLight, fontSize: 11 }}>Editar</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => void excluirCategoria(cat)}><Text style={{ color: '#FCA5A5', fontSize: 11 }}>Excluir</Text></TouchableOpacity>
                  </View>
                </View>
              ))}
              {categoriasAdmin.length === 0 ? <View style={{ padding: 30 }}><Text style={s.mutedText}>Nenhuma categoria cadastrada.</Text></View> : null}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {!loading && tab === 'banners' ? (
        <View style={{ gap: 18 }}>
          <Text style={s.pageText}>Banners exibidos na Home. A imagem pode ser enviada aqui ou informada por URL; o link deve ser uma rota interna do site. Desative um banner sem excluí-lo.</Text>
          <View style={[s.table, { padding: 18, gap: 12 }]}>
            <Text style={[s.footerTitle, { marginBottom: 0 }]}>{bannerEditando ? 'Editar banner' : 'Novo banner'}</Text>
            {createElement('input', {
              ref: bannerImageInputRef,
              type: 'file',
              accept: 'image/png,image/jpeg,image/webp,image/gif',
              style: { display: 'none' },
              onChange: (evento: ChangeEvent<HTMLInputElement>) => void enviarImagemBanner(evento),
            })}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flex: 1, minWidth: 200 }}><Field label="Título" value={bannerForm.title} onChangeText={(valor) => setBannerCampo('title', valor)} placeholder="DROP EXCLUSIVO" /></View>
              <View style={{ flex: 1, minWidth: 200 }}><Field label="Subtítulo" value={bannerForm.subtitle} onChangeText={(valor) => setBannerCampo('subtitle', valor)} /></View>
              <View style={{ flex: 1, minWidth: 180 }}><Field label="Slot" value={bannerForm.slot} onChangeText={(valor) => setBannerCampo('slot', valor)} placeholder="home" /></View>
              <View style={{ flex: 1, minWidth: 140 }}><Field label="Ordem" value={bannerForm.sortOrder} onChangeText={(valor) => setBannerCampo('sortOrder', valor)} keyboardType="numeric" /></View>
              <View style={{ flex: 2, minWidth: 260 }}><Field label="Link interno" value={bannerForm.linkTo} onChangeText={(valor) => setBannerCampo('linkTo', valor)} placeholder="/catalogo" /></View>
              <View style={{ flex: 1, minWidth: 180 }}><Field label="Início (AAAA-MM-DD)" value={bannerForm.startsAt} onChangeText={(valor) => setBannerCampo('startsAt', valor)} placeholder="2026-01-01" /></View>
              <View style={{ flex: 1, minWidth: 180 }}><Field label="Fim (AAAA-MM-DD)" value={bannerForm.endsAt} onChangeText={(valor) => setBannerCampo('endsAt', valor)} placeholder="2026-12-31" /></View>
              <View style={{ flex: 2, minWidth: 260 }}><Field label="Imagem (URL)" value={bannerForm.imageUrl} onChangeText={(valor) => setBannerCampo('imageUrl', valor)} /></View>
            </View>
            {bannerForm.imageUrl ? <Image source={{ uri: imageUrl(bannerForm.imageUrl) }} style={{ width: '100%', maxWidth: 320, height: 140, borderRadius: 8, backgroundColor: C.surface }} resizeMode="cover" /> : null}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button title="Enviar imagem" small variant="outline" onPress={() => bannerImageInputRef.current?.click()} />
              <TouchableOpacity onPress={() => setBannerCampo('active', !bannerForm.active)}>
                <Text style={{ color: bannerForm.active ? '#86EFAC' : C.muted, fontSize: 13 }}>{bannerForm.active ? '☑ Ativo' : '☐ Inativo'}</Text>
              </TouchableOpacity>
              <Button title={bannerEditando ? 'Salvar alterações' : 'Criar banner'} small onPress={() => void salvarBanner()} disabled={!bannerForm.title.trim()} />
              <Button title="Cancelar" small variant="outline" onPress={limparBanner} />
            </View>
          </View>
          <ScrollView horizontal>
            <View style={[s.table, { minWidth: 820 }]}>
              <View style={s.tableHead}>
                <Text style={[s.th, { flex: 1.2 }]}>Banner</Text>
                <Text style={[s.th, { flex: 0.7 }]}>Slot</Text>
                <Text style={[s.th, { flex: 0.6 }]}>Ordem</Text>
                <Text style={[s.th, { flex: 1 }]}>Validade</Text>
                <Text style={[s.th, { flex: 0.6 }]}>Status</Text>
                <Text style={[s.th, { flex: 1 }]}>Ações</Text>
              </View>
              {banners.map((banner) => (
                <View key={banner.id} style={s.tableRow}>
                  <Text style={[s.td, { flex: 1.2, fontWeight: '700' }]} numberOfLines={1}>{banner.title}</Text>
                  <Text style={[s.td, { flex: 0.7 }]}>{banner.slot}</Text>
                  <Text style={[s.td, { flex: 0.6 }]}>{banner.sortOrder}</Text>
                  <Text style={[s.td, { flex: 1, color: C.muted }]}>{banner.startsAt ?? 'início'} → {banner.endsAt ?? 'sem fim'}</Text>
                  <Text style={[s.td, { flex: 0.6, color: banner.active ? '#86EFAC' : '#FCA5A5' }]}>{banner.active ? 'Ativo' : 'Inativo'}</Text>
                  <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <TouchableOpacity onPress={() => editarBanner(banner)}><Text style={{ color: C.blueLight, fontSize: 11 }}>Editar</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => void alternarBanner(banner)}><Text style={{ color: C.blueLight, fontSize: 11 }}>{banner.active ? 'Desativar' : 'Ativar'}</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => void excluirBanner(banner)}><Text style={{ color: '#FCA5A5', fontSize: 11 }}>Excluir</Text></TouchableOpacity>
                  </View>
                </View>
              ))}
              {banners.length === 0 ? <View style={{ padding: 30 }}><Text style={s.mutedText}>Nenhum banner cadastrado.</Text></View> : null}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {!loading && tab === 'conteudo' ? (
        <View style={{ gap: 22 }}>
          <Text style={s.pageText}>
            Fonte oficial dos textos da Home: o que você edita aqui (ou na Central) é gravado em site_content e aparece no site.
            Para reposicionar o logo, arraste o quadrado da imagem até o lugar desejado: a posição é salva automaticamente.
            A posição vale somente para o cabeçalho; o rodapé mantém o tamanho configurado.
          </Text>

          {GRUPOS_TEXTO.map((grupo) => (
            <View key={grupo.titulo} style={[s.table, { padding: 18, gap: 12 }]}>
              <Text style={[s.footerTitle, { marginBottom: 0 }]}>{grupo.titulo}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {grupo.itens.map(({ chave, rotulo }) => (
                  <View key={chave} style={{ flex: 1, minWidth: 280 }}>
                    <Field
                      label={rotulo}
                      value={textoAtual(chave)}
                      onChangeText={(valor) => setTextosSite((atual) => ({ ...atual, [chave]: valor }))}
                      multiline
                    />
                  </View>
                ))}
              </View>
            </View>
          ))}

          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button title={salvandoConteudo ? 'Salvando...' : 'Salvar textos'} small onPress={() => void salvarTextos()} disabled={salvandoConteudo} />
          </View>

          <View style={[s.table, { padding: 18, gap: 14 }]}>
            <Text style={[s.footerTitle, { marginBottom: 0 }]}>Logos e imagens</Text>
            <Text style={s.mutedText}>
              Área de prévia: arraste um quadrado para escolher onde a imagem aparece na loja.
            </Text>
            <div
              data-testid="hs-preview-logos"
              style={{
                position: 'relative',
                width: '100%',
                height: 300,
                overflow: 'hidden',
                borderRadius: 16,
                background: 'linear-gradient(180deg, #010005 0%, #00040D 100%)',
                border: '1px solid rgba(0,180,255,0.25)',
              }}
            >
              {SLOTS_LOGO.map((item) => previewLogo(item.slot))}
            </div>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {SLOTS_LOGO.map((item) => {
                const ativo = AssetPorSlot(item.slot);
                return (
                  <View key={item.slot} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, gap: 8, minWidth: 240 }}>
                    <Text style={{ color: C.white, fontSize: 13, fontWeight: '800' }}>{item.rotulo}</Text>
                    <Text style={{ color: C.muted, fontSize: 11 }}>
                      {ativo?.positioned ? `Posição: ${ativo.posX}% × ${ativo.posY}%` : 'Posição original'}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity onPress={() => abrirUpload(item.slot)}>
                        <Text style={{ color: C.blueLight, fontSize: 12 }}>Trocar imagem</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => void salvarPosicao(item.slot, 50, 50, 40)}>
                        <Text style={{ color: C.blueLight, fontSize: 12 }}>Centralizar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => void restaurarLogo(item.slot)}>
                        <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Restaurar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
          {createElement('input', {
            ref: logoInputRef,
            type: 'file',
            accept: 'image/png,image/jpeg,image/webp,image/gif',
            style: { display: 'none' },
            onChange: (evento: ChangeEvent<HTMLInputElement>) => void enviarLogo(evento),
          })}

          <View style={[s.table, { padding: 18, gap: 14 }]}>
            <Text style={[s.footerTitle, { marginBottom: 0 }]}>Imagens da Home</Text>
            <Text style={s.mutedText}>
              Estes slots aparecem na Home. A imagem enviada fica salva em site_assets e substitui a imagem atual; "Remover" volta ao padrão.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {SLOTS_IMAGEM_HOME.map((item) => {
                const ativo = AssetPorSlot(item.slot);
                return (
                  <View key={item.slot} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, gap: 8, minWidth: 240, maxWidth: 320 }}>
                    <Text style={{ color: C.white, fontSize: 13, fontWeight: '800' }}>{item.rotulo}</Text>
                    {ativo?.imageUrl ? (
                      <Image source={{ uri: imageUrl(ativo.imageUrl) }} style={{ width: '100%', height: 120, borderRadius: 8, backgroundColor: C.black }} resizeMode="contain" />
                    ) : (
                      <Text style={{ color: C.muted, fontSize: 11 }}>
                        {item.imagem ? 'Usando imagem padrão da Home.' : 'Sem imagem enviada: mantendo a imagem atual da Home.'}
                      </Text>
                    )}
                    <Text style={{ color: C.muted, fontSize: 11 }}>{item.slot}</Text>
                    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                      <TouchableOpacity onPress={() => abrirUpload(item.slot)}>
                        <Text style={{ color: C.blueLight, fontSize: 12 }}>{ativo?.imageUrl ? 'Trocar imagem' : 'Enviar imagem'}</Text>
                      </TouchableOpacity>
                      {ativo?.imageUrl ? (
                        <TouchableOpacity onPress={() => void restaurarLogo(item.slot)}>
                          <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Remover</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={[s.table, { padding: 18, gap: 14 }]}>
            <Text style={[s.footerTitle, { marginBottom: 0 }]}>Configuração livre (qualquer página/seção)</Text>
            <Text style={s.mutedText}>
              Adicione campos de texto ou imagens para qualquer página/seção. Use chaves como <Text style={{ color: C.blueLight }}>pagina.secao.campo</Text> (ex.: <Text style={{ color: C.blueLight }}>home.hero.titulo</Text>). Depois de editar, clique em "Salvar textos".
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
              <View style={{ flex: 1, minWidth: 220 }}>
                <Field label="Chave do texto" value={novoTextoChave} onChangeText={setNovoTextoChave} placeholder="pagina.secao.campo" />
              </View>
              <View style={{ flex: 2, minWidth: 260 }}>
                <Field label="Valor inicial (opcional)" value={novoTextoValor} onChangeText={setNovoTextoValor} placeholder="Texto..." />
              </View>
              <View style={{ marginBottom: 18 }}>
                <Button title="Adicionar campo" small variant="outline" onPress={adicionarTextoCustom} />
              </View>
            </View>

            {textosCustom.length === 0 ? (
              <Text style={s.mutedText}>Nenhum campo personalizado ainda.</Text>
            ) : (
              <View style={{ gap: 10 }}>
                {textosCustom.map((chave) => (
                  <View key={chave} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <Text style={{ color: C.blueLight, fontSize: 12, fontWeight: '800' }}>{chave}</Text>
                      <TouchableOpacity onPress={() => void removerTextoCustom(chave)}>
                        <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Remover</Text>
                      </TouchableOpacity>
                    </View>
                    <Field
                      label="Valor"
                      value={textoAtual(chave)}
                      onChangeText={(valor) => setTextosSite((atual) => ({ ...atual, [chave]: valor }))}
                      multiline
                    />
                  </View>
                ))}
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Button title={salvandoConteudo ? 'Salvando...' : 'Salvar textos'} small onPress={() => void salvarTextos()} disabled={salvandoConteudo} />
            </View>

            <View style={{ height: 1, backgroundColor: C.line, marginVertical: 4 }} />

            <Text style={{ color: C.white, fontSize: 14, fontWeight: '800' }}>Imagens/slots personalizados</Text>
            <Text style={s.mutedText}>Crie um slot com nome livre (ex.: <Text style={{ color: C.blueLight }}>sobre.banner</Text>) e envie uma imagem. Slots personalizados podem ser usados no código/conteúdo do site.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
              <View style={{ flex: 1, minWidth: 220 }}>
                <Field label="Nome do slot" value={novoSlotNome} onChangeText={setNovoSlotNome} placeholder="pagina.secao.imagem" />
              </View>
              <View style={{ marginBottom: 18 }}>
                <Button title="Criar/enviar imagem" small variant="outline" onPress={adicionarSlotCustom} />
              </View>
            </View>

            {assetsCustom.length === 0 ? (
              <Text style={s.mutedText}>Nenhum slot personalizado ainda.</Text>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {assetsCustom.map((item) => (
                  <View key={item.slot} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, gap: 8, minWidth: 240, maxWidth: 320 }}>
                    <Text style={{ color: C.white, fontSize: 13, fontWeight: '800' }}>{item.slot}</Text>
                    {item.imageUrl ? (
                      <Image source={{ uri: imageUrl(item.imageUrl) }} style={{ width: '100%', height: 120, borderRadius: 8, backgroundColor: C.black }} resizeMode="contain" />
                    ) : (
                      <Text style={{ color: C.muted, fontSize: 11 }}>Sem imagem enviada.</Text>
                    )}
                    <Text style={{ color: C.muted, fontSize: 11 }}>
                      {item.positioned ? `Posição: ${item.posX}% × ${item.posY}% · ${item.widthPct}%` : 'Posição original'}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                      <TouchableOpacity onPress={() => abrirUpload(item.slot)}>
                        <Text style={{ color: C.blueLight, fontSize: 12 }}>Trocar imagem</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => void restaurarLogo(item.slot)}>
                        <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Remover</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      ) : null}

      {!loading && tab === 'config' ? (
        <View style={{ gap: 22 }}>
          <Text style={s.pageText}>Central de comando: edite configurações da loja e publique no site. "Salvar rascunho" guarda sem publicar; "Publicar" aplica para todos os visitantes. Os textos mapeados das seções são espelhados na aba Conteúdo (site_content) ao salvar; use o preview para conferir antes de publicar. Se houver imagem enviada na aba Conteúdo para o mesmo slot, ela prevalece sobre a URL desta aba.</Text>
          {createElement('input', {
            ref: blockImageInputRef,
            type: 'file',
            accept: 'image/png,image/jpeg,image/webp,image/gif',
            style: { display: 'none' },
            onChange: (evento: ChangeEvent<HTMLInputElement>) => void enviarImagemBloco(evento),
          })}
          {siteCfgLoading ? <LoadingView label="Carregando configurações..." /> : siteCfgError || !siteCfg ? (
            <View style={[s.table, { padding: 18, gap: 12 }]}>
              <Text style={[s.footerTitle, { marginBottom: 0 }]}>Central de comando indisponível</Text>
              <Text style={s.mutedText}>
                Esta aba depende das tabelas site_config e site_config_history no banco. Enquanto elas não existirem, as configurações da Central não podem ser carregadas, salvas nem publicadas. Os textos e imagens da aba Conteúdo continuam funcionando normalmente.
              </Text>
              {siteCfgError ? <Text style={{ color: '#BFDBFE', fontSize: 12 }}>Erro retornado: {siteCfgError}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                <Button title="Tentar novamente" small onPress={() => void carregarSiteConfig()} />
              </View>
            </View>
          ) : (
            <>
              {(() => {
                const cfg: any = siteCfg;
                const setCfg = (path: string[], value: any) => setSiteCfg((prev: any) => {
                  const next = JSON.parse(JSON.stringify(prev ?? {}));
                  let cur = next;
                  for (let i = 0; i < path.length - 1; i++) { cur[path[i]] = cur[path[i]] ?? {}; cur = cur[path[i]]; }
                  cur[path[path.length - 1]] = value;
                  return next;
                });
                const store = cfg.store ?? {};
                const appearance = cfg.appearance ?? {};
                const social = cfg.social ?? {};
                const seo = cfg.seo ?? {};
                const features = cfg.features ?? {};
                const homeSections: any[] = Array.isArray(cfg.homeSections) ? cfg.homeSections : [];
                const customPages: any[] = Array.isArray(cfg.customPages) ? cfg.customPages : [];
                const navigation: any = (cfg as any).navigation ?? {};
                const navHeader: any[] = Array.isArray(navigation.header) ? navigation.header : [];
                const navFooter: any[] = Array.isArray(navigation.footerNav) ? navigation.footerNav : [];
                const navAccount: any[] = Array.isArray(navigation.footerAccount) ? navigation.footerAccount : [];
                const announcementBar: any = (cfg as any).announcementBar ?? {};
                const siteHeader: any = (cfg as any).header ?? {};
                const siteFooter: any = (cfg as any).footer ?? {};
                return (
                  <View style={{ gap: 18 }}>
                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Loja / Informações</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Nome da loja" value={String(store.name ?? '')} onChangeText={(v) => setCfg(['store','name'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Slogan" value={String(store.slogan ?? '')} onChangeText={(v) => setCfg(['store','slogan'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Email" value={String(store.email ?? '')} onChangeText={(v) => setCfg(['store','email'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Telefone" value={String(store.phone ?? '')} onChangeText={(v) => setCfg(['store','phone'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="WhatsApp" value={String(store.whatsapp ?? '')} onChangeText={(v) => setCfg(['store','whatsapp'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Cidade" value={String(store.city ?? '')} onChangeText={(v) => setCfg(['store','city'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Endereço" value={String(store.address ?? '')} onChangeText={(v) => setCfg(['store','address'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="CNPJ" value={String(store.cnpj ?? '')} onChangeText={(v) => setCfg(['store','cnpj'], v)} /></View>
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Aparência (cores e estilo)</Text>
                      <Text style={s.mutedText}>Use cores hex (ex.: #2563EB). Fontes aceitam nome de fonte instalada/importada. Publique para aplicar no site.</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        {([['accent','Cor principal'],['accentLight','Cor clara'],['bg','Fundo'],['surface','Superfície'],['surface2','Superfície 2'],['line','Linhas/bordas'],['gradientFrom','Gradiente de'],['gradientTo','Gradiente para']] as const).map(([k,label]) => (
                          <View key={k} style={{ width: 180 }}>
                            <Field label={label} value={String((appearance as any)[k] ?? '')} onChangeText={(v) => setCfg(['appearance',k], v)} />
                          </View>
                        ))}
                        <View style={{ width: 180 }}><Field label="Altura logo cabeçalho" value={String((appearance as any).headerLogoHeight ?? 46)} onChangeText={(v) => setCfg(['appearance','headerLogoHeight'], Number(v) || 46)} /></View>
                        <View style={{ width: 180 }}><Field label="Altura logo rodapé" value={String((appearance as any).footerLogoHeight ?? 54)} onChangeText={(v) => setCfg(['appearance','footerLogoHeight'], Number(v) || 54)} /></View>
                        <View style={{ width: 180 }}><Field label="Raio (px)" value={String((appearance as any).radius ?? 14)} onChangeText={(v) => setCfg(['appearance','radius'], Number(v) || 14)} /></View>
                        <View style={{ width: 180 }}><Field label="Raio botão (px)" value={String((appearance as any).buttonRadius ?? 12)} onChangeText={(v) => setCfg(['appearance','buttonRadius'], Number(v) || 12)} /></View>
                        <View style={{ width: 180 }}><Field label="Raio card (px)" value={String((appearance as any).cardRadius ?? 14)} onChangeText={(v) => setCfg(['appearance','cardRadius'], Number(v) || 14)} /></View>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Fonte corpo" value={String((appearance as any).fontBody ?? '')} onChangeText={(v) => setCfg(['appearance','fontBody'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Fonte títulos" value={String((appearance as any).fontHeading ?? '')} onChangeText={(v) => setCfg(['appearance','fontHeading'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Sombra (CSS)" value={String((appearance as any).shadow ?? '')} onChangeText={(v) => setCfg(['appearance','shadow'], v)} /></View>
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Redes sociais / WhatsApp</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Instagram (URL ou rota)" value={String(social.instagram ?? '')} onChangeText={(v) => setCfg(['social','instagram'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="WhatsApp (URL ou rota)" value={String(social.whatsapp ?? '')} onChangeText={(v) => setCfg(['social','whatsapp'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="TikTok (URL ou rota)" value={String(social.tiktok ?? '')} onChangeText={(v) => setCfg(['social','tiktok'], v)} /></View>
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Barra de anúncios</Text>
                      <Text style={s.mutedText}>Mensagem exibida no topo do site. Deixe desativada ou sem texto para não aparecer.</Text>
                      <TouchableOpacity onPress={() => setCfg(['announcementBar', 'enabled'], !announcementBar.enabled)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, alignSelf: 'flex-start' }}>
                        <Text style={{ color: !announcementBar.enabled ? C.muted : C.blueLight, fontWeight: '800' }}>{!announcementBar.enabled ? '☐' : '☑'} Ativar barra de anúncios</Text>
                      </TouchableOpacity>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        <View style={{ flex: 2, minWidth: 260 }}><Field label="Texto" value={String(announcementBar.text ?? '')} onChangeText={(v) => setCfg(['announcementBar', 'text'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 220 }}><Field label="Link (opcional)" value={String(announcementBar.link ?? '')} onChangeText={(v) => setCfg(['announcementBar', 'link'], v)} /></View>
                        <View style={{ width: 160 }}><Field label="Cor fundo" value={String(announcementBar.bg ?? '#2563EB')} onChangeText={(v) => setCfg(['announcementBar', 'bg'], v)} /></View>
                        <View style={{ width: 160 }}><Field label="Cor texto" value={String(announcementBar.color ?? '#FFFFFF')} onChangeText={(v) => setCfg(['announcementBar', 'color'], v)} /></View>
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Cabeçalho</Text>
                      <Text style={s.mutedText}>Controles visuais do cabeçalho. Recursos desativados em "Recursos" continuam respeitados.</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        {([
                          ['showSearch','Mostrar busca'],
                          ['showThemeSwitcher','Mostrar seletor de tema'],
                          ['showAccessibility','Mostrar acessibilidade'],
                        ] as const).map(([k,label]) => (
                          <TouchableOpacity key={k} onPress={() => setCfg(['header', k], (siteHeader as any)[k] === false)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minWidth: 220 }}>
                            <Text style={{ color: (siteHeader as any)[k] === false ? C.muted : C.blueLight, fontWeight: '800' }}>{(siteHeader as any)[k] === false ? '☐' : '☑'} {label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Rodapé</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        <TouchableOpacity onPress={() => setCfg(['footer','showSocial'], (siteFooter as any).showSocial === false)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minWidth: 220 }}>
                          <Text style={{ color: (siteFooter as any).showSocial === false ? C.muted : C.blueLight, fontWeight: '800' }}>{(siteFooter as any).showSocial === false ? '☐' : '☑'} Mostrar redes sociais</Text>
                        </TouchableOpacity>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Texto inferior do rodapé (opcional)" value={String((siteFooter as any).bottomText ?? '')} onChangeText={(v) => setCfg(['footer','bottomText'], v)} /></View>
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>SEO básico</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Título do site" value={String(seo.title ?? '')} onChangeText={(v) => setCfg(['seo','title'], v)} /></View>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Descrição" value={String(seo.description ?? '')} onChangeText={(v) => setCfg(['seo','description'], v)} multiline /></View>
                        <View style={{ flex: 1, minWidth: 260 }}><Field label="Palavras-chave" value={String(seo.keywords ?? '')} onChangeText={(v) => setCfg(['seo','keywords'], v)} /></View>
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Recursos / Funcionalidades</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                        {Object.entries({ hypeFind: 'HYPE FIND', wishlist: 'Favoritos', cart: 'Carrinho', login: 'Login/Cadastro', orders: 'Pedidos', tracking: 'Rastreamento', coupons: 'Cupons', promotions: 'Promoções' }).map(([k,label]) => (
                          <TouchableOpacity key={k} onPress={() => setCfg(['features',k], !(features as any)[k])} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minWidth: 180 }}>
                            <Text style={{ color: (features as any)[k] === false ? C.muted : C.blueLight, fontWeight: '800' }}>{(features as any)[k] === false ? '☐' : '☑'} {label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Navegação (cabeçalho e rodapé)</Text>
                      <Text style={s.mutedText}>Edite menus e links. A visibilidade também respeita os recursos ativados (ex.: carrinho/pedidos/login).</Text>
                      {([
                        { key: 'header', title: 'Cabeçalho', items: navHeader },
                        { key: 'footerNav', title: 'Rodapé — Navegação', items: navFooter },
                        { key: 'footerAccount', title: 'Rodapé — Conta', items: navAccount },
                      ] as Array<{ key: 'header' | 'footerNav' | 'footerAccount'; title: string; items: any[] }>).map((group) => (
                        <View key={group.key} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, gap: 10 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <Text style={{ color: C.white, fontWeight: '800' }}>{group.title}</Text>
                            <Button title="Adicionar link" small variant="outline" onPress={() => {
                              const next = [...group.items, { id: `nav_${Date.now()}`, label: 'Novo link', to: '/', visible: true }];
                              setCfg(['navigation', group.key], next);
                            }} />
                          </View>
                          {group.items.map((lnk: any, idx: number) => (
                            <View key={String(lnk.id || idx)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, gap: 8, backgroundColor: C.surface2 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <TouchableOpacity onPress={() => { const next=[...group.items]; next[idx]={...lnk, visible: lnk.visible === false}; setCfg(['navigation', group.key], next); }}>
                                  <Text style={{ color: lnk.visible === false ? C.muted : C.blueLight, fontWeight: '800' }}>{lnk.visible === false ? '☐' : '☑'}</Text>
                                </TouchableOpacity>
                                <Text style={{ color: C.white, fontWeight: '700', flex: 1 }}>{String(lnk.label || 'Link')}</Text>
                                <TouchableOpacity onPress={() => { if (idx===0) return; const next=[...group.items]; [next[idx-1],next[idx]]=[next[idx],next[idx-1]]; setCfg(['navigation', group.key], next); }}><Text style={{ color: C.blueLight }}>↑</Text></TouchableOpacity>
                                <TouchableOpacity onPress={() => { if (idx===group.items.length-1) return; const next=[...group.items]; [next[idx+1],next[idx]]=[next[idx],next[idx+1]]; setCfg(['navigation', group.key], next); }}><Text style={{ color: C.blueLight }}>↓</Text></TouchableOpacity>
                                <TouchableOpacity onPress={() => { if (!window.confirm('Remover este link?')) return; setCfg(['navigation', group.key], group.items.filter((_: any, i: number) => i !== idx)); }}><Text style={{ color: '#FCA5A5' }}>Remover</Text></TouchableOpacity>
                              </View>
                              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                <View style={{ flex: 1, minWidth: 180 }}><Field label="Nome" value={String(lnk.label ?? '')} onChangeText={(v) => { const next=[...group.items]; next[idx]={...lnk, label:v}; setCfg(['navigation', group.key], next); }} /></View>
                                <View style={{ flex: 1, minWidth: 180 }}><Field label="Destino (rota/URL)" value={String(lnk.to ?? '')} onChangeText={(v) => { const next=[...group.items]; next[idx]={...lnk, to:v}; setCfg(['navigation', group.key], next); }} /></View>
                              </View>
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Seções da Home (ordem, visibilidade e conteúdo)</Text>
                      <Text style={s.mutedText}>Ative/desative, reordene e edite o conteúdo das seções principais. Salve rascunho e publique para aplicar.</Text>
                      {homeSections.map((sec, idx) => {
                        const content: any = sec.content ?? {};
                        const setSec = (patch: any) => { const next=[...homeSections]; next[idx]={...sec, ...patch}; setCfg(['homeSections'], next); };
                        const setContent = (key: string, value: any) => setSec({ content: { ...content, [key]: value } });
                        const editable = ['hero','banner','original','hypefind','destaques','categorias'].includes(String(sec.id));
                        return (
                        <View key={String(sec.id)+idx} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 12, gap: 10 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <TouchableOpacity onPress={() => setSec({ enabled: !sec.enabled })}>
                              <Text style={{ color: sec.enabled === false ? C.muted : C.blueLight, fontWeight: '800' }}>{sec.enabled === false ? '☐' : '☑'}</Text>
                            </TouchableOpacity>
                            <Text style={{ color: C.white, flex: 1, minWidth: 160, fontWeight: '700' }}>{sec.label || sec.id}</Text>
                            <TouchableOpacity onPress={() => { if (idx===0) return; const next=[...homeSections]; [next[idx-1],next[idx]]=[next[idx],next[idx-1]]; setCfg(['homeSections'], next); }}><Text style={{ color: C.blueLight }}>↑</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => { if (idx===homeSections.length-1) return; const next=[...homeSections]; [next[idx+1],next[idx]]=[next[idx],next[idx+1]]; setCfg(['homeSections'], next); }}><Text style={{ color: C.blueLight }}>↓</Text></TouchableOpacity>
                          </View>
                          {editable ? (
                            <View style={{ gap: 10 }}>
                              {sec.id === 'hero' ? (
                                <>
                                  <Field label="Eyebrow" value={String(content.eyebrow ?? '')} onChangeText={(v) => setContent('eyebrow', v)} />
                                  <Field label="Título" value={String(content.title ?? '')} onChangeText={(v) => setContent('title', v)} />
                                  <Field label="Destaque (azul)" value={String(content.highlight ?? '')} onChangeText={(v) => setContent('highlight', v)} />
                                  <Field label="Texto" value={String(content.text ?? '')} onChangeText={(v) => setContent('text', v)} multiline />
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="CTA 1" value={String(content.ctaLabel ?? '')} onChangeText={(v) => setContent('ctaLabel', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Link CTA 1" value={String(content.ctaTo ?? '')} onChangeText={(v) => setContent('ctaTo', v)} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="CTA 2" value={String(content.cta2Label ?? '')} onChangeText={(v) => setContent('cta2Label', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Link CTA 2" value={String(content.cta2To ?? '')} onChangeText={(v) => setContent('cta2To', v)} /></View>
                                  </View>
                                  <Field label="Imagem de fundo (URL)" value={String(content.bgImage ?? '')} onChangeText={(v) => setContent('bgImage', v)} />
                                  <label style={{ display: 'inline-block', cursor: 'pointer', color: '#60A5FA', fontWeight: 700, fontSize: 12 }}>
                                    Enviar imagem de fundo
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e: any) => { const f=e.target.files?.[0]; e.target.value=''; if(f) void uploadHomeSectionImage(idx,'bgImage',f); }} />
                                  </label>
                                </>
                              ) : null}
                              {sec.id === 'banner' ? (
                                <>
                                  <Text style={{ color: '#93C5FD', fontWeight: '800', fontSize: 12 }}>PERSONALIZAÇÃO DA HOME → BANNER DROP EXCLUSIVO</Text>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Eyebrow" value={String(content.eyebrow ?? '')} onChangeText={(v) => setContent('eyebrow', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Título (linha 1)" value={String(content.title ?? '')} onChangeText={(v) => setContent('title', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Destaque (azul)" value={String(content.highlight ?? '')} onChangeText={(v) => setContent('highlight', v)} /></View>
                                  </View>
                                  <Field label="Descrição" value={String(content.text ?? '')} onChangeText={(v) => setContent('text', v)} multiline />
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Texto do botão" value={String(content.ctaLabel ?? '')} onChangeText={(v) => setContent('ctaLabel', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Destino do botão" value={String(content.ctaTo ?? '')} onChangeText={(v) => setContent('ctaTo', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Assinatura" value={String(content.signature ?? '')} onChangeText={(v) => setContent('signature', v)} /></View>
                                  </View>
                                  <Field label="Imagem do lobo (URL)" value={String(content.image ?? '')} onChangeText={(v) => setContent('image', v)} />
                                  <label style={{ display: 'inline-block', cursor: 'pointer', color: '#60A5FA', fontWeight: 700, fontSize: 12 }}>
                                    Enviar/substituir imagem do lobo
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e: any) => { const f=e.target.files?.[0]; e.target.value=''; if(f) void uploadHomeSectionImage(idx,'image',f); }} />
                                  </label>
                                  <Field label="Imagem de fundo (URL)" value={String(content.bgImage ?? '')} onChangeText={(v) => setContent('bgImage', v)} />
                                  <label style={{ display: 'inline-block', cursor: 'pointer', color: '#60A5FA', fontWeight: 700, fontSize: 12 }}>
                                    Enviar imagem de fundo
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e: any) => { const f=e.target.files?.[0]; e.target.value=''; if(f) void uploadHomeSectionImage(idx,'bgImage',f); }} />
                                  </label>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Cor principal" value={String(content.accentColor ?? '#0066FF')} onChangeText={(v) => setContent('accentColor', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Cor neon/secundária" value={String(content.neonColor ?? '#00BFFF')} onChangeText={(v) => setContent('neonColor', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Cor de fundo" value={String(content.bgColor ?? '#030712')} onChangeText={(v) => setContent('bgColor', v)} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Altura (px)" value={String(content.height ?? 420)} onChangeText={(v) => setContent('height', Number(v) || 420)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Largura máx. imagem (px)" value={String(content.imageWidth ?? 420)} onChangeText={(v) => setContent('imageWidth', Number(v) || 420)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Intensidade brilho (0-100)" value={String(content.glowIntensity ?? 60)} onChangeText={(v) => setContent('glowIntensity', Math.max(0, Math.min(100, Number(v) || 0)))} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Posição imagem (left/right)" value={String(content.imagePosition ?? 'right')} onChangeText={(v) => setContent('imagePosition', v === 'left' ? 'left' : 'right')} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Alinhamento texto (left/center)" value={String(content.textAlign ?? 'left')} onChangeText={(v) => setContent('textAlign', v === 'center' ? 'center' : 'left')} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
                                    {[['glow','Brilho nas bordas'],['animations','Animações'],['showSignature','Mostrar assinatura']].map(([k,label]) => (
                                      <TouchableOpacity key={k} onPress={() => setContent(k, !(content as any)[k])} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 }}>
                                        <Text style={{ color: (content as any)[k] === false ? C.muted : C.blueLight, fontWeight: '700' }}>{(content as any)[k] === false ? '☐' : '☑'} {label}</Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>
                                  <TouchableOpacity onPress={() => setSec({ content: (DEFAULT_CONFIG.homeSections ?? []).find((item) => item.id === 'banner')?.content ?? {} })} style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 }}>
                                    <Text style={{ color: C.muted, fontWeight: '700' }}>Restaurar configuração padrão</Text>
                                  </TouchableOpacity>
                                </>
                              ) : null}
                              {sec.id === 'categorias' ? (
                                <>
                                  <Text style={{ color: '#93C5FD', fontWeight: '800', fontSize: 12 }}>PERSONALIZAÇÃO DA HOME → SEÇÃO CATEGORIAS</Text>
                                  <Field label="Título" value={String(content.title ?? 'CATEGORIAS')} onChangeText={(v) => setContent('title', v)} />
                                  <Field label="Imagem de fundo (URL)" value={String(content.bgImage ?? '')} onChangeText={(v) => setContent('bgImage', v)} />
                                  <label style={{ display: 'inline-block', cursor: 'pointer', color: '#60A5FA', fontWeight: 700, fontSize: 12 }}>
                                    Enviar imagem de fundo
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e: any) => { const f=e.target.files?.[0]; e.target.value=''; if(f) void uploadHomeSectionImage(idx,'bgImage',f); }} />
                                  </label>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Overlay escuro (0-95)" value={String(content.overlay ?? 68)} onChangeText={(v) => setContent('overlay', Math.max(0, Math.min(95, Number(v) || 0)))} /></View>
                                  </View>
                                  <TouchableOpacity onPress={() => setContent('showWolf', content.showWolf === false)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10, alignSelf: 'flex-start' }}>
                                    <Text style={{ color: content.showWolf === false ? C.muted : C.blueLight, fontWeight: '700' }}>{content.showWolf === false ? '☐' : '☑'} Mostrar lobo decorativo</Text>
                                  </TouchableOpacity>
                                  <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>Categorias (links reais para /catalogo?categoria=slug)</Text>
                                  {(Array.isArray(content.items) ? content.items : []).map((item: any, i: number) => (
                                    <View key={String(item.slug)+i} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 8, gap: 6 }}>
                                      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                        <TouchableOpacity onPress={() => { const items=[...(content.items||[])]; items[i]={...item, visible: item.visible===false}; setContent('items', items); }}>
                                          <Text style={{ color: item.visible===false ? C.muted : C.blueLight, fontWeight: '800' }}>{item.visible===false ? '☐' : '☑'}</Text>
                                        </TouchableOpacity>
                                        <Text style={{ color: C.white, flex: 1, fontWeight: '700' }}>{item.nome || item.slug}</Text>
                                      </View>
                                      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                                        <View style={{ flex: 1, minWidth: 140 }}><Field label="Nome" value={String(item.nome ?? '')} onChangeText={(v) => { const items=[...(content.items||[])]; items[i]={...item, nome:v}; setContent('items', items); }} /></View>
                                        <View style={{ flex: 1, minWidth: 140 }}><Field label="Slug" value={String(item.slug ?? '')} onChangeText={(v) => { const items=[...(content.items||[])]; items[i]={...item, slug:v}; setContent('items', items); }} /></View>
                                        <View style={{ flex: 1, minWidth: 180 }}><Field label="Ícone (URL)" value={String(item.icone ?? '')} onChangeText={(v) => { const items=[...(content.items||[])]; items[i]={...item, icone:v}; setContent('items', items); }} /></View>
                                      </View>
                                    </View>
                                  ))}
                                  <TouchableOpacity onPress={() => setSec({ content: (DEFAULT_CONFIG.homeSections ?? []).find((item) => item.id === 'categorias')?.content ?? {} })} style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 }}>
                                    <Text style={{ color: C.muted, fontWeight: '700' }}>Restaurar padrão categorias</Text>
                                  </TouchableOpacity>
                                </>
                              ) : null}
                              {sec.id === 'original' ? (
                                <>
                                  <Text style={{ color: '#93C5FD', fontWeight: '800', fontSize: 12 }}>PERSONALIZAÇÃO DA HOME → BANNER IDENTIDADE PRÓPRIA</Text>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Eyebrow" value={String(content.eyebrow ?? '')} onChangeText={(v) => setContent('eyebrow', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Título (linha 1)" value={String(content.title ?? '')} onChangeText={(v) => setContent('title', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Destaque (azul)" value={String(content.highlight ?? '')} onChangeText={(v) => setContent('highlight', v)} /></View>
                                  </View>
                                  <Field label="Descrição" value={String(content.text ?? '')} onChangeText={(v) => setContent('text', v)} multiline />
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Texto do botão" value={String(content.ctaLabel ?? '')} onChangeText={(v) => setContent('ctaLabel', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Destino do botão" value={String(content.ctaTo ?? '')} onChangeText={(v) => setContent('ctaTo', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Assinatura" value={String(content.signature ?? '')} onChangeText={(v) => setContent('signature', v)} /></View>
                                  </View>
                                  <Field label="Imagem do lobo (URL)" value={String(content.image ?? '')} onChangeText={(v) => setContent('image', v)} />
                                  <label style={{ display: 'inline-block', cursor: 'pointer', color: '#60A5FA', fontWeight: 700, fontSize: 12 }}>
                                    Enviar/substituir imagem do lobo
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e: any) => { const f=e.target.files?.[0]; e.target.value=''; if(f) void uploadHomeSectionImage(idx,'image',f); }} />
                                  </label>
                                  <Field label="Imagem de fundo (URL)" value={String(content.bgImage ?? '')} onChangeText={(v) => setContent('bgImage', v)} />
                                  <label style={{ display: 'inline-block', cursor: 'pointer', color: '#60A5FA', fontWeight: 700, fontSize: 12 }}>
                                    Enviar imagem de fundo
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e: any) => { const f=e.target.files?.[0]; e.target.value=''; if(f) void uploadHomeSectionImage(idx,'bgImage',f); }} />
                                  </label>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Cor principal" value={String(content.accentColor ?? '#0066FF')} onChangeText={(v) => setContent('accentColor', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Cor neon/secundária" value={String(content.neonColor ?? '#00BFFF')} onChangeText={(v) => setContent('neonColor', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Cor de fundo" value={String(content.bgColor ?? '#030712')} onChangeText={(v) => setContent('bgColor', v)} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Altura (px)" value={String(content.height ?? 460)} onChangeText={(v) => setContent('height', Number(v) || 460)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Largura máx. imagem (px)" value={String(content.imageWidth ?? 520)} onChangeText={(v) => setContent('imageWidth', Number(v) || 520)} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Intensidade brilho (0-100)" value={String(content.glowIntensity ?? 65)} onChangeText={(v) => setContent('glowIntensity', Math.max(0, Math.min(100, Number(v) || 0)))} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Posição imagem (left/right)" value={String(content.imagePosition ?? 'right')} onChangeText={(v) => setContent('imagePosition', v === 'left' ? 'left' : 'right')} /></View>
                                    <View style={{ flex: 1, minWidth: 160 }}><Field label="Alinhamento texto (left/center)" value={String(content.textAlign ?? 'left')} onChangeText={(v) => setContent('textAlign', v === 'center' ? 'center' : 'left')} /></View>
                                  </View>
                                  <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
                                    {[['glow','Brilho/iluminação'],['animations','Animações'],['showSignature','Mostrar assinatura']].map(([k,label]) => (
                                      <TouchableOpacity key={k} onPress={() => setContent(k, !(content as any)[k])} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 }}>
                                        <Text style={{ color: (content as any)[k] === false ? C.muted : C.blueLight, fontWeight: '700' }}>{(content as any)[k] === false ? '☐' : '☑'} {label}</Text>
                                      </TouchableOpacity>
                                    ))}
                                  </View>
                                  <TouchableOpacity onPress={() => setSec({ content: (DEFAULT_CONFIG.homeSections ?? []).find((item) => item.id === 'original')?.content ?? {} })} style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 }}>
                                    <Text style={{ color: C.muted, fontWeight: '700' }}>Restaurar configuração padrão</Text>
                                  </TouchableOpacity>
                                </>
                              ) : null}
                              {sec.id === 'hypefind' ? (
                                <>
                                  <Field label="Eyebrow" value={String(content.eyebrow ?? '')} onChangeText={(v) => setContent('eyebrow', v)} />
                                  <Field label="Título" value={String(content.title ?? '')} onChangeText={(v) => setContent('title', v)} />
                                  <Field label="Texto" value={String(content.text ?? '')} onChangeText={(v) => setContent('text', v)} multiline />
                                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="CTA" value={String(content.ctaLabel ?? '')} onChangeText={(v) => setContent('ctaLabel', v)} /></View>
                                    <View style={{ flex: 1, minWidth: 180 }}><Field label="Link CTA" value={String(content.ctaTo ?? '')} onChangeText={(v) => setContent('ctaTo', v)} /></View>
                                  </View>
                                </>
                              ) : null}
                              {sec.id === 'destaques' ? (
                                <>
                                  <Field label="Eyebrow" value={String(content.eyebrow ?? '')} onChangeText={(v) => setContent('eyebrow', v)} />
                                  <Field label="Título" value={String(content.title ?? '')} onChangeText={(v) => setContent('title', v)} />
                                  <Field label="Texto" value={String(content.text ?? '')} onChangeText={(v) => setContent('text', v)} multiline />
                                </>
                              ) : null}
                            </View>
                          ) : null}
                        </View>
                        );
                      })}
                    </View>

                    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                      <Button title={siteCfgSaving ? 'Salvando...' : 'Salvar rascunho'} small variant="outline" onPress={() => void salvarSiteConfig(false)} disabled={siteCfgSaving} />
                      <Button title="Preview Desktop" small variant="outline" onPress={() => void abrirPreview(1280)} />
                      <Button title="Preview Tablet" small variant="outline" onPress={() => void abrirPreview(768)} />
                      <Button title="Preview 430px" small variant="outline" onPress={() => void abrirPreview(430)} />
                      <Button title="Preview Celular" small variant="outline" onPress={() => void abrirPreview(390)} />
                      <Button title="Preview 320px" small variant="outline" onPress={() => void abrirPreview(320)} />
                      <Button title={siteCfgSaving ? 'Publicando...' : 'Publicar no site'} small onPress={() => { if (window.confirm('Publicar alterações para todos os visitantes?')) void salvarSiteConfig(true); }} disabled={siteCfgSaving} />
                      <Button title="Descartar alterações" small variant="outline" onPress={() => { if (window.confirm('Descartar alterações locais e recarregar o rascunho do servidor?')) void carregarSiteConfig(); }} disabled={siteCfgSaving || siteCfgLoading} />
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Páginas customizadas</Text>
                      <Text style={s.mutedText}>Crie páginas simples publicadas em /pagina/:slug. Salve rascunho e publique para refletir no site.</Text>
                      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                        <Button title="Nova página" small variant="outline" onPress={() => {
                          const id = `pg_${Date.now()}`;
                          setCfg(['customPages'], [...customPages, { id, title: 'Nova página', slug: `pagina-${customPages.length + 1}`, enabled: true, blocks: [] }]);
                        }} />
                      </View>
                      {customPages.map((pg: any, pIdx: number) => (
                        <View key={String(pg.id || pIdx)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, gap: 10 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <TouchableOpacity onPress={() => { const next=[...customPages]; next[pIdx]={...pg, enabled: !pg.enabled}; setCfg(['customPages'], next); }}>
                              <Text style={{ color: pg.enabled === false ? C.muted : C.blueLight, fontWeight: '800' }}>{pg.enabled === false ? '☐' : '☑'}</Text>
                            </TouchableOpacity>
                            <Text style={{ color: C.white, fontWeight: '800', flex: 1 }}>{String(pg.title || 'Página')}</Text>
                            <TouchableOpacity onPress={() => { if (pIdx===0) return; const next=[...customPages]; [next[pIdx-1],next[pIdx]]=[next[pIdx],next[pIdx-1]]; setCfg(['customPages'], next); }}><Text style={{ color: C.blueLight }}>↑</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => { if (pIdx===customPages.length-1) return; const next=[...customPages]; [next[pIdx+1],next[pIdx]]=[next[pIdx],next[pIdx+1]]; setCfg(['customPages'], next); }}><Text style={{ color: C.blueLight }}>↓</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => { const copy = JSON.parse(JSON.stringify(pg)); copy.id = `pg_${Date.now()}`; copy.slug = `${String(pg.slug||'pagina')}-copia`; copy.title = `${String(pg.title||'Página')} (cópia)`; const next=[...customPages]; next.splice(pIdx+1,0,copy); setCfg(['customPages'], next); }}><Text style={{ color: C.blueLight }}>Duplicar</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => { if (!window.confirm('Excluir esta página?')) return; setCfg(['customPages'], customPages.filter((_: any, i: number) => i !== pIdx)); }}><Text style={{ color: '#FCA5A5' }}>Excluir</Text></TouchableOpacity>
                          </View>
                          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                            <View style={{ flex: 1, minWidth: 220 }}><Field label="Título" value={String(pg.title ?? '')} onChangeText={(v) => { const next=[...customPages]; next[pIdx]={...pg, title:v}; setCfg(['customPages'], next); }} /></View>
                            <View style={{ flex: 1, minWidth: 220 }}><Field label="Slug (url)" value={String(pg.slug ?? '')} onChangeText={(v) => { const next=[...customPages]; next[pIdx]={...pg, slug:v.toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-')}; setCfg(['customPages'], next); }} /></View>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <Text style={s.mutedText}>URL: /pagina/{String(pg.slug || '')}</Text>
                            <TouchableOpacity onPress={() => window.open(`/pagina/${encodeURIComponent(String(pg.slug||''))}?preview=draft`, '_blank', 'noopener,noreferrer')}><Text style={{ color: C.blueLight, fontSize: 12 }}>Pré-visualizar</Text></TouchableOpacity>
                          </View>
                          <View style={{ gap: 8 }}>
                            {(Array.isArray(pg.blocks) ? pg.blocks : []).map((b: any, bIdx: number) => (
                              <View key={String(b.id || bIdx)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, gap: 8, backgroundColor: C.surface2 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Text style={{ color: C.white, fontWeight: '700' }}>Bloco {bIdx + 1}</Text>
                                  <View style={{ flexDirection: 'row', gap: 10 }}>
                                    <TouchableOpacity onPress={() => { const cur = Array.isArray(pg.blocks) ? pg.blocks : []; if (bIdx===0) return; const blocks=[...cur]; [blocks[bIdx-1],blocks[bIdx]]=[blocks[bIdx],blocks[bIdx-1]]; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }}><Text style={{ color: C.blueLight }}>↑</Text></TouchableOpacity>
                                    <TouchableOpacity onPress={() => { const cur = Array.isArray(pg.blocks) ? pg.blocks : []; if (bIdx===cur.length-1) return; const blocks=[...cur]; [blocks[bIdx+1],blocks[bIdx]]=[blocks[bIdx],blocks[bIdx+1]]; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }}><Text style={{ color: C.blueLight }}>↓</Text></TouchableOpacity>
                                    <TouchableOpacity onPress={() => { const cur = Array.isArray(pg.blocks) ? pg.blocks : []; const copy = JSON.parse(JSON.stringify(b)); copy.id = `b_${Date.now()}`; const blocks=[...cur]; blocks.splice(bIdx+1,0,copy); const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }}><Text style={{ color: C.blueLight }}>Duplicar</Text></TouchableOpacity>
                                    <TouchableOpacity onPress={() => { const blocks=(pg.blocks||[]).filter((_: any, i: number)=>i!==bIdx); const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }}><Text style={{ color: '#FCA5A5' }}>Remover</Text></TouchableOpacity>
                                  </View>
                                </View>
                                <Field label="Título do bloco" value={String(b.title ?? '')} onChangeText={(v) => { const blocks=[...(Array.isArray(pg.blocks)?pg.blocks:[])]; blocks[bIdx]={...b, title:v}; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }} />
                                <Field label="Texto" value={String(b.text ?? '')} onChangeText={(v) => { const blocks=[...(Array.isArray(pg.blocks)?pg.blocks:[])]; blocks[bIdx]={...b, text:v}; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }} multiline />
                                <View style={{ gap: 8 }}>
                                  <Field label="Imagem (URL)" value={String(b.image ?? '')} onChangeText={(v) => { const blocks=[...(Array.isArray(pg.blocks)?pg.blocks:[])]; blocks[bIdx]={...b, image:v}; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }} />
                                  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <Button title="Enviar imagem" small variant="outline" onPress={() => abrirUploadBloco(pIdx, bIdx)} />
                                    {b.image ? <Text style={{ color: C.muted, fontSize: 11, flex: 1 }}>Imagem definida. Salve o rascunho para persistir.</Text> : null}
                                  </View>
                                  {b.image ? <Image source={{ uri: imageUrl(String(b.image)) }} style={{ width: '100%', maxWidth: 320, height: 140, borderRadius: 8, backgroundColor: C.surface }} resizeMode="cover" /> : null}
                                </View>
                                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                                  <View style={{ flex: 1, minWidth: 180 }}><Field label="Texto do botão (CTA)" value={String(b.ctaLabel ?? '')} onChangeText={(v) => { const blocks=[...(Array.isArray(pg.blocks)?pg.blocks:[])]; blocks[bIdx]={...b, ctaLabel:v}; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }} /></View>
                                  <View style={{ flex: 1, minWidth: 180 }}><Field label="Link do botão (CTA)" value={String(b.ctaTo ?? '')} onChangeText={(v) => { const blocks=[...(Array.isArray(pg.blocks)?pg.blocks:[])]; blocks[bIdx]={...b, ctaTo:v}; const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next); }} /></View>
                                </View>
                              </View>
                            ))}
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                              <Button title="Adicionar bloco" small variant="outline" onPress={() => {
                                const blocks = [...(Array.isArray(pg.blocks) ? pg.blocks : []), { id: `b_${Date.now()}`, type: 'text', title: '', text: '', image: '', ctaLabel: '', ctaTo: '' }];
                                const next=[...customPages]; next[pIdx]={...pg, blocks}; setCfg(['customPages'], next);
                              }} />
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <Text style={[s.footerTitle, { marginBottom: 0 }]}>Banco de dados e sincronização</Text>
                        <Button title={siteDbLoading ? 'Atualizando...' : 'Atualizar status'} small variant="outline" onPress={() => void carregarDbStatus()} disabled={siteDbLoading} />
                      </View>
                      <Text style={s.mutedText}>
                        O site lê/grava pelo backend no MySQL configurado. O HeidiSQL pode administrar esse mesmo banco; alterações feitas fora do backend só aparecem no site quando passarem pelas tabelas/APIs usadas pelo projeto.
                      </Text>
                      {siteDbStatus ? (
                        <View style={{ gap: 10 }}>
                          <Text style={{ color: C.white, fontSize: 13 }}>
                            Banco: <Text style={{ color: C.blueLight }}>{siteDbStatus.database}</Text> · Host: <Text style={{ color: C.blueLight }}>{siteDbStatus.host}</Text>
                          </Text>
                          <Text style={{ color: C.muted, fontSize: 12 }}>
                            Config: draft {siteDbStatus.config.hasDraft ? 'ok' : 'ausente'} · publicado {siteDbStatus.config.hasPublished ? 'ok' : 'ausente'} · atualizado {siteDbStatus.config.updatedAt ? new Date(siteDbStatus.config.updatedAt).toLocaleString('pt-BR') : '—'} · publicado em {siteDbStatus.config.publishedAt ? new Date(siteDbStatus.config.publishedAt).toLocaleString('pt-BR') : '—'}
                          </Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                            {siteDbStatus.tables.map((t) => (
                              <View key={t.table} style={{ borderWidth: 1, borderColor: t.exists ? C.line : '#7F1D1D', backgroundColor: t.exists ? C.surface2 : 'rgba(127,29,29,0.15)', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, minWidth: 160 }}>
                                <Text style={{ color: t.exists ? C.white : '#FCA5A5', fontWeight: '800', fontSize: 12 }}>{t.table}</Text>
                                <Text style={{ color: t.exists ? C.muted : '#FCA5A5', fontSize: 11 }}>{t.exists ? `${t.rows} registro(s)` : 'tabela ausente'}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      ) : (
                        <Text style={s.mutedText}>{siteDbLoading ? 'Consultando banco...' : 'Status ainda não carregado.'}</Text>
                      )}
                    </View>

                    <View style={[s.table, { padding: 18, gap: 12 }]}>
                      <Text style={[s.footerTitle, { marginBottom: 0 }]}>Histórico / Restaurar</Text>
                      {siteCfgHistory.length === 0 ? <Text style={s.mutedText}>Nenhum snapshot ainda.</Text> : siteCfgHistory.map((h) => (
                        <View key={h.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 8 }}>
                          <Text style={{ color: C.white, fontSize: 12 }}>#{h.id} · {h.action} · {new Date(h.created_at).toLocaleString('pt-BR')}</Text>
                          <TouchableOpacity onPress={() => void restaurarSiteConfig(h.id)}><Text style={{ color: C.blueLight, fontSize: 12 }}>Restaurar rascunho</Text></TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })()}
            </>
          )}
        </View>
      ) : null}

      {!loading && tab === 'produtos' ? (
        <View>
          <View style={[s.rowBetween, { marginBottom: 18 }]}>
            <Text style={[s.sectionTitle, { fontSize: 26 }]}>Produtos ({produtosVisiveis.length})</Text>
            <Button title="+ Novo produto" small onPress={openNew} />
          </View>

          {renderProductForm()}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {([
              ['todos', 'Todos'],
              ['indisponiveis', 'Indisponíveis'],
              ['baixo', `Estoque baixo (≤ ${LIMITE_ESTOQUE_BAIXO})`],
            ] as Array<[FiltroEstoque, string]>).map(([valor, rotulo]) => (
              <TouchableOpacity
                key={valor}
                onPress={() => setFiltroEstoque(valor)}
                accessibilityRole="button"
                accessibilityLabel={`Filtrar estoque: ${rotulo}`}
                accessibilityState={{ selected: filtroEstoque === valor }}
                style={{ borderWidth: 1, borderColor: filtroEstoque === valor ? C.blueLight : C.line, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 }}
              >
                <Text style={{ color: filtroEstoque === valor ? C.blueLight : C.muted, fontSize: 12 }}>{rotulo}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView horizontal>
            <View style={[s.table, { minWidth: 640 }]}>
              <View style={s.tableHead}>
                <Text style={[s.th, { flex: 2 }]}>Produto</Text>
                <Text style={[s.th, { flex: 1 }]}>Preço</Text>
                <Text style={[s.th, { flex: 0.5 }]}>Ordem</Text>
                <Text style={[s.th, { flex: 1 }]}>Estoque</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Status</Text>
                <Text style={[s.th, { flex: 1.6 }]}>Ações</Text>
              </View>
              {produtosVisiveis.map((product) => (
                <View key={product.id} style={s.tableRow}>
                  <View style={{ flex: 2, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {product.image_url?.trim() ? <Image source={{ uri: imageUrl(product.image_url) }} style={s.tableImg} resizeMode="cover" /> : null}
                    <View style={{ flex: 1 }}>
                      <Text style={[s.td, { fontWeight: '700' }]} numberOfLines={1}>{product.name}</Text>
                      <Text style={{ color: C.muted, fontSize: 11 }}>
                        {product.category_name}
                        {product.stock === 0 ? ' · Indisponível' : ''}
                        {product.active === 0 ? ' · Inativo' : ''}
                      </Text>
                    </View>
                  </View>
                  <Text style={[s.td, { flex: 1 }]}>
                    {priceLabel(Number(product.effective_price ?? product.price))}
                    {Number(product.promo_price ?? 0) > 0 && Number(product.promo_price) < Number(product.price) ? ' (promo)' : ''}
                  </Text>
                  <Text style={[s.td, { flex: 0.5 }]}>{product.sort_order ?? 0}</Text>
                  <Text style={[s.td, { flex: 1, color: product.stock <= LIMITE_ESTOQUE_BAIXO ? '#FCA5A5' : C.white }]}>{product.stock}</Text>
                  <Text style={[s.td, { flex: 0.8, color: product.status === 'draft' ? '#FBBF24' : '#86EFAC' }]}>{product.status === 'draft' ? 'Rascunho' : 'Publicado'}</Text>
                  <View style={{ flex: 1.6, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {product.status !== 'draft' ? (
                      <TouchableOpacity onPress={() => window.open(`/produto/${encodeURIComponent(product.slug)}`, '_blank', 'noopener,noreferrer')}>
                        <Text style={{ color: C.blueLight, fontSize: 12 }}>Ver</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity onPress={() => openEdit(product)}><Text style={{ color: C.blueLight, fontSize: 12 }}>Editar</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => void deleteProduct(product)}><Text style={{ color: '#FCA5A5', fontSize: 12 }}>Excluir</Text></TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          {produtosVisiveis.length === 0 ? (
            <EmptyView title="Nenhum produto" text="Não há produtos para este filtro de estoque." />
          ) : null}
        </View>
      ) : null}

      {!loading && tab === 'importar' ? (
        <View>
          <View style={[s.card, { padding: 24 }]}>
            <Text style={[s.sectionTitle, { fontSize: 26 }]}>Importar imagens</Text>
            <Text style={[s.pageText, { marginTop: 8 }]}>
              Envie várias imagens ou um arquivo ZIP. Cada imagem vira um produto independente: a marca escrita na peça é lida automaticamente e o nome fica no formato "Tipo Marca". Depois revise e publique tudo de uma vez. Limite: 100 imagens por vez.
            </Text>
            {createElement('input', {
              ref: fileInputRef,
              type: 'file',
              multiple: true,
              accept: 'image/*,.zip',
              style: { display: 'none' },
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                setImportFiles(Array.from(event.target.files ?? []));
                setImportResult(null);
                event.target.value = '';
              },
            })}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
              <Button title="Selecionar imagens ou ZIP" onPress={() => fileInputRef.current?.click()} />
              {importFiles.length ? (
                <Button title={`Importar ${importFiles.length} arquivo(s)`} variant="outline" onPress={() => void runImport()} disabled={importing} />
              ) : null}
            </View>
            {importFiles.length ? (
              <Text style={[s.mutedText, { marginTop: 14 }]}>
                Selecionados: {importFiles.slice(0, 8).map((file) => file.name).join(', ')}
                {importFiles.length > 8 ? ` ... e mais ${importFiles.length - 8}` : ''}
              </Text>
            ) : null}
          </View>

          {importResult ? (
            <View style={[s.card, { padding: 24, marginTop: 20 }]}>
              <Text style={s.summaryTitle}>Resultado da importação</Text>
              <Text style={[s.td, { marginTop: 10 }]}>{importResult.created} produto(s) criado(s) como rascunho.</Text>
              {importResult.warnings.map((warning, index) => (
                <Text key={index} style={{ color: '#FCA5A5', fontSize: 12, marginTop: 6 }}>• {warning}</Text>
              ))}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <Button title="Revisar produtos" small onPress={() => setTab('revisao')} />
                <Button title="Limpar resultado" small variant="outline" onPress={() => setImportResult(null)} />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {!loading && tab === 'revisao' ? (
        <View>
          <View style={[s.rowBetween, { marginBottom: 18 }]}>
            <View>
              <Text style={[s.sectionTitle, { fontSize: 26 }]}>Revisão ({drafts.length})</Text>
              <Text style={s.mutedText}>Confira e corrija nomes e marcas. Descrição, preço, tamanho, cor e estoque são opcionais.</Text>
            </View>
            <Button title={`Publicar selecionados (${selected.length})`} small onPress={() => void publishSelected()} disabled={!selected.length} />
          </View>

          {renderProductForm()}

          {drafts.length === 0 ? (
            <EmptyView title="Nenhum rascunho" text="Importe imagens para criar produtos e depois revise aqui." />
          ) : (
            <View style={{ gap: 12 }}>
              {drafts.map((product) => {
                const missing = missingFields(product);
                const isSelected = selected.includes(product.id);
                return (
                  <View key={product.id} style={[s.card, { padding: 14, flexDirection: 'row', gap: 14, alignItems: 'flex-start' }]}>
                    {createElement('input', {
                      type: 'checkbox',
                      checked: isSelected,
                      onChange: (event: ChangeEvent<HTMLInputElement>) => {
                        const checked = event.target.checked;
                        setSelected((current) => checked ? [...current, product.id] : current.filter((id) => id !== product.id));
                      },
                      style: { width: 18, height: 18, accentColor: '#2563EB', marginTop: 4 },
                    })}
                    <Image source={{ uri: imageUrl(product.image_url) }} style={{ width: 76, height: 76, borderRadius: 8 }} resizeMode="cover" />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.td, { fontWeight: '700' }]}>{product.name}</Text>
                      <Text style={{ color: C.muted, fontSize: 12, marginTop: 3 }}>
                        {product.category_name}{product.brand ? ` · ${product.brand}` : ' · marca não identificada'}
                      </Text>
                      <Text style={{ color: missing.length ? '#FCA5A5' : C.success, fontSize: 12, marginTop: 6 }}>
                        {missing.length ? `Falta: ${missing.join(', ')}` : 'Pronto para publicar'}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                        <TouchableOpacity onPress={() => openEdit(product)}>
                          <Text style={{ color: C.blueLight, fontSize: 12 }}>Editar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => void deleteProduct(product)}>
                          <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Excluir</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      {!loading && tab === 'pedidos' ? (
        <View style={{ gap: 18 }}>
          <Text style={s.pageText}>Atualize status, filtre e veja detalhes do pedido. Cancelar devolve estoque automaticamente e cancelados não podem ser reativados.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 220 }}><Field label="Buscar" value={orderQuery} onChangeText={setOrderQuery} placeholder="ID, cliente ou status" /></View>
            <View style={{ minWidth: 180 }}>
              <Text style={s.label}>Status</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(['all','pending','paid','shipped','delivered','cancelled'] as const).map((st) => (
                  <TouchableOpacity key={st} onPress={() => setOrderStatusFilter(st)} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: orderStatusFilter===st?C.blue:C.line, backgroundColor: orderStatusFilter===st?'rgba(37,99,235,.15)':'transparent' }}>
                    <Text style={{ color: orderStatusFilter===st?C.blueLight:C.muted, fontSize: 11, fontWeight: '700' }}>{st==='all'?'Todos':statusLabel(st)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
          {orderDetail ? (
            <View style={[s.table, { padding: 18, gap: 10 }]}>
              <View style={[s.rowBetween, { flexWrap: 'wrap', gap: 10 }]}>
                <Text style={[s.footerTitle, { marginBottom: 0 }]}>Pedido #{orderDetail.id}</Text>
                <TouchableOpacity onPress={() => setOrderDetail(null)}><Text style={{ color: C.blueLight, fontSize: 12 }}>Fechar</Text></TouchableOpacity>
              </View>
              <Text style={s.mutedText}>Cliente: {String((orderDetail as any).customer_name || orderDetail.customer || '')} {((orderDetail as any).customer_email) ? `• ${(orderDetail as any).customer_email}` : ''}</Text>
              <Text style={s.mutedText}>Status: {statusLabel(orderDetail.status)} • Pagamento: {String(orderDetail.payment_method || '—')} • Data: {fmtDate(orderDetail.created_at)}</Text>
              <Text style={s.mutedText}>Endereço: {[(orderDetail as any).shipping_address,(orderDetail as any).shipping_city,(orderDetail as any).shipping_zip].filter(Boolean).join(' • ') || '—'}</Text>
              <Text style={s.mutedText}>Total: {money(orderDetail.total)} {Number((orderDetail as any).discount||0)>0 ? `• Desconto: ${money(Number((orderDetail as any).discount||0))}` : ''} {orderDetail.coupon ? `• Cupom: ${orderDetail.coupon}` : ''}</Text>
              <View style={{ gap: 8 }}>
                {((orderDetail as any).items||[]).map((it:any) => (
                  <View key={String(it.id)+String(it.product_id)} style={{ flexDirection:'row', justifyContent:'space-between', gap:10, borderBottomWidth:1, borderBottomColor:C.line, paddingVertical:6 }}>
                    <Text style={{ color:C.white, flex:1 }}>{it.product_name}{it.size ? ` (${it.size})` : ''} x{it.quantity}</Text>
                    <Text style={{ color:C.muted }}>{money(Number(it.unit_price||0)*Number(it.quantity||0))}</Text>
                  </View>
                ))}
                {((orderDetail as any).items||[]).length===0 ? <Text style={s.mutedText}>Itens não disponíveis neste resumo.</Text> : null}
              </View>
            </View>
          ) : null}
          <ScrollView horizontal>
            <View style={[s.table, { minWidth: 760 }]}>
              <View style={s.tableHead}>
                <Text style={[s.th, { flex: 0.5 }]}>Pedido</Text>
                <Text style={[s.th, { flex: 1.2 }]}>Cliente</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Total</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Status</Text>
                <Text style={[s.th, { flex: 1 }]}>Data</Text>
                <Text style={[s.th, { flex: 1.8 }]}>Ações</Text>
              </View>
              {orders.filter((o) => {
                const q = orderQuery.trim().toLowerCase();
                const okStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
                const okQ = !q || String(o.id).includes(q) || String(o.customer||'').toLowerCase().includes(q) || String(o.status||'').toLowerCase().includes(q);
                return okStatus && okQ;
              }).map((order) => {
                const next = nextStatus(order.status);
                return (
                  <View key={order.id} style={s.tableRow}>
                    <Text style={[s.td, { flex: 0.5 }]}>#{order.id}</Text>
                    <Text style={[s.td, { flex: 1.2 }]} numberOfLines={1}>{order.customer}</Text>
                    <Text style={[s.td, { flex: 0.8 }]}>{money(order.total)}</Text>
                    <Text style={[s.td, { flex: 0.8, color: statusColor(order.status) }]}>{statusLabel(order.status)}</Text>
                    <Text style={[s.td, { flex: 1, color: C.muted, fontSize: 11 }]} numberOfLines={1}>{fmtDate(order.created_at)}</Text>
                    <View style={{ flex: 1.8, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      <TouchableOpacity onPress={async () => { try { setOrderLoadingId(order.id); const d = await api.adminOrder(order.id); setOrderDetail(d as any); } catch(e:any){ show(e?.message||'Não foi possível carregar o pedido.',true); } finally { setOrderLoadingId(null); } }} accessibilityRole="button">
                        <Text style={{ color: C.blueLight, fontSize: 11 }}>{orderLoadingId===order.id?'Carregando...':'Detalhes'}</Text>
                      </TouchableOpacity>
                      {next ? (
                        <TouchableOpacity onPress={() => void changeStatus(order.id, next)} accessibilityRole="button">
                          <Text style={{ color: C.blueLight, fontSize: 11, fontWeight: '700' }}>Avançar → {statusLabel(next)}</Text>
                        </TouchableOpacity>
                      ) : null}
                      {order.status !== 'cancelled' && order.status !== 'delivered' ? (
                        <TouchableOpacity onPress={() => { if (window.confirm(`Cancelar pedido #${order.id}? O estoque será devolvido.`)) void changeStatus(order.id, 'cancelled'); }} accessibilityRole="button">
                          <Text style={{ color: '#FCA5A5', fontSize: 11 }}>Cancelar</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
          {orders.length === 0 ? <EmptyView title="Nenhum pedido" text="Os pedidos realizados aparecerão aqui." /> : null}
        </View>
      ) : null}

      {!loading && tab === 'cupons' ? (
        <View style={{ gap: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <Text style={s.pageText}>Cadastre, edite, ative e exclua os cupons da loja. As condições exibidas ao cliente vêm destes campos.</Text>
            <Button title="Novo cupom" small onPress={abrirNovoCupom} />
          </View>

          {cupomFormAberto ? (
            <View style={[s.table, { padding: 18, gap: 12 }]}>
              <Text style={[s.footerTitle, { marginBottom: 0 }]}>{cupomEditando ? `Editar ${cupomEditando}` : 'Novo cupom'}</Text>
              <Text style={s.label}>Tipo de desconto</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {(['percent', 'fixed'] as const).map((tipo) => (
                  <TouchableOpacity
                    key={tipo}
                    testID={`hs-cupom-tipo-${tipo}`}
                    accessibilityRole="button"
                    onPress={() => setCupom('discountType', tipo)}
                    style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8, backgroundColor: cupomForm.discountType === tipo ? C.blue : C.surface2, borderWidth: 1, borderColor: cupomForm.discountType === tipo ? C.blue : C.line }}
                  >
                    <Text style={{ color: C.white, fontSize: 12 }}>{tipo === 'percent' ? 'Percentual (%)' : 'Valor fixo (R$)'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <View style={{ flex: 1, minWidth: 180 }}><Field label="Código" value={cupomForm.code} onChangeText={(valor) => setCupom('code', valor.toUpperCase())} placeholder="HYPE40" /></View>
                {cupomForm.discountType === 'fixed' ? (
                  <View style={{ flex: 1, minWidth: 130 }}><Field label="Valor fixo (R$)" value={cupomForm.fixedValue} onChangeText={(valor) => setCupom('fixedValue', valor)} keyboardType="numeric" placeholder="20" /></View>
                ) : (
                  <View style={{ flex: 1, minWidth: 130 }}><Field label="Percentual (%)" value={cupomForm.percent} onChangeText={(valor) => setCupom('percent', valor)} keyboardType="numeric" placeholder="15" /></View>
                )}
                <View style={{ flex: 1, minWidth: 130 }}><Field label="Valor mínimo (R$)" value={cupomForm.minValue} onChangeText={(valor) => setCupom('minValue', valor)} keyboardType="numeric" /></View>
                <View style={{ flex: 1, minWidth: 130 }}><Field label="Teto do desconto (R$)" value={cupomForm.maxDiscount} onChangeText={(valor) => setCupom('maxDiscount', valor)} keyboardType="numeric" placeholder="Vazio = sem teto" /></View>
                <View style={{ flex: 1, minWidth: 140 }}><Field label="Início (AAAA-MM-DD)" value={cupomForm.validFrom} onChangeText={(valor) => setCupom('validFrom', valor)} placeholder="2026-01-01" /></View>
                <View style={{ flex: 1, minWidth: 140 }}><Field label="Validade (AAAA-MM-DD)" value={cupomForm.validUntil} onChangeText={(valor) => setCupom('validUntil', valor)} placeholder="2026-12-31" /></View>
                <View style={{ flex: 1, minWidth: 130 }}><Field label="Limite de usos" value={cupomForm.usageLimit} onChangeText={(valor) => setCupom('usageLimit', valor)} keyboardType="numeric" placeholder="Vazio = ilimitado" /></View>
                <View style={{ flex: 1, minWidth: 180 }}><Field label="IDs dos produtos" value={cupomForm.eligibleProducts} onChangeText={(valor) => setCupom('eligibleProducts', valor)} placeholder="12, 25, 30" /></View>
                <View style={{ flex: 1, minWidth: 180 }}><Field label="IDs das categorias" value={cupomForm.eligibleCategories} onChangeText={(valor) => setCupom('eligibleCategories', valor)} placeholder="3, 7" /></View>
                <View style={{ flex: 1, minWidth: 220 }}><Field label="Clientes exclusivos (ID ou e-mail)" value={cupomForm.exclusiveCustomers} onChangeText={(valor) => setCupom('exclusiveCustomers', valor)} placeholder="18, doador@email.com" /></View>
                <View style={{ flex: 2, minWidth: 260 }}><Field label="Condições exibidas ao cliente" value={cupomForm.conditionsText} onChangeText={(valor) => setCupom('conditionsText', valor)} multiline placeholder="Texto livre, sem condições inventadas" /></View>
              </View>
              <View style={{ flexDirection: 'row', gap: 24, flexWrap: 'wrap' }}>
                <TouchableOpacity testID="hs-cupom-ativo" accessibilityRole="checkbox" accessibilityState={{ checked: cupomForm.active }} onPress={() => setCupom('active', !cupomForm.active)}>
                  <Text style={{ color: cupomForm.active ? '#86EFAC' : C.muted, fontSize: 13 }}>{cupomForm.active ? '☑ Ativo' : '☐ Inativo'}</Text>
                </TouchableOpacity>
                <TouchableOpacity testID="hs-cupom-acumulavel" accessibilityRole="checkbox" accessibilityState={{ checked: cupomForm.stackable }} onPress={() => setCupom('stackable', !cupomForm.stackable)}>
                  <Text style={{ color: cupomForm.stackable ? '#86EFAC' : C.muted, fontSize: 13 }}>{cupomForm.stackable ? '☑ Acumulável no cadastro' : '☐ Não acumulável no cadastro'}</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Salvar cupom" small onPress={() => void salvarCupom()} disabled={!cupomForm.code.trim() || (cupomForm.discountType === 'fixed' ? !(Number(cupomForm.fixedValue) > 0) : !(Number(cupomForm.percent) > 0))} />
                <Button title="Cancelar" variant="outline" small onPress={() => setCupomFormAberto(false)} />
              </View>
            </View>
          ) : null}

          <ScrollView horizontal>
            <View style={[s.table, { minWidth: 820 }]}>
              <View style={s.tableHead}>
                <Text style={[s.th, { flex: 1.2 }]}>Código</Text>
                <Text style={[s.th, { flex: 0.6 }]}>Desconto</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Mínimo</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Teto</Text>
                <Text style={[s.th, { flex: 1.2 }]}>Validade</Text>
                <Text style={[s.th, { flex: 0.8 }]}>Usos</Text>
                <Text style={[s.th, { flex: 0.7 }]}>Status</Text>
                <Text style={[s.th, { flex: 1.5 }]}>Ações</Text>
              </View>
              {cupons.map((cupom) => (
                <View key={cupom.code} style={s.tableRow}>
                  <Text testID={`hs-cupom-linha-${cupom.code}`} style={[s.td, { flex: 1.2, fontWeight: '800' }]}>{cupom.code}</Text>
                  <Text style={[s.td, { flex: 0.6 }]}>{cupom.discount_type === 'fixed' ? `${money(Number(cupom.fixed_value ?? 0))} OFF` : `${cupom.percent}%`}</Text>
                  <Text style={[s.td, { flex: 0.8 }]}>{money(Number(cupom.min_value ?? 0))}</Text>
                  <Text style={[s.td, { flex: 0.8 }]}>{cupom.max_discount === null ? '—' : money(Number(cupom.max_discount))}</Text>
                  <Text style={[s.td, { flex: 1.2 }]}>{cupom.valid_from || 'início'} → {cupom.valid_until || 'sem fim'}</Text>
                  <Text style={[s.td, { flex: 0.8 }]}>{cupom.used_count}{cupom.usage_limit ? `/${cupom.usage_limit}` : ''}</Text>
                  <Text style={[s.td, { flex: 0.7, color: Boolean(cupom.active) ? '#86EFAC' : '#FCA5A5' }]}>{Boolean(cupom.active) ? 'Ativo' : 'Inativo'}</Text>
                  <View style={{ flex: 1.5, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <TouchableOpacity testID={`hs-cupom-editar-${cupom.code}`} onPress={() => abrirEditarCupom(cupom)}><Text style={{ color: C.blueLight, fontSize: 11 }}>Editar</Text></TouchableOpacity>
                    <TouchableOpacity testID={`hs-cupom-status-${cupom.code}`} onPress={() => void alternarCupom(cupom)}><Text style={{ color: C.blueLight, fontSize: 11 }}>{Boolean(cupom.active) ? 'Desativar' : 'Ativar'}</Text></TouchableOpacity>
                    <TouchableOpacity testID={`hs-cupom-excluir-${cupom.code}`} onPress={() => void excluirCupom(cupom)}><Text style={{ color: '#FCA5A5', fontSize: 11 }}>Excluir</Text></TouchableOpacity>
                  </View>
                </View>
              ))}
              {cupons.length === 0 ? <View style={{ padding: 30 }}><Text style={s.mutedText}>Nenhum cupom cadastrado.</Text></View> : null}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {!loading && tab === 'usuarios' ? (
        <View>
          <ScrollView horizontal>
            <View style={[s.table, { minWidth: 640 }]}>
              <View style={s.tableHead}>
                <Text style={[s.th, { flex: 1.5 }]}>Nome</Text>
                <Text style={[s.th, { flex: 1.5 }]}>E-mail</Text>
                <Text style={[s.th, { flex: 0.7 }]}>Pedidos</Text>
                <Text style={[s.th, { flex: 1.3 }]}>Perfil</Text>
                <Text style={[s.th, { flex: 1 }]}>Ações</Text>
              </View>
              {users.map((target) => (
                <View key={target.id} style={s.tableRow}>
                  <Text style={[s.td, { flex: 1.5 }]} numberOfLines={1}>{target.name}</Text>
                  <Text style={[s.td, { flex: 1.5, color: C.muted }]} numberOfLines={1}>{target.email}</Text>
                  <Text style={[s.td, { flex: 0.7 }]}>{target.orders}</Text>
                  <Text style={[s.td, { flex: 1.3, color: target.role === 'admin' ? C.blueLight : C.white }]}>{target.role}</Text>
                  <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    <TouchableOpacity onPress={() => void changeRole(target)}>
                      <Text style={{ color: C.blueLight, fontSize: 11 }}>{target.role === 'admin' ? 'Cliente' : 'Admin'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => void deleteUser(target)}>
                      <Text style={{ color: '#FCA5A5', fontSize: 11 }}>Excluir</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          {users.length === 0 ? <EmptyView title="Nenhum usuário" text="Os usuários cadastrados aparecerão aqui." /> : null}
        </View>
      ) : null}

      {!loading && tab === 'hypefind' ? (
        <View style={{ gap: 18 }}>
          <Text style={s.pageText}>Estatísticas de buscas e informações gerais de utilização do HYPE FIND. Dados privados, tokens e configurações secretas não são exibidos.</Text>
          {hypeFindError ? <EmptyView title="Erro ao carregar HYPE FIND" text={hypeFindError} /> : null}
          {hypeFindStats ? (
            <View style={s.wrap}>
              <View style={s.statCard}><Text style={s.statCardLabel}>Buscas</Text><Text style={s.statCardValue}>{hypeFindStats.searches.total}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Usuários com busca</Text><Text style={s.statCardValue}>{hypeFindStats.searches.users}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Buscas com foto</Text><Text style={s.statCardValue}>{hypeFindStats.searches.withPhoto}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Erros externos</Text><Text style={s.statCardValue}>{hypeFindStats.searches.externalErrors}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Itens salvos</Text><Text style={s.statCardValue}>{hypeFindStats.savedItems.total}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Favoritos</Text><Text style={s.statCardValue}>{hypeFindStats.savedItems.favorites}</Text></View>
            </View>
          ) : !hypeFindError ? <LoadingView label="Carregando estatísticas do HYPE FIND..." /> : null}
          {hypeFindSettings ? (
            <View style={[s.card, { padding: 20, gap: 10 }]}>
              <Text style={s.summaryTitle}>Informações gerais</Text>
              <Text style={s.mutedText}>Integrações externas: {hypeFindSettings.integrations.length === 0 ? 'nenhuma configurada' : hypeFindSettings.integrations.map((i) => `${i.provider} (${i.enabled ? 'ativa' : 'inativa'}${i.mode ? `, modo ${i.mode}` : ''})`).join(' · ')}</Text>
              <Text style={s.mutedText}>Configurações públicas: {Object.keys(hypeFindSettings.settings || {}).filter((k) => !/secret|token|password|ref|key|private/i.test(k)).length} chave(s) segura(s)</Text>
            </View>
          ) : null}
          <View style={s.table}>
            <View style={s.tableHead}>
              <Text style={[s.th, { flex: 0.5 }]}>ID</Text>
              <Text style={[s.th, { flex: 1.2 }]}>Usuário</Text>
              <Text style={[s.th, { flex: 1 }]}>Termo</Text>
              <Text style={[s.th, { flex: 0.7 }]}>Tipo</Text>
              <Text style={[s.th, { flex: 0.6 }]}>Foto</Text>
              <Text style={[s.th, { flex: 0.6 }]}>Total</Text>
              <Text style={[s.th, { flex: 0.9 }]}>Externo</Text>
              <Text style={[s.th, { flex: 1.2 }]}>Data</Text>
            </View>
            {hypeFindSearches.slice(0, 50).map((row) => (
              <View key={row.id} style={s.tableRow}>
                <Text style={[s.td, { flex: 0.5 }]}>#{row.id}</Text>
                <Text style={[s.td, { flex: 1.2 }]} numberOfLines={1}>{row.userName || row.userEmail || `Usuário ${row.userId}`}</Text>
                <Text style={[s.td, { flex: 1 }]} numberOfLines={1}>{row.termo || '—'}</Text>
                <Text style={[s.td, { flex: 0.7 }]} numberOfLines={1}>{row.grupo || '—'}</Text>
                <Text style={[s.td, { flex: 0.6 }]}>{row.temFoto ? 'Sim' : 'Não'}</Text>
                <Text style={[s.td, { flex: 0.6 }]}>{row.total}</Text>
                <Text style={[s.td, { flex: 0.9 }]} numberOfLines={1}>{row.externalStatus || '—'}</Text>
                <Text style={[s.td, { flex: 1.2, color: C.muted }]} numberOfLines={1}>{row.createdAt ? new Date(row.createdAt).toLocaleString('pt-BR') : '—'}</Text>
              </View>
            ))}
            {hypeFindSearches.length === 0 && !hypeFindError ? <View style={{ padding: 30 }}><Text style={s.mutedText}>Nenhuma busca registrada ainda.</Text></View> : null}
          </View>
        </View>
      ) : null}

      {!loading && tab === 'meucatalogo' ? (
        <View style={{ gap: 18 }}>
          <Text style={s.pageText}>Estatísticas de catálogos e itens salvos pelos usuários no Meu Catálogo.</Text>
          {meuCatalogoError ? <EmptyView title="Erro ao carregar Meu Catálogo" text={meuCatalogoError} /> : null}
          {meuCatalogoStats ? (
            <View style={s.wrap}>
              <View style={s.statCard}><Text style={s.statCardLabel}>Catálogos</Text><Text style={s.statCardValue}>{meuCatalogoStats.catalogs.total}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Usuários com catálogo</Text><Text style={s.statCardValue}>{meuCatalogoStats.catalogs.users}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Itens salvos</Text><Text style={s.statCardValue}>{meuCatalogoStats.items.total}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Favoritos</Text><Text style={s.statCardValue}>{meuCatalogoStats.items.favorites}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Produtos internos</Text><Text style={s.statCardValue}>{meuCatalogoStats.items.internos}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Resultados externos</Text><Text style={s.statCardValue}>{meuCatalogoStats.items.externos}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Fotos/pesquisas</Text><Text style={s.statCardValue}>{meuCatalogoStats.items.fotos}</Text></View>
              <View style={s.statCard}><Text style={s.statCardLabel}>Ilustrativas</Text><Text style={s.statCardValue}>{meuCatalogoStats.items.ilustrativas ?? 0}</Text></View>
            </View>
          ) : !meuCatalogoError ? <LoadingView label="Carregando estatísticas do Meu Catálogo..." /> : null}
        </View>
      ) : null}
      {previewLargura !== null ? createElement('div', {
        id: 'hs-preview-modal',
        style: { position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(2,6,23,0.92)', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 },
      },
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <Text style={{ color: C.white, fontWeight: '800', flex: 1 }}>Preview do rascunho — {previewLargura}px</Text>
          <Text style={{ color: C.muted, fontSize: 11, flexBasis: '100%' }}>Textos e imagens já salvos aparecem aqui; alterações ainda não salvas não aparecem.</Text>
          {([1280, 768, 430, 390, 320] as const).map((largura) => (
            <TouchableOpacity key={largura} onPress={() => setPreviewLargura(largura)}>
              <Text style={{ color: previewLargura === largura ? C.blueLight : C.muted, fontWeight: '800' }}>
                {largura === 1280 ? 'Desktop' : largura === 768 ? 'Tablet' : `${largura}px`}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => setPreviewLargura(null)}>
            <Text style={{ color: '#FCA5A5', fontWeight: '800' }}>Fechar</Text>
          </TouchableOpacity>
        </View>,
        <View style={{ flex: 1, alignItems: 'center', overflow: 'hidden' }}>
          {createElement('iframe', {
            id: 'hs-preview-frame',
            src: '/?preview=draft',
            title: 'Preview do site',
            style: { width: '100%', maxWidth: previewLargura, height: '100%', border: 0, backgroundColor: '#050A14' },
          })}
        </View>,
      ) : null}
    </View>
  );
}