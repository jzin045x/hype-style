export interface Category {
  id: number;
  name: string;
  slug: string;
  total: number;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  active: number | boolean;
  sort_order: number;
  productCount: number;
}

export interface Banner {
  id: number;
  slot: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkTo: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  sortOrder: number;
}

export type BannerInput = Omit<Banner, 'id'>;

export interface Brand {
  name: string;
  total: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  position: number;
}

export interface Product {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  promo_price?: number | string | null;
  effective_price?: number | string;
  stock: number;
  image_url: string;
  badge: string | null;
  featured: number;
  sort_order?: number;
  active: number;
  brand?: string | null;
  sizes?: string | null;
  colors?: string | null;
  variants_json?: string | null;
  status?: 'draft' | 'published';
  import_batch?: number | null;
  images?: ProductImage[];
  created_at?: string;
  category_name: string;
  category_slug?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone?: string;
  cpf?: string;
  isDonor?: boolean;
  isElderly?: boolean;
  isDisabled?: boolean;
  dropAlerts?: boolean;
  coupon?: string;
  birthDate?: string;
  /** Flags calculadas no backend: o navegador nunca é a fonte da verdade. */
  isMinor?: boolean;
  missingBirthDate?: boolean;
  needsGuardianAuthorization?: boolean;
}

export interface RegisterFlags {
  isElderly: boolean;
  isDisabled: boolean;
  birthDate?: string;
}

export type GuardianStatus = 'pending' | 'confirmed' | 'expired' | 'revoked';

export interface GuardianAuthorization {
  id: number;
  status: GuardianStatus;
  guardianName: string;
  guardianEmail: string;
  guardianCpfLast4: string;
  expiresAt: string;
  createdAt: string;
  confirmedAt: string | null;
}

export interface GuardianStatusResponse {
  authorization: GuardianAuthorization | null;
  isMinor: boolean;
  missingBirthDate: boolean;
  needsGuardianAuthorization: boolean;
}

export interface Profile extends User {}

export interface SiteAsset {
  slot: string;
  imageUrl: string;
  posX: number;
  posY: number;
  widthPct: number;
  positioned: boolean;
  visible: boolean;
}

export interface SiteContent {
  texts: Record<string, string>;
  assets: SiteAsset[];
}

export interface SiteNavLink { id: string; label: string; to: string; visible: boolean; }

export interface SiteConfigData {
  store?: { name?: string; slogan?: string; email?: string; phone?: string; whatsapp?: string; address?: string; city?: string; cnpj?: string };
  appearance?: { accent?: string; accentLight?: string; bg?: string; surface?: string; surface2?: string; line?: string; fontBody?: string; fontHeading?: string; radius?: number; buttonRadius?: number; cardRadius?: number; shadow?: string; gradientFrom?: string; gradientTo?: string; headerLogoHeight?: number; footerLogoHeight?: number };
  social?: { instagram?: string; whatsapp?: string; tiktok?: string };
  seo?: { title?: string; description?: string; keywords?: string };
  features?: Record<string, boolean>;
  homeSections?: Array<{ id: string; label: string; enabled: boolean; content?: Record<string, any> }>;
  customPages?: Array<{ id: string; title: string; slug: string; enabled: boolean; blocks: Array<{ id: string; type: string; title: string; text: string; image: string; ctaLabel: string; ctaTo: string }> }>;
  announcementBar?: { enabled?: boolean; text?: string; link?: string; bg?: string; color?: string };
  header?: { showSearch?: boolean; showThemeSwitcher?: boolean; showAccessibility?: boolean };
  footer?: { showSocial?: boolean; bottomText?: string };
  navigation?: { header?: SiteNavLink[]; footerNav?: SiteNavLink[]; footerAccount?: SiteNavLink[] };
  [key: string]: unknown;
}

export interface SiteConfigResponse {
  config: SiteConfigData;
  updatedAt: string | null;
  publishedAt: string | null;
}

export interface AdminSiteConfigResponse extends SiteConfigResponse {
  draft: SiteConfigData;
  published: SiteConfigData;
  history: Array<{ id: number; action: string; created_at: string }>;
}

