import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type SiteConfigData } from './api';

export const DEFAULT_CONFIG: SiteConfigData = {
  store: { name: 'HYPE STYLE', slogan: 'Streetwear com atitude. Feito para quem não segue a multidão.', email: '', phone: '', whatsapp: '', address: '', city: '', cnpj: '' },
  appearance: { accent: '#2563EB', accentLight: '#3B82F6', bg: '#000000', surface: '#151A24', surface2: '#1B2230', line: '#263044', fontBody: '', fontHeading: '', radius: 14, buttonRadius: 12, cardRadius: 14, shadow: '0 8px 24px rgba(0,0,0,0.18)', gradientFrom: '#2563EB', gradientTo: '#3B82F6', headerLogoHeight: 46, footerLogoHeight: 54 },
  social: { instagram: '/redes/instagram', whatsapp: '/redes/whatsapp', tiktok: '/redes/tiktok' },
  seo: { title: 'HYPE STYLE | Streetwear com atitude', description: 'Streetwear com atitude. Feito para quem não segue a multidão.', keywords: 'streetwear, moda urbana, hype style' },
  features: { hypeFind: true, wishlist: true, cart: true, login: true, orders: true, tracking: true, coupons: true, promotions: true },
  homeSections: [
    { id: 'hero', label: 'Hero', enabled: true, content: { eyebrow: 'STREETWEAR · COLEÇÃO ATUAL', title: 'VISTA A SUA', highlight: 'ATITUDE.', text: 'Peças urbanas, conforto premium e personalidade para quem não segue tendência — cria.', ctaLabel: 'Ver coleção', ctaTo: '/catalogo', cta2Label: 'Nossas categorias', cta2To: '/catalogo', bgImage: '/logos/hype-wolf-fundo.png' } },
    { id: 'banner', label: 'Banner lançamento', enabled: true, content: { eyebrow: 'LANÇAMENTO', title: 'DROP', highlight: 'EXCLUSIVO', text: 'Novas peças com a atitude HYPE STYLE.', ctaLabel: 'CONFERIR AGORA', ctaTo: '/novidades', image: '', bgImage: '', signature: 'HYPE STYLE', accentColor: '#0066FF', neonColor: '#00BFFF', bgColor: '#030712', glow: true, glowIntensity: 60, height: 420, imageWidth: 420, imagePosition: 'right', textAlign: 'left', animations: true, showSignature: true } },
    { id: 'categorias', label: 'Categorias', enabled: true, content: { title: 'CATEGORIAS', bgImage: '/images/categorias-bg.png', overlay: 0, showWolf: false, items: [
      { nome: 'Acessórios', slug: 'acessorios', icone: '/icons/acessorios.svg', visible: true },
      { nome: 'Bermudas', slug: 'bermudas', icone: '/icons/bermudas.svg', visible: true },
      { nome: 'Calças', slug: 'calcas', icone: '/icons/calcas.svg', visible: true },
      { nome: 'Camisetas', slug: 'camisetas', icone: '/icons/camisetas.svg', visible: true },
      { nome: 'Conjuntos', slug: 'conjuntos', icone: '/icons/conjuntos.svg', visible: true },
      { nome: 'Moletons', slug: 'moletons', icone: '/icons/moletons.svg', visible: true },
      { nome: 'Jaquetas', slug: 'jaquetas', icone: '/icons/jaquetas.svg', visible: true },
      { nome: 'Tênis', slug: 'tenis', icone: '/icons/tenis.svg', visible: true },
      { nome: 'Importados', slug: 'importados', icone: '/icons/importados.svg', visible: true },
    ] } },
    { id: 'marcas', label: 'Marcas', enabled: true, content: {} },
    { id: 'original', label: 'Bloco original', enabled: true, content: { eyebrow: 'ORIGINAL HYPE — STREETWEAR', title: 'NÃO SIGA TENDÊNCIAS.', highlight: 'CRIE SUA IDENTIDADE.', text: 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.', ctaLabel: 'CONHEÇA A COLEÇÃO', ctaTo: '/catalogo', image: '', bgImage: '', signature: 'ORIGINAL HYPE — SEJA ORIGINAL.', accentColor: '#0066FF', neonColor: '#00D4FF', bgColor: '#050A14', glow: true, glowIntensity: 70, height: 560, imageWidth: 760, imagePosition: 'right', textAlign: 'left', animations: true, showSignature: true } },
    { id: 'hypefind', label: 'HYPE FIND', enabled: true, content: { eyebrow: 'HYPE FIND', title: 'ENCONTRE SEU ESTILO', text: 'Busque por termo, cor ou referência visual. Resultados do catálogo HYPE STYLE.', ctaLabel: 'Abrir HYPE FIND', ctaTo: '/hype-find' } },
    { id: 'destaques', label: 'Destaques', enabled: true, content: { eyebrow: 'DESTAQUES', title: 'MAIS PROCURADOS', text: 'Peças selecionadas com a identidade HYPE STYLE.' } },
  ],
  customPages: [],
  announcementBar: { enabled: false, text: '', link: '', bg: '#2563EB', color: '#FFFFFF' },
  header: { showSearch: true, showThemeSwitcher: true, showAccessibility: true },
  footer: { showSocial: true, bottomText: '' },
  navigation: {
    header: [
      { id: 'home', label: 'Início', to: '/', visible: true },
      { id: 'novidades', label: 'Novidades', to: '/novidades', visible: true },
      { id: 'vestuario', label: 'Vestuário', to: '/vestuario', visible: true },
      { id: 'acessorios', label: 'Acessórios', to: '/acessorios', visible: true },
      { id: 'hypefind', label: 'HYPE FIND', to: '/hype-find', visible: true },
      { id: 'catalogo', label: 'Catálogo', to: '/catalogo', visible: true },
      { id: 'pedidos', label: 'Pedidos', to: '/pedidos', visible: true },
    ],
    footerNav: [
      { id: 'inicio', label: 'Início', to: '/', visible: true },
      { id: 'catalogo', label: 'Catálogo', to: '/catalogo', visible: true },
      { id: 'novidades', label: 'Novidades', to: '/novidades', visible: true },
      { id: 'carrinho', label: 'Carrinho', to: '/carrinho', visible: true },
    ],
    footerAccount: [
      { id: 'entrar', label: 'Entrar', to: '/login', visible: true },
      { id: 'cadastrar', label: 'Cadastrar', to: '/cadastro', visible: true },
      { id: 'perfil', label: 'Meu perfil', to: '/perfil', visible: true },
      { id: 'favoritos', label: 'Favoritos', to: '/favoritos', visible: true },
      { id: 'pedidos', label: 'Meus pedidos', to: '/pedidos', visible: true },
    ],
  },
};

function isObj(v: unknown): v is Record<string, unknown> { return !!v && typeof v === 'object' && !Array.isArray(v); }
function deepMerge(base: any, override: any): any {
  if (Array.isArray(base)) return Array.isArray(override) ? override : base;
  if (isObj(base)) {
    const out: Record<string, unknown> = { ...base };
    if (isObj(override)) for (const [k, v] of Object.entries(override)) out[k] = deepMerge((base as any)[k], v);
    return out;
  }
  return override === undefined ? base : override;
}

function normalizeBannerContent(content: any) {
  const c = isObj(content) ? { ...content } : {};
  const title = String(c.title ?? '');
  if (c.highlight === undefined && /drops*exclusivo/i.test(title)) { c.title = 'DROP'; c.highlight = 'EXCLUSIVO'; }
  if (c.highlight === undefined && /exclusivo/i.test(title) && !/drop/i.test(title)) { c.highlight = 'EXCLUSIVO'; }
  if (!c.ctaLabel || c.ctaLabel === 'Comprar agora') c.ctaLabel = 'CONFERIR AGORA';
  if (c.signature === undefined) c.signature = 'HYPE STYLE';
  if (c.accentColor === undefined) c.accentColor = '#0066FF';
  if (c.neonColor === undefined) c.neonColor = '#00BFFF';
  if (c.bgColor === undefined) c.bgColor = '#030712';
  if (c.glow === undefined) c.glow = true;
  if (c.glowIntensity === undefined) c.glowIntensity = 60;
  if (c.height === undefined) c.height = 420;
  if (c.imageWidth === undefined) c.imageWidth = 420;
  if (c.imagePosition === undefined) c.imagePosition = 'right';
  if (c.textAlign === undefined) c.textAlign = 'left';
  if (c.animations === undefined) c.animations = true;
  if (c.showSignature === undefined) c.showSignature = true;
  if (c.bgImage === undefined) c.bgImage = '';
  return c;
}

export function mergeConfig(cfg: SiteConfigData | null | undefined): SiteConfigData {
  const merged = deepMerge(DEFAULT_CONFIG, cfg ?? {}) as SiteConfigData;
  const normalizeOriginalContent = (content: any) => {
    const c = isObj(content) ? { ...content } : {};
    const title = String(c.title ?? '');
    const highlight = String(c.highlight ?? '');
    const eyebrow = String(c.eyebrow ?? '');
    const text = String(c.text ?? '');
    const sig = String(c.signature ?? '');
    const oldDefault = (eyebrow === 'ORIGINAL HYPE' || !eyebrow) && (title === 'IDENTIDADE' || /identidade\s*pr[oó]pria/i.test(title)) && (highlight === 'PRÓPRIA' || !c.highlight) && (!text || text === 'Cada peça carrega atitude e autenticidade.');
    if (oldDefault) {
      c.eyebrow = 'ORIGINAL HYPE — STREETWEAR';
      c.title = 'NÃO SIGA TENDÊNCIAS.';
      c.highlight = 'CRIE SUA IDENTIDADE.';
      c.text = 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.';
      if (!c.ctaLabel || c.ctaLabel === 'Conhecer a coleção' || c.ctaLabel === 'CONHEÇA A COLEÇÃO') c.ctaLabel = 'CONHEÇA A COLEÇÃO';
      if (!sig || sig === 'HYPE STYLE') c.signature = 'ORIGINAL HYPE — SEJA ORIGINAL.';
      if (c.neonColor === undefined || c.neonColor === '#00BFFF') c.neonColor = '#00D4FF';
      if (c.bgColor === undefined || c.bgColor === '#030712') c.bgColor = '#050A14';
      if (c.glowIntensity === undefined || Number(c.glowIntensity) === 65) c.glowIntensity = 70;
      if (c.height === undefined || Number(c.height) === 460) c.height = 560;
      if (c.imageWidth === undefined || Number(c.imageWidth) === 520) c.imageWidth = 760;
    }
    if (!c.ctaLabel || c.ctaLabel === 'Conhecer a coleção') c.ctaLabel = 'CONHEÇA A COLEÇÃO';
    if (c.eyebrow === undefined) c.eyebrow = 'ORIGINAL HYPE — STREETWEAR';
    if (c.title === undefined) c.title = 'NÃO SIGA TENDÊNCIAS.';
    if (c.highlight === undefined) c.highlight = 'CRIE SUA IDENTIDADE.';
    if (c.text === undefined) c.text = 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.';
    if (c.signature === undefined) c.signature = 'ORIGINAL HYPE — SEJA ORIGINAL.';
    if (c.accentColor === undefined) c.accentColor = '#0066FF';
    if (c.neonColor === undefined) c.neonColor = '#00D4FF';
    if (c.bgColor === undefined) c.bgColor = '#050A14';
    if (c.glow === undefined) c.glow = true;
    if (c.glowIntensity === undefined) c.glowIntensity = 70;
    if (c.height === undefined) c.height = 560;
    if (c.imageWidth === undefined) c.imageWidth = 760;
    if (c.imagePosition === undefined) c.imagePosition = 'right';
    if (c.textAlign === undefined) c.textAlign = 'left';
    if (c.animations === undefined) c.animations = true;
    if (c.showSignature === undefined) c.showSignature = true;
    if (c.bgImage === undefined) c.bgImage = '';
    return c;
  };
  if (Array.isArray(merged.homeSections)) {
    merged.homeSections = merged.homeSections.map((sec: any) => {
      if (sec?.id === 'banner') return { ...sec, content: normalizeBannerContent(sec.content) };
      if (sec?.id === 'original') return { ...sec, content: normalizeOriginalContent(sec.content) };
      return sec;
    });
  }
  return merged;
}

export function applyAppearance(cfg: SiteConfigData) {
  const a: any = cfg.appearance ?? {};
  const root = document.documentElement;
  const set = (k: string, v: any) => { if (typeof v === 'string' && v) root.style.setProperty(k, v); };
  set('--hs-accent', a.accent);
  set('--hs-accent-light', a.accentLight);
  set('--hs-bg', a.bg);
  set('--hs-surface', a.surface);
  set('--hs-surface2', a.surface2);
  set('--hs-line', a.line);
  if (typeof a.radius === 'number') root.style.setProperty('--hs-radius', `${a.radius}px`);
  if (typeof a.buttonRadius === 'number') root.style.setProperty('--hs-btn-radius', `${a.buttonRadius}px`);
  if (typeof a.cardRadius === 'number') root.style.setProperty('--hs-card-radius', `${a.cardRadius}px`);
  if (typeof a.shadow === 'string' && a.shadow) root.style.setProperty('--hs-shadow', a.shadow);
  if (typeof a.gradientFrom === 'string' && a.gradientFrom) root.style.setProperty('--hs-gradient-from', a.gradientFrom);
  if (typeof a.gradientTo === 'string' && a.gradientTo) root.style.setProperty('--hs-gradient-to', a.gradientTo);
  if (a.fontBody) root.style.setProperty('--hs-font-body', a.fontBody);
  if (a.fontHeading) root.style.setProperty('--hs-font-heading', a.fontHeading);
  if (typeof a.fontBody === 'string') document.body.style.fontFamily = a.fontBody.trim() || '';
  if (typeof a.fontHeading === 'string' && a.fontHeading.trim()) {
    let style = document.getElementById('hs-font-heading-style');
    if (!style) { style = document.createElement('style'); style.id = 'hs-font-heading-style'; document.head.appendChild(style); }
    style.textContent = `h1,h2,h3,h4,.hs-heading{font-family:${a.fontHeading.trim()} !important;}`;
  }
}

function upsertMeta(name: string, content: string) {
  if (!content) return;
  let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) { el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

export function applySeo(cfg: SiteConfigData) {
  const seo: any = cfg.seo ?? {};
  if (typeof seo.title === 'string' && seo.title.trim()) document.title = seo.title.trim();
  if (typeof seo.description === 'string') upsertMeta('description', seo.description.trim());
  if (typeof seo.keywords === 'string') upsertMeta('keywords', seo.keywords.trim());
}

interface SiteConfigContextValue {
  config: SiteConfigData;
  reload: () => Promise<void>;
  preview: boolean;
}

const SiteConfigContext = createContext<SiteConfigContextValue | null>(null);
const EVENT = 'hs-site-config-updated';
export function notifySiteConfigUpdated() { window.dispatchEvent(new Event(EVENT)); try { localStorage.setItem('hs-site-config-ts', String(Date.now())); } catch {} }

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfigData>(DEFAULT_CONFIG);
  const [preview, setPreview] = useState(false);
  const reload = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const wantPreview = params.get('preview') === 'draft';
    try {
      if (wantPreview) {
        const res = await api.adminSiteConfig();
        const merged = mergeConfig(res.draft ?? res.config);
        setConfig(merged);
        applyAppearance(merged);
        applySeo(merged);
        setPreview(true);
        return;
      }
    } catch {
      // sem permissão/admin: cai para publicado
    }
    try {
      const res = await api.siteConfig();
      const merged = mergeConfig(res.config);
      setConfig(merged);
      applyAppearance(merged);
      applySeo(merged);
      setPreview(false);
    } catch {
      // mantém defaults
    }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === 'hs-site-config-ts') void reload(); };
    const onEvent = () => { void reload(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener(EVENT, onEvent);
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener(EVENT, onEvent); };
  }, [reload]);
  const value = useMemo(() => ({ config, reload, preview }), [config, reload, preview]);
  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be used within SiteConfigProvider');
  return ctx;
}