export interface SiteConfigDbStatus {
  ok: boolean;
  database: string;
  host: string;
  tables: Array<{ table: string; exists: boolean; rows: number }>;
  config: { updatedAt: string | null; publishedAt: string | null; hasDraft: boolean; hasPublished: boolean };
}

export interface WishlistItem {
  id: number;
  name: string;
  slug: string;
  price: number;
  image_url: string;
  stock: number;
  brand?: string | null;
  category_name?: string;
}

export interface HypeFindResultado {
  id: number;
  name: string;
  slug: string;
  price: number;
  image_url: string;
  brand: string | null;
  colors: string[] | string | null;
  sizes?: string[];
  stock?: number;
  category?: string | null;
  similarity?: number;
  similarityLabel?: string;
  available?: boolean;
  kind?: 'REAL';
}

export interface HypeFindExterno {
  status: 'sem_integracao';
  mensagem: string;
  fontes: string[];
}

export interface HypeFindStatus extends HypeFindExterno {
  buscaInterna: 'disponivel';
}

export interface HypeFindAnaliseAttr {
  valor: string | null;
  confianca: 'alta' | 'media' | 'baixa';
  origem: string;
}

export interface HypeFindAnalise {
  tipo: HypeFindAnaliseAttr;
  cor: HypeFindAnaliseAttr;
  estilo: HypeFindAnaliseAttr;
  detalhes: string[];
  observacao: string;
}

export interface HypeFindReferenciaIlustrativa {
  id: string;
  kind: 'ILUSTRATIVO';
  title: string;
  tipo: 'roupas' | 'tenis' | 'geral';
  cor: string;
  estilo: 'streetwear' | 'esportivo' | 'casual' | 'minimalista' | 'classico';
  detalhes: string[];
  descricao: string;
  imageUrl: string;
  disclaimer: string;
}

export interface HypeFindProdutoColecaoIlustrativa {
  id: string;
  kind: 'ILUSTRATIVO';
  title: string;
  tipo: 'roupas' | 'tenis' | 'geral';
  cor: string;
  estilo: 'streetwear' | 'esportivo' | 'casual' | 'minimalista' | 'classico';
  descricao: string;
  imageUrl: string;
}

export interface HypeFindColecaoIlustrativa {
  id: string;
  kind: 'ILUSTRATIVO';
  brand: string;
  conceito: string;
  descricao: string;
  estilo: 'streetwear' | 'esportivo' | 'casual' | 'minimalista' | 'classico';
  imageUrl: string;
  produtos: HypeFindProdutoColecaoIlustrativa[];
  disclaimer: string;
}

export interface HypeFindBusca {
  id: number;
  termo: string | null;
  cor: string | null;
  grupo: 'roupas' | 'tenis' | null;
  temFoto: boolean;
  total: number;
  exibidos: number;
  resultados: HypeFindResultado[];
  produtosReais?: HypeFindResultado[];
  referenciasIlustrativas?: HypeFindReferenciaIlustrativa[];
  colecoesIlustrativas?: HypeFindColecaoIlustrativa[];
  analise?: HypeFindAnalise;
  filtrosAplicaveis?: { categorias: string[]; cores: string[]; estilos: string[] };
  externo: HypeFindExterno;
  observacao: string;
}

export interface HypeFindHistorico {
  id: number;
  termo: string | null;
  cor: string | null;
  grupo: 'roupas' | 'tenis' | null;
  total: number;
  temFoto: boolean;
  createdAt: string;
}

export interface MeuCatalogoCatalog {
  id: number;
  name: string;
  color: string | null;
  isDefault: boolean;
  itemsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MeuCatalogoItem {
  id: number;
  catalogId: number;
  searchId: number | null;
  productId: number | null;
  itemType: 'produto_interno' | 'resultado_externo' | 'foto_pesquisa' | 'referencia_ilustrativa';
  title: string;
  imageUrl: string | null;
  price: number | null;
  currency: string;
  storeName: string | null;
  productUrl: string | null;
  availability: string | null;
  similarity: number | null;
  metadata: Record<string, unknown> | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  code: string;
  discountType?: 'percent' | 'fixed';
  percent: number;
  fixedValue?: number | null;
  minValue: number;
  maxDiscount: number | null;
  validFrom: string | null;
  validUntil: string | null;
  eligibleProducts: Array<{ id: number; name: string }> | null;
  eligibleCategories: string | null;
  usageLimit: number | null;
  usedCount: number;
  exclusiveCustomers: string | null;
  stackable: boolean;
  conditionsText: string | null;
}

type CouponRaw = {
  code: string;
  discount_type?: string;
  percent: number | string;
  fixed_value?: number | string | null;
  min_value?: number | string | null;
  max_discount?: number | string | null;
  valid_from?: string | null;
  valid_until?: string | null;
  eligible_products?: string | Array<{ id: number; name: string }> | null;
  eligible_categories?: string | null;
  usage_limit?: number | string | null;
  used_count?: number | string | null;
  exclusive_customers?: string | null;
  stackable?: number | boolean | null;
  conditions_text?: string | null;
};

/** Cupom como devolvido pelo CRUD administrativo (campos em snake_case). */
export interface AdminCoupon {
  code: string;
  discount_type?: string;
  percent: number | string;
  fixed_value?: number | string | null;
  active: number | boolean;
  min_value: number | string;
  max_discount: number | string | null;
  valid_from: string | null;
  valid_until: string | null;
  eligible_products: string | null;
  eligible_categories: string | null;
  usage_limit: number | string | null;
  used_count: number | string;
  exclusive_customers: string | null;
  stackable: number | boolean;
  conditions_text: string | null;
}

export interface AdminCouponInput {
  code: string;
  discountType: 'percent' | 'fixed';
  percent: number;
  fixedValue: number | null;
  active: boolean;
  minValue: number;
  maxDiscount: number | null;
  validFrom: string | null;
  validUntil: string | null;
  eligibleProducts: number[] | null;
  eligibleCategories: number[] | null;
  usageLimit: number | null;
  exclusiveCustomers: Array<number | string> | null;
  stackable: boolean;
  conditionsText: string | null;
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  name: string;
  slug: string;
  price: number;
  image_url: string;
  stock: number;
  subtotal: number;
  /** Preenchido apenas na compra direta (tamanho escolhido na página do produto). */
  size?: string | null;
}

export interface Cart {
  items: CartItem[];
  total: number;
  count: number;
}

export interface OrderSummary {
  id: number;
  total: number;
  subtotal?: number;
  discount?: number;
  coupon?: string | null;
  status: string;
  created_at: string;
  payment_method: string;
  item_types: number;
  items: number;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  unit_price: number;
  quantity: number;
  size?: string | null;
}

export interface OrderDetail {
  id: number;
  total: number;
  subtotal?: number;
  discount?: number;
  coupon?: string | null;
  status: string;
  created_at: string;
  payment_method: string;
  customer_name: string;
  customer_email: string;
  shipping_address: string;
  shipping_city: string;
  shipping_zip: string;
  updated_at: string;
  items: OrderItem[];
  item_types: number;
}

export interface AdminSummary {
  products: number;
  orders: number;
  revenue: number;
  users: number;
  lowStock: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  created_at: string;
  orders: number;
}

export interface AdminHypeFindSearch {
  id: number;
  userId: number;
  userName: string | null;
  userEmail: string | null;
  termo: string | null;
  cor: string | null;
  grupo: string | null;
  sourceType: string | null;
  externalStatus: string | null;
  externalErrorCode: string | null;
  total: number;
  durationMs: number | null;
  temFoto: boolean;
  createdAt: string;
}

export interface AdminHypeFindStats {
  searches: { total: number; users: number; withPhoto: number; externalErrors: number };
  catalogs: { total: number; users: number };
  savedItems: { total: number; favorites: number };
  images: { total: number; bytes: number };
  byDay: Array<{ day: string; total: number }>;
}

export interface AdminHypeFindSettings {
  settings: Record<string, unknown>;
  integrations: Array<{
    id: number;
    provider: string;
    enabled: boolean;
    mode: string | null;
    timeoutMs: number | null;
    updatedAt: string | null;
  }>;
}

export interface AdminMeuCatalogoStats {
  catalogs: { total: number; users: number };
  items: { total: number; favorites: number; internos: number; externos: number; fotos: number; ilustrativas?: number };
}

export interface ProductVariantInput {
  size: string;
  color: string;
  stock?: number | null;
}

export interface ProductInput {
  name: string;
  categoryId: number;
  description: string;
  price: number;
  promoPrice?: number | null;
  stock: number;
  imageUrl: string;
  badge?: string | null;
  featured: boolean;
  sortOrder?: number;
  active: boolean;
  brand?: string | null;
  sizes?: string | null;
  colors?: string | null;
  variants?: ProductVariantInput[];
  status?: 'draft' | 'published';
}

export interface ImportResult {
  batchId: number;
  created: number;
  warnings: string[];
  products: Product[];
}

export interface PublishResult {
  published: number;
  ids: number[];
  errors: Array<{ id: number; reason: string }>;
}

/** Quando presente, o pedido usa somente estes itens e não mexe no carrinho. */
export interface CheckoutItemInput {
  productId: number;
  quantity: number;
  size?: string;
}

export interface CheckoutInput {
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingZip: string;
  paymentMethod: 'pix' | 'credit_card' | 'debit_card';
  coupon?: string;
  useDonorDiscount?: boolean;
  donorCard?: string;
  /** Foto/PDF da carteirinha em data URL; obrigatório quando useDonorDiscount é true. */
  donorProof?: string;
  donorProofName?: string;
  items?: CheckoutItemInput[];
}

const TOKEN_KEY = 'hypestyle_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignora armazenamento indisponível */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignora armazenamento indisponível */
  }
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  // Com FormData o navegador precisa definir o boundary do multipart.
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const headers: Record<string, string> = isForm ? {} : { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique se o backend está rodando.');
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((body as { error?: string }).error ?? 'Não foi possível concluir a operação.');
  }
  return body as T;
}

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  health: () => request<{ ok: boolean }>('/health'),
  categories: () => request<Category[]>('/categories'),
  brands: () => request<Brand[]>('/brands'),
  products: (params: { category?: string; q?: string; sort?: string; featured?: boolean; size?: string; color?: string; group?: string; brand?: string } = {}) =>
    request<Product[]>(`/products${qs({ category: params.category, q: params.q, sort: params.sort, featured: params.featured ? 1 : undefined, size: params.size, color: params.color, group: params.group, brand: params.brand })}`),
  product: (slug: string) => request<Product>(`/products/${encodeURIComponent(slug)}`),
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  adminLogin: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/admin-login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string, flags?: RegisterFlags) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, ...(flags ?? {}) }),
    }),
  // Troca a sessao do Render por um token local, liberando carrinho e checkout.
  loginComRender: (nome: string, email: string) =>
    request<{ token: string; user: User }>('/auth/render', {
      method: 'POST',
      body: JSON.stringify({ token: getRenderToken(), nome, email }),
    }),
  me: () => request<User>('/auth/me'),
  // Autorização do responsável: código local de uso único, envio simulado na demo.
  createGuardianAuthorization: (data: { guardianName: string; guardianEmail: string; guardianCpf?: string }) =>
    request<GuardianAuthorization & { code: string; emailSimulado?: string }>('/guardian-authorizations', {
      method: 'POST', body: JSON.stringify(data),
    }),
  guardianAuthorizationStatus: () => request<GuardianStatusResponse>('/guardian-authorizations/me'),
  confirmGuardianAuthorization: (id: number, code: string) =>
    request<GuardianAuthorization>(`/guardian-authorizations/${id}/confirm`, {
      method: 'POST', body: JSON.stringify({ code }),
    }),
  // HYPE FIND: status honesto das fontes, busca real no catálogo e histórico.
  hypeFindStatus: () => request<HypeFindStatus>('/hype-find/status'),
  hypeFindBuscar: (dados: { termo?: string; cor?: string; grupo?: string; foto?: string }) =>
    request<HypeFindBusca>('/hype-find', { method: 'POST', body: JSON.stringify(dados) }),
  hypeFindHistorico: () => request<HypeFindHistorico[]>('/hype-find/me'),
  meuCatalogoCatalogs: () => request<MeuCatalogoCatalog[]>('/meu-catalogo/catalogs'),
  meuCatalogoCriarCatalogo: (data: { name: string; color?: string | null }) => request<MeuCatalogoCatalog>('/meu-catalogo/catalogs', { method: 'POST', body: JSON.stringify(data) }),
  meuCatalogoAtualizarCatalogo: (id: number, data: { name?: string; color?: string | null }) => request<{ ok: boolean }>(`/meu-catalogo/catalogs/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  meuCatalogoExcluirCatalogo: (id: number) => request<{ ok: boolean }>(`/meu-catalogo/catalogs/${id}`, { method: 'DELETE' }),
  meuCatalogoItems: (params?: { catalogId?: number; favorite?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.catalogId) q.set('catalogId', String(params.catalogId));
    if (params?.favorite) q.set('favorite', '1');
    const qs = q.toString();
    return request<MeuCatalogoItem[]>(`/meu-catalogo/items${qs ? `?${qs}` : ''}`);
  },
  meuCatalogoSalvarItem: (data: {
    catalogId?: number; searchId?: number | null; productId?: number | null;
    itemType?: 'produto_interno' | 'resultado_externo' | 'foto_pesquisa' | 'referencia_ilustrativa';
    title: string; imageUrl?: string | null; price?: number | null; currency?: string;
    storeName?: string | null; productUrl?: string | null; availability?: string | null;
    similarity?: number | null; metadata?: Record<string, unknown> | null; isFavorite?: boolean;
  }) => request<{ id: number; ok: boolean }>('/meu-catalogo/items', { method: 'POST', body: JSON.stringify(data) }),
  meuCatalogoAtualizarItem: (id: number, data: { isFavorite?: boolean; catalogId?: number }) => request<{ ok: boolean }>(`/meu-catalogo/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  meuCatalogoExcluirItem: (id: number) => request<{ ok: boolean }>(`/meu-catalogo/items/${id}`, { method: 'DELETE' }),
  // TCC: perfil, favoritos, cupons e recuperacao de senha.
  profile: () => request<Profile>('/profile'),
  saveProfile: (data: Partial<Profile>) => request<Profile>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
  wishlist: () => request<WishlistItem[]>('/wishlist'),
  addFavorite: (productId: number) => request<{ ok: boolean }>(`/wishlist/${productId}`, { method: 'POST' }),
  removeFavorite: (productId: number) => request<{ ok: boolean }>(`/wishlist/${productId}`, { method: 'DELETE' }),
  content: () => request<SiteContent>('/content'),
  saveContent: (texts: Record<string, string>) =>
    request<{ ok: boolean; total: number }>('/admin/content', { method: 'PUT', body: JSON.stringify({ texts }) }),
  deleteContentText: (key: string) =>
    request<{ ok: boolean }>(`/admin/content/texts/${encodeURIComponent(key)}`, { method: 'DELETE' }),
  saveAssetPositions: (assets: SiteAsset[]) =>
    request<{ assets: SiteAsset[] }>('/admin/content/assets/positions', {
      method: 'PUT', body: JSON.stringify({ assets }),
    }),
  uploadAsset: (slot: string, file: File, posX: number, posY: number, widthPct: number) => {
    const body = new FormData();
    body.append('file', file);
    body.append('slot', slot);
    body.append('posX', String(posX));
    body.append('posY', String(posY));
    body.append('widthPct', String(widthPct));
    return request<{ asset: SiteAsset }>('/admin/content/assets', { method: 'POST', body });
  },
  resetAsset: (slot: string) =>
    request<{ ok: boolean }>(`/admin/content/assets/${encodeURIComponent(slot)}`, { method: 'DELETE' }),
  siteConfig: () => request<SiteConfigResponse>('/site-config'),
  adminSiteConfig: () => request<AdminSiteConfigResponse>('/admin/site-config'),
  saveSiteConfig: (config: SiteConfigData) => request<{ ok: boolean; draft: SiteConfigData }>('/admin/site-config', { method: 'PUT', body: JSON.stringify({ config }) }),
  publishSiteConfig: () => request<{ ok: boolean; published: SiteConfigData }>('/admin/site-config/publish', { method: 'POST' }),
  siteConfigHistory: () => request<{ history: Array<{ id: number; action: string; createdAt: string; config: SiteConfigData }> }>('/admin/site-config/history'),
  restoreSiteConfig: (id: number) => request<{ ok: boolean; draft: SiteConfigData }>(`/admin/site-config/restore/${id}`, { method: 'POST' }),
  uploadSiteConfigImage: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<{ ok: boolean; url: string }>('/admin/site-config/upload', { method: 'POST', body });
  },
  siteConfigDbStatus: () => request<SiteConfigDbStatus>('/admin/site-config/db-status'),
  banners: (slot = 'home') => request<Banner[]>(`/banners?slot=${encodeURIComponent(slot)}`),
  adminCategories: () => request<AdminCategory[]>('/admin/categories'),
  adminCreateCategory: (name: string, slug?: string, opcoes?: { active?: boolean; sortOrder?: number }) =>
    request<{ id: number; slug: string }>('/admin/categories', { method: 'POST', body: JSON.stringify({ name, slug, ...opcoes }) }),
  adminUpdateCategory: (id: number, dados: { name?: string; slug?: string; active?: boolean; sortOrder?: number }) =>
    request<{ ok: boolean }>(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),
  adminDeleteCategory: (id: number, targetCategoryId?: number) =>
    request<{ ok: boolean }>(`/admin/categories/${id}`, {
      method: 'DELETE', body: JSON.stringify({ targetCategoryId }),
    }),
  adminBanners: () => request<Banner[]>('/admin/banners'),
  adminCreateBanner: (dados: BannerInput) =>
    request<{ id: number }>('/admin/banners', { method: 'POST', body: JSON.stringify(dados) }),
  adminUpdateBanner: (id: number, dados: BannerInput) =>
    request<{ ok: boolean }>(`/admin/banners/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),
  adminBannerStatus: (id: number, active: boolean) =>
    request<{ ok: boolean }>(`/admin/banners/${id}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  adminDeleteBanner: (id: number) => request<{ ok: boolean }>(`/admin/banners/${id}`, { method: 'DELETE' }),
  adminUploadBanner: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<{ imageUrl: string }>('/admin/banners/upload', { method: 'POST', body });
  },
  coupons: async () => {
    const lista = await request<CouponRaw[]>('/coupons');
    return lista.map((item): Coupon => {
      let produtos: Array<{ id: number; name: string }> | null = null;
      if (typeof item.eligible_products === 'string') {
        try { produtos = JSON.parse(item.eligible_products) as Array<{ id: number; name: string }>; }
        catch { produtos = null; }
      } else if (Array.isArray(item.eligible_products)) {
        produtos = item.eligible_products;
      }
      return {
        code: String(item.code),
        discountType: item.discount_type === 'fixed' ? 'fixed' : 'percent',
        percent: Number(item.percent),
        fixedValue: item.fixed_value === null || item.fixed_value === undefined ? null : Number(item.fixed_value),
        minValue: Number(item.min_value ?? 0),
        maxDiscount: item.max_discount === null || item.max_discount === undefined ? null : Number(item.max_discount),
        validFrom: item.valid_from ?? null,
        validUntil: item.valid_until ?? null,
        eligibleProducts: produtos,
        eligibleCategories: item.eligible_categories ?? null,
        usageLimit: item.usage_limit === null || item.usage_limit === undefined ? null : Number(item.usage_limit),
        usedCount: Number(item.used_count ?? 0),
        exclusiveCustomers: item.exclusive_customers ?? null,
        stackable: Boolean(item.stackable),
        conditionsText: item.conditions_text ?? null,
      };
    });
  },
  forgotPassword: (email: string) => request<{ token?: string; message: string; simulacaoEmail?: string }>('/auth/forgot', {
    method: 'POST', body: JSON.stringify({ email }),
  }),
  resetPassword: (token: string, password: string, confirmPassword: string) => request<{ ok: boolean }>('/auth/reset', {
    method: 'POST', body: JSON.stringify({ token, password, confirmPassword }),
  }),
  cart: () => request<Cart>('/cart'),
  addToCart: (productId: number, quantity: number) =>
    request<Cart>('/cart', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  updateCart: (productId: number, quantity: number) =>
    request<Cart>(`/cart/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  removeFromCart: (productId: number) => request<Cart>(`/cart/${productId}`, { method: 'DELETE' }),
  clearCart: () => request<Cart>('/cart', { method: 'DELETE' }),
  checkout: (data: CheckoutInput, idempotencyKey?: string) => request<{ id: number; subtotal: number; discount: number; coupon: string | null; total: number; status: string }>('/orders', {
    method: 'POST',
    body: JSON.stringify(data),
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  }),
  myOrders: () => request<OrderSummary[]>('/orders/my'),
  order: (id: number) => request<OrderDetail>(`/orders/${id}`),
  cancelOrder: (id: number) => request<{ ok: boolean; status: string }>(`/orders/${id}/cancel`, { method: 'PATCH' }),
  adminSummary: () => request<AdminSummary>('/admin/summary'),
  adminProducts: (status?: 'draft' | 'published') => request<Product[]>(`/admin/products${status ? `?status=${status}` : ''}`),
  adminImport: (files: File[]) => {
    const body = new FormData();
    files.forEach((file) => body.append('files', file));
    return request<ImportResult>('/admin/import', { method: 'POST', body });
  },
  adminPublish: (ids: number[]) =>
    request<PublishResult>('/admin/products/publish', { method: 'POST', body: JSON.stringify({ ids }) }),
  adminAddImages: (id: number, files: File[]) => {
    const body = new FormData();
    files.forEach((file) => body.append('files', file));
    return request<{ images: ProductImage[] }>(`/admin/products/${id}/images`, { method: 'POST', body });
  },
  adminDeleteImage: (productId: number, imageId: number) =>
    request<{ ok: boolean }>(`/admin/products/${productId}/images/${imageId}`, { method: 'DELETE' }),
  adminCreateProduct: (data: ProductInput) => request<{ id: number; slug: string }>('/admin/products', { method: 'POST', body: JSON.stringify(data) }),
  adminUpdateProduct: (id: number, data: ProductInput) => request<{ ok: boolean }>(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  adminDeleteProduct: (id: number) => request<{ ok: boolean }>(`/admin/products/${id}`, { method: 'DELETE' }),
  adminOrders: () => request<Array<OrderSummary & { customer: string; item_types: number }>>('/admin/orders'),
  adminOrder: (id: number) => request<OrderDetail & { customer: string; account_name?: string; account_email?: string; item_types?: number }>('/admin/orders/' + id),
  adminOrderStatus: (id: number, status: string) => request<{ ok: boolean }>(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  adminUsers: () => request<AdminUser[]>('/admin/users'),
  adminUserRole: (id: number, role: 'customer' | 'admin') => request<{ ok: boolean }>(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  adminDeleteUser: (id: number) => request<{ ok: boolean }>(`/admin/users/${id}`, { method: 'DELETE' }),
  adminCoupons: () => request<{ coupons: AdminCoupon[] }>('/admin/coupons').then((data) => data.coupons),
  adminCreateCoupon: (data: AdminCouponInput) =>
    request<{ ok: boolean; code: string }>('/admin/coupons', { method: 'POST', body: JSON.stringify(data) }),
  adminUpdateCoupon: (code: string, data: AdminCouponInput) =>
    request<{ ok: boolean; code: string }>(`/admin/coupons/${encodeURIComponent(code)}`, { method: 'PUT', body: JSON.stringify(data) }),
  adminCouponStatus: (code: string, active: boolean) =>
    request<{ ok: boolean }>(`/admin/coupons/${encodeURIComponent(code)}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  adminDeleteCoupon: (code: string) =>
    request<{ ok: boolean }>(`/admin/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' }),
  adminHypeFindSearches: () => request<AdminHypeFindSearch[]>('/admin/hype-find/searches'),
  adminHypeFindStats: () => request<AdminHypeFindStats>('/admin/hype-find/stats'),
  adminHypeFindSettings: () => request<AdminHypeFindSettings>('/admin/hype-find/settings'),
  adminMeuCatalogoStats: () => request<AdminMeuCatalogoStats>('/admin/meu-catalogo/stats'),
};

export function money(value: number): string {
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Produtos importados podem não ter preço ainda. */
export function priceLabel(value: number): string {
  return Number(value) > 0 ? money(value) : 'Preço a definir';
}

export function imageUrl(url: string): string {
  if (!url) return '/produtos/placeholder.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) return url;
  return `/${url.replace(/^\.?\//, '')}`;
}

// ============================================================
// API do Render (banco remoto) — login, criar conta, pedidos
// Mantém o backend local da HYPE intacto; este cliente é extra.
// ============================================================
// Origem da ponte Render. Vazia = mesma origem (produção no Render).
// Pode ser sobrescrita com VITE_RENDER_API_URL em build de desenvolvimento.
export const RENDER_BASE_URL = String(import.meta.env.VITE_RENDER_API_URL || '').replace(/\/+$/, '');
const RENDER_TOKEN_KEY = 'hypestyle_render_token';
const RENDER_USER_KEY = 'hypestyle_render_user';

export interface RenderUsuario {
  nome: string;
  email: string;
  cpf?: string | null;
  telefone?: string | null;
  tipo?: string;
}

export interface RenderLoginResponse {
  mensagem: string;
  token: string;
  usuario: RenderUsuario;
}

export interface RenderProduto {
  id: number;
  nome: string;
  modelo: string | null;
  marca: string | null;
  local: string | null;
  estoque: string | null;
  promocao: string | null;
  desconto: string | null;
  preco: number;
  imagem: string;
  categoria: string;
  ativo: number;
}

export interface RenderItemPedido {
  id?: number | null;
  nome?: string;
  preco?: number;
  quantidade?: number;
}

export interface RenderPedidoInput {
  itens: RenderItemPedido[];
  email?: string;
  cpf?: string;
  nome?: string;
  entrega?: string;
  retirada?: string;
  correios?: string;
  local_entrada?: string;
  local_saida?: string;
  observacao?: string;
  total?: number;
}

export interface RenderPedido {
  [key: string]: unknown;
  itens?: unknown[];
}

export function getRenderToken(): string | null {
  try {
    return localStorage.getItem(RENDER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setRenderToken(token: string): void {
  try {
    localStorage.setItem(RENDER_TOKEN_KEY, token);
  } catch {
    /* armazenamento indisponível */
  }
}

export function clearRenderToken(): void {
  try {
    localStorage.removeItem(RENDER_TOKEN_KEY);
    localStorage.removeItem(RENDER_USER_KEY);
  } catch {
    /* armazenamento indisponível */
  }
}

export function getRenderUser(): RenderUsuario | null {
  try {
    const raw = localStorage.getItem(RENDER_USER_KEY);
    return raw ? (JSON.parse(raw) as RenderUsuario) : null;
  } catch {
    return null;
  }
}

export function setRenderUser(usuario: RenderUsuario): void {
  try {
    localStorage.setItem(RENDER_USER_KEY, JSON.stringify(usuario));
  } catch {
    /* armazenamento indisponível */
  }
}

async function renderRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getRenderToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const response = await fetch(`${RENDER_BASE_URL}${path}`, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = body as { error?: string; mensagem?: string };
      throw new ApiError(err.error ?? err.mensagem ?? 'Erro ao comunicar com o Render.');
    }
    return body as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Render indisponível. Tente novamente em instantes.');
  } finally {
    clearTimeout(timeout);
  }
}

export const renderApi = {
  health: () => renderRequest<{ ok: boolean; servico: string; hora: string }>('/api/health'),

  login: async (email: string, senha: string): Promise<RenderLoginResponse> => {
    const data = await renderRequest<RenderLoginResponse>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    });
    if (data?.token) setRenderToken(data.token);
    if (data?.usuario) setRenderUser(data.usuario);
    return data;
  },

  cadastrar: async (dados: {
    nome: string;
    email: string;
    senha: string;
    telefone?: string;
    cpf?: string;
    tipo?: 'cliente' | 'funcionario' | 'admin';
    recuperacao?: string;
  }): Promise<RenderLoginResponse> => {
    const data = await renderRequest<RenderLoginResponse>('/api/cadastro', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
    if (data?.token) setRenderToken(data.token);
    if (data?.usuario) setRenderUser(data.usuario);
    return data;
  },

  produtos: () => renderRequest<RenderProduto[]>('/api/produtos'),
  produto: (id: number | string) => renderRequest<RenderProduto>(`/api/produtos/${encodeURIComponent(String(id))}`),

  criarPedido: (pedido: RenderPedidoInput) =>
    renderRequest<{ mensagem: string; pedido: RenderPedido }>('/api/pedidos', {
      method: 'POST',
      body: JSON.stringify(pedido),
    }),
  pedidos: () => renderRequest<RenderPedido[]>('/api/pedidos'),
  pedido: (id: number | string) => renderRequest<RenderPedido>(`/api/pedidos/${encodeURIComponent(String(id))}`),
};
