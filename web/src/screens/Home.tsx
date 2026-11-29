import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { api, type Banner, type Category, type Product } from '../api';
import { AppLink, Button, EmptyView, LoadingView, ProductCard, SectionHead } from '../components';
import { useAuth } from '../auth';
import { useCart } from '../cart';
import { useContent } from '../content';
import { destinoValido, mesclarConteudoEditado } from '../content-defaults';
import { useSiteConfig } from '../site-config';
import { useToast } from '../toast';
import { CategoriasSection } from '../categorias';
import { MarcasSection } from '../marcas';
import { ThemedWolf } from '../seasonal';
import { C, s } from '../theme';

const NEON = '#00B4FF';

const DROP_BANNER_STYLE_ID = 'hs-drop-banner-style';
function ensureDropBannerStyles() {
  if (typeof document === 'undefined' || document.getElementById(DROP_BANNER_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = DROP_BANNER_STYLE_ID;
  style.textContent = `
    @keyframes hsDropIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes hsDropGlow { 0%,100% { box-shadow: 0 0 0 rgba(0,191,255,0); } 50% { box-shadow: 0 0 28px rgba(0,191,255,var(--hs-drop-glow,.18)); } }
    @keyframes hsWolfPulse { 0%,100% { filter: drop-shadow(0 0 12px rgba(0,191,255,.25)); transform: translateY(0); } 50% { filter: drop-shadow(0 0 28px rgba(0,191,255,.45)); transform: translateY(-2px); } }
    .hs-drop-banner { animation: hsDropIn .55s ease-out both; }
    .hs-drop-banner.hs-drop-glow { animation: hsDropIn .55s ease-out both, hsDropGlow 3.2s ease-in-out .6s infinite; }
    .hs-drop-btn { transition: transform .18s ease, box-shadow .18s ease, filter .18s ease; }
    .hs-drop-btn:hover { transform: translateY(-1px); filter: brightness(1.06); box-shadow: 0 10px 30px rgba(0,102,255,.35); }
    .hs-drop-btn:active { transform: translateY(0); }
    .hs-drop-wolf { animation: hsWolfPulse 4s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .hs-drop-banner, .hs-drop-banner.hs-drop-glow, .hs-drop-wolf { animation: none !important; transition: none !important; }
      .hs-drop-btn { transition: none !important; }
    }
  `;
  document.head.appendChild(style);
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => {
      const attr = typeof document !== 'undefined' ? (document.documentElement.getAttribute('data-acessibilidade') || '') : '';
      setReduced(!!mq.matches || attr.includes('sem-animacao'));
    };
    read();
    mq.addEventListener?.('change', read);
    const obs = typeof MutationObserver !== 'undefined' ? new MutationObserver(read) : null;
    if (obs && typeof document !== 'undefined') obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-acessibilidade'] });
    return () => { mq.removeEventListener?.('change', read); obs?.disconnect(); };
  }, []);
  return reduced;
}

function DropExclusivoBanner({ cfg, navigate, sc }: { cfg: any; navigate: (to: string) => void; sc: (sec: string, key: string, fallback: string) => string }) {
  const reduced = usePrefersReducedMotion();
  useEffect(() => { ensureDropBannerStyles(); }, []);

  const content = (cfg?.homeSections || []).find((x: any) => x.id === 'banner')?.content || {};
  const enabled = (cfg?.homeSections || []).find((x: any) => x.id === 'banner')?.enabled !== false;
  if (!enabled) return null;

  const eyebrow = String(content.eyebrow ?? 'LANÇAMENTO');
  const title = String(content.title ?? 'DROP');
  const highlight = String(content.highlight ?? 'EXCLUSIVO');
  const text = String(content.text ?? 'Novas peças com a atitude HYPE STYLE.');
  const ctaLabel = String(content.ctaLabel ?? 'CONFERIR AGORA');
  const ctaTo = String(content.ctaTo ?? '/novidades');
  const image = String(content.image ?? '');
  const bgImage = String(content.bgImage ?? '');
  const signature = String(content.signature ?? 'HYPE STYLE');
  const accent = String(content.accentColor ?? '#0066FF');
  const neon = String(content.neonColor ?? '#00BFFF');
  const bg = String(content.bgColor ?? '#030712');
  const glow = content.glow !== false;
  const glowIntensity = Math.max(0, Math.min(100, Number(content.glowIntensity ?? 60)));
  const height = Math.max(280, Math.min(900, Number(content.height ?? 420)));
  const imageWidth = Math.max(180, Math.min(700, Number(content.imageWidth ?? 420)));
  const imagePosition = String(content.imagePosition ?? 'right') === 'left' ? 'left' : 'right';
  const textAlign = String(content.textAlign ?? 'left') === 'center' ? 'center' : 'left';
  const animations = content.animations !== false && !reduced;
  const showSignature = content.showSignature !== false;

  const glowAlpha = (glowIntensity / 100) * 0.35;
  const borderGlow = glow ? `0 0 0 1px ${neon}, 0 0 24px rgba(0,191,255,${glowAlpha}), inset 0 0 24px rgba(0,102,255,${glowAlpha * 0.35})` : `0 0 0 1px rgba(0,191,255,0.35)`;
  const rootClass = `hs-drop-banner ${glow && animations ? 'hs-drop-glow' : ''}`;
  const btnStyle: any = {
    display: 'inline-flex', alignItems: 'center', gap: 10, border: 'none', cursor: 'pointer',
    padding: '14px 22px', borderRadius: 999, color: '#fff', fontWeight: 800, letterSpacing: 0.5,
    background: `linear-gradient(180deg, ${accent} 0%, ${accent}cc 55%, ${accent} 100%)`,
    boxShadow: `0 8px 24px rgba(0,102,255,0.28)`, fontSize: 14,
  };
  const contentBlock = (
    <View nativeID="hs-drop-content" style={{ flex: 1, minWidth: 280, maxWidth: 640, alignItems: textAlign === 'center' ? 'center' : 'flex-start' as any }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <Text style={{ color: neon, fontSize: 12, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase' }}>{eyebrow}</Text>
        <View style={{ height: 1, width: 42, backgroundColor: 'rgba(255,255,255,0.55)' }} />
      </View>
      <Text style={{ fontSize: 'clamp(32px, 8vw, 54px)' as any, lineHeight: '1.05' as any, fontWeight: '900', letterSpacing: -1, color: '#FFFFFF', textAlign: textAlign as any }}>
        {title}{title && highlight ? ' ' : ''}
        {highlight ? <Text style={{ color: neon }}>{highlight}</Text> : null}
      </Text>
      <Text style={{ marginTop: 14, color: 'rgba(255,255,255,0.88)', fontSize: 16, lineHeight: 26, maxWidth: 520, textAlign: textAlign as any }}>{text}</Text>
      <View style={{ marginTop: 28 }}>
        {/* @ts-ignore web button */}
        <button type="button" className="hs-drop-btn" style={btnStyle} onClick={() => navigate(ctaTo)}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22 }} aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          </span>
          <span style={{ width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.45)' }} />
          <span>{ctaLabel}</span>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>→</span>
        </button>
      </View>
      {showSignature ? (
        <View style={{ marginTop: 34, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, fontWeight: '800', letterSpacing: 4 }}>{signature}</Text>
          <View style={{ height: 1, width: 54, backgroundColor: 'rgba(255,255,255,0.25)' }} />
        </View>
      ) : null}
    </View>
  );

  const imageBlock = (
    <View nativeID="hs-drop-image" style={{ flex: 1, minWidth: 260, alignItems: 'center', justifyContent: 'center', position: 'relative' as any }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 45%, rgba(0,191,255,0.18), rgba(0,0,0,0) 62%)`, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, rgba(0,102,255,0.10), rgba(0,0,0,0) 45%, rgba(0,0,0,0.35))`, pointerEvents: 'none' }} />
      {image ? (
        <img src={image} alt={title + ' ' + highlight} className={animations ? 'hs-drop-wolf' : ''} style={{ width: '100%', maxWidth: imageWidth, maxHeight: Math.max(220, height - 60), objectFit: 'contain', position: 'relative' }} />
      ) : (
        <div className={animations ? 'hs-drop-wolf' : ''} style={{ position: 'relative' }}>
          <ThemedWolf width={Math.min(imageWidth, 420)} height={Math.min(imageWidth, 420)} />
        </div>
      )}
    </View>
  );

  return (
    <View key="banner" style={{ backgroundColor: bg, borderBottomWidth: 1, borderBottomColor: 'rgba(0,191,255,0.15)' }}>
      <View style={[s.container, s.section]}>
        {/* @ts-ignore web div */}
        <div
          className={rootClass}
          style={{
            position: 'relative', overflow: 'hidden', borderRadius: 22, minHeight: height,
            background: bgImage ? `linear-gradient(90deg, rgba(3,7,18,0.92), rgba(3,7,18,0.72)), url(${bgImage}) center/cover no-repeat` : `linear-gradient(135deg, ${bg} 0%, #050b18 45%, ${bg} 100%)`,
            boxShadow: borderGlow,
          }}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(0,102,255,0.06), rgba(0,0,0,0) 35%, rgba(0,191,255,0.04))', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: -120, bottom: -120, width: 320, height: 320, background: `radial-gradient(circle, rgba(0,191,255,${glowAlpha}), rgba(0,0,0,0) 70%)`, pointerEvents: 'none' }} />
          <View nativeID="hs-drop-inner" style={{ flexDirection: (typeof window !== 'undefined' && window.innerWidth < 900 ? 'column' : (imagePosition === 'left' ? 'row-reverse' : 'row')) as any, alignItems: 'center', gap: 28, padding: 34, minHeight: height }}>
            {contentBlock}
            {imageBlock}
          </View>
        </div>
      </View>
    </View>
  );
}

const ORIGINAL_BANNER_STYLE_ID = 'hs-original-banner-style';
function ensureOriginalBannerStyles() {
  if (typeof document === 'undefined' || document.getElementById(ORIGINAL_BANNER_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = ORIGINAL_BANNER_STYLE_ID;
  style.textContent = `
    @keyframes hsOriginalIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes hsOriginalWolf { 0%,100% { filter: drop-shadow(0 0 18px rgba(0,212,255,.22)) drop-shadow(0 0 50px rgba(0,102,255,.12)); transform: translateY(0); } 50% { filter: drop-shadow(0 0 34px rgba(0,212,255,.42)) drop-shadow(0 0 70px rgba(0,102,255,.2)); transform: translateY(-4px); } }
    @keyframes hsOriginalBolt { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
    .hs-original-banner { animation: hsOriginalIn .6s ease-out both; }
    .hs-original-btn { transition: transform .18s ease, box-shadow .18s ease, filter .18s ease; }
    .hs-original-btn:hover { transform: translateY(-1px); filter: brightness(1.08); box-shadow: 0 0 0 1px rgba(0,212,255,.7), 0 0 28px rgba(0,212,255,.35), 0 12px 32px rgba(0,102,255,.22) !important; }
    .hs-original-btn .hs-original-arrow { display:inline-block; transition: transform .18s ease; }
    .hs-original-btn:hover .hs-original-arrow { transform: translateX(5px); }
    .hs-original-wolf { animation: hsOriginalWolf 5s ease-in-out infinite; }
    .hs-original-bolt { animation: hsOriginalBolt 2.8s ease-in-out infinite; }
    .hs-original-grid { display:grid; grid-template-columns: 1fr 1fr; min-height: inherit; }
    @media (max-width: 900px) {
      .hs-original-grid { grid-template-columns: 1fr; }
      .hs-original-left { padding: 44px 24px 24px !important; }
      .hs-original-right { min-height: 340px !important; }
      .hs-original-h1 { font-size: clamp(34px, 9vw, 56px) !important; line-height: 0.95 !important; }
      .hs-original-h2 { font-size: clamp(34px, 9vw, 56px) !important; line-height: 0.95 !important; }
    }
    @media (prefers-reduced-motion: reduce) {
      .hs-original-banner, .hs-original-wolf, .hs-original-bolt { animation: none !important; }
      .hs-original-btn, .hs-original-btn .hs-original-arrow { transition: none !important; }
    }
  `;
  document.head.appendChild(style);
}

function OriginalIdentidadeBanner({ cfg, navigate }: { cfg: any; navigate: (to: string) => void }) {
  const reduced = usePrefersReducedMotion();
  useEffect(() => { ensureOriginalBannerStyles(); }, []);
  const section = (cfg?.homeSections || []).find((x: any) => x.id === 'original');
  const content = section?.content || {};
  if (section?.enabled === false) return null;

  const eyebrow = String(content.eyebrow ?? 'ORIGINAL HYPE — STREETWEAR');
  const title = String(content.title ?? 'NÃO SIGA TENDÊNCIAS.');
  const highlight = String(content.highlight ?? 'CRIE SUA IDENTIDADE.');
  const text = String(content.text ?? 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.');
  const ctaLabel = String(content.ctaLabel ?? 'CONHEÇA A COLEÇÃO');
  const ctaTo = String(content.ctaTo ?? '/catalogo');
  const image = String(content.image ?? '');
  const bgImage = String(content.bgImage ?? '');
  const signature = String(content.signature ?? 'ORIGINAL HYPE — SEJA ORIGINAL.');
  const accent = String(content.accentColor ?? '#0066FF');
  const neon = String(content.neonColor ?? '#00D4FF');
  const bg = String(content.bgColor ?? '#050A14');
  const glow = content.glow !== false;
  const glowIntensity = Math.max(0, Math.min(100, Number(content.glowIntensity ?? 70)));
  const height = Math.max(320, Math.min(900, Number(content.height ?? 560)));
  const imageWidth = Math.max(280, Math.min(1200, Number(content.imageWidth ?? 760)));
  const imagePosition = String(content.imagePosition ?? 'right') === 'left' ? 'left' : 'right';
  const textAlign = String(content.textAlign ?? 'left') === 'center' ? 'center' : 'left';
  const animations = content.animations !== false && !reduced;
  const showSignature = content.showSignature !== false;
  const g = (glowIntensity / 100);

  const left = (
    <div className="hs-original-left" style={{ position: 'relative', zIndex: 3, padding: '56px 24px 56px 56px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: textAlign === 'center' ? 'center' : 'flex-start', minHeight: height }}>
      <div style={{ color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: 700, letterSpacing: 2.5, textTransform: 'uppercase', marginBottom: 22, textAlign: textAlign as any }}>{eyebrow}</div>
      <div className="hs-original-h1" style={{ color: '#FFFFFF', fontSize: 'clamp(42px,5.4vw,76px)', lineHeight: 0.92, fontWeight: 900, letterSpacing: -1.5, textTransform: 'uppercase', fontFamily: 'Arial Black, Arial Narrow, Impact, sans-serif', textAlign: textAlign as any, maxWidth: 760 }}>
        {title}
      </div>
      <div className="hs-original-h2" style={{ marginTop: 6, color: neon, fontSize: 'clamp(42px,5.4vw,76px)', lineHeight: 0.92, fontWeight: 900, letterSpacing: -1, textTransform: 'uppercase', fontFamily: 'Arial Black, Impact, sans-serif', fontStyle: 'italic', transform: 'skewX(-4deg)', textShadow: glow ? `0 0 18px rgba(0,212,255,${0.22 * g}), 0 0 40px rgba(0,102,255,${0.12 * g})` : 'none', textAlign: textAlign as any, maxWidth: 760 }}>
        <span style={{ display: 'inline-block', paddingBottom: 8, borderBottom: `2px solid rgba(0,212,255,${0.35 + 0.25 * g})` }}>{highlight}</span>
      </div>
      <div style={{ marginTop: 28, color: 'rgba(255,255,255,0.92)', fontSize: 16, lineHeight: 1.7, maxWidth: 560, textAlign: textAlign as any }}>{text}</div>
      <div style={{ marginTop: 34 }}>
        {/* @ts-ignore web button */}
        <button type="button" className="hs-original-btn" onClick={() => navigate(ctaTo)} style={{
          display: 'inline-flex', alignItems: 'center', gap: 14, cursor: 'pointer',
          padding: '16px 28px', borderRadius: 999, color: '#fff', fontWeight: 800, letterSpacing: 0.6,
          background: 'rgba(4,10,24,0.35)',
          border: `1.5px solid ${neon}`,
          boxShadow: glow ? `0 0 0 1px rgba(0,212,255,0.18), 0 0 24px rgba(0,212,255,${0.22 * g}), inset 0 0 20px rgba(0,102,255,0.08)` : `0 0 0 1px rgba(0,212,255,0.2)`,
          fontSize: 14, textTransform: 'uppercase' as any, backdropFilter: 'blur(2px)'
        }}>
          <span aria-hidden="true" style={{ display: 'inline-flex' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          </span>
          <span>{ctaLabel}</span>
          <span className="hs-original-arrow" aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>→</span>
        </button>
      </div>
      {showSignature ? <div style={{ marginTop: 34, color: neon, fontSize: 12, fontWeight: 800, letterSpacing: 2.2, textTransform: 'uppercase', textAlign: textAlign as any }}>{signature}</div> : null}
    </div>
  );

  const wolfSrc = image || '';
  const right = (
    <div className="hs-original-right" style={{ position: 'relative', minHeight: height, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {/* electric glow behind wolf */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 70% at 55% 45%, rgba(0,212,255,${0.22 * g}), rgba(0,102,255,${0.08 * g}) 35%, rgba(0,0,0,0) 70%)`, pointerEvents: 'none' }} />
      <div className={animations ? 'hs-original-bolt' : ''} style={{ position: 'absolute', inset: 0, background: `linear-gradient(115deg, transparent 20%, rgba(0,212,255,${0.06 * g}) 35%, transparent 45%, transparent 60%, rgba(0,212,255,${0.08 * g}) 72%, transparent 82%)`, pointerEvents: 'none' }} />
      {/* smoke bottom */}
      <div style={{ position: 'absolute', left: '-10%', right: '-10%', bottom: '-5%', height: '45%', background: 'radial-gradient(ellipse 70% 80% at 50% 100%, rgba(20,30,50,0.85), rgba(5,10,20,0.0) 70%)', filter: 'blur(2px)', pointerEvents: 'none' }} />
      {wolfSrc ? (
        <img src={wolfSrc} alt={`${title} ${highlight}`} className={animations ? 'hs-original-wolf' : ''} style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: imageWidth, height: '100%', maxHeight: height, objectFit: 'contain', objectPosition: 'center bottom' }} />
      ) : (
        <div className={animations ? 'hs-original-wolf' : ''} style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: Math.min(imageWidth, 760), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ThemedWolf width={Math.min(imageWidth, 720)} height={Math.min(height - 20, 720)} />
        </div>
      )}
    </div>
  );

  return (
    <View key="original" style={{ width: '100%', backgroundColor: bg }}>
      {/* @ts-ignore web div */}
      <div className={animations ? 'hs-original-banner' : ''} style={{
        position: 'relative', overflow: 'hidden', minHeight: height, backgroundColor: bg,
        backgroundImage: bgImage
          ? `linear-gradient(90deg, rgba(5,10,20,0.82), rgba(5,10,20,0.35) 45%, rgba(5,10,20,0.72)), url(${bgImage})`
          : `radial-gradient(ellipse 55% 65% at 72% 42%, rgba(0,102,255,${0.16 * g}), rgba(0,0,0,0) 60%), linear-gradient(180deg, rgba(10,18,35,0.35), rgba(5,10,20,0.0) 30%, rgba(5,10,20,0.0) 65%, rgba(5,10,20,0.55) 100%), linear-gradient(90deg, ${bg} 0%, #081225 45%, ${bg} 100%)`,
        backgroundSize: bgImage ? 'cover' : undefined,
        backgroundPosition: bgImage ? 'center' : undefined,
      }}>
        {/* corner accents */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: 180, height: 180, background: `linear-gradient(135deg, rgba(0,212,255,${0.10 * g}), transparent 60%)`, clipPath: 'polygon(0 0,100% 0,0 100%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 18, left: 18, width: 90, height: 2, background: `rgba(0,212,255,${0.20 * g})`, transform: 'rotate(-35deg)', transformOrigin: 'left center', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: 220, height: 220, background: `linear-gradient(315deg, rgba(0,212,255,${0.08 * g}), transparent 60%)`, clipPath: 'polygon(100% 0,100% 100%,0 100%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: 28, right: 24, width: 110, height: 2, background: `rgba(0,212,255,${0.18 * g})`, transform: 'rotate(-35deg)', transformOrigin: 'right center', pointerEvents: 'none' }} />
        {/* subtle smoke overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 35% at 50% 110%, rgba(30,45,70,0.25), transparent 70%)', pointerEvents: 'none' }} />
        {/* @ts-ignore web layout */}
        <div className="hs-original-grid" style={{ direction: imagePosition === 'left' ? 'rtl' : 'ltr' }}>
          <div style={{ direction: 'ltr' }}>{left}</div>
          <div style={{ direction: 'ltr' }}>{right}</div>
        </div>
      </div>
    </View>
  );
}


export function Home() {
  const navigate = useNavigate();
  const irPara = (destino: string) => navigate(destinoValido(destino) ? destino : '/');
  const { user } = useAuth();
  const { show } = useToast();
  const { add } = useCart();
  const { text, texts, assets } = useContent();
  const { config, preview } = useSiteConfig();
  const cfgHome = useMemo(() => (preview ? config : mesclarConteudoEditado(config, texts, assets)), [config, texts, assets, preview]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ativo = true;
    api.banners('home')
      .then((lista) => { if (ativo) setBanners(lista); })
      .catch(() => undefined);
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.categories(), api.products({ featured: true })])
      .then(([cats, products]) => {
        if (!active) return;
        setCategories(cats);
        setFeatured(products);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function addToCart(product: Product) {
    if (!user) {
      show('Entre na sua conta para adicionar ao carrinho.', true);
      navigate('/login');
      return;
    }
    try {
      await add(product.id, 1);
      show(`${product.name} adicionado ao carrinho.`);
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  const totalProducts = categories.reduce((sum, category) => sum + Number(category.total || 0), 0);

  const features: any = cfgHome.features ?? {};
  const homeSections = Array.isArray(cfgHome.homeSections) && cfgHome.homeSections.length
    ? cfgHome.homeSections
    : [{ id: 'hero', label: 'Hero', enabled: true }, { id: 'banner', label: 'Banner lançamento', enabled: true }, { id: 'categorias', label: 'Categorias', enabled: true }, { id: 'marcas', label: 'Marcas', enabled: true }, { id: 'original', label: 'Bloco original', enabled: true }, { id: 'hypefind', label: 'HYPE FIND', enabled: true }, { id: 'destaques', label: 'Destaques', enabled: true }];
  const sectionCfg = (id: string) => (homeSections as any[]).find((s: any) => s?.id === id) ?? {};
  const sc = (id: string, key: string, fallback: string) => {
    const v = (sectionCfg(id) as any)?.content?.[key];
    return typeof v === 'string' && v.trim() ? v : fallback;
  };

  const blocks: Record<string, ReactElement> = {
    hero: (
      <View
        key="hero"
        style={[
          s.hero,
          {
            position: 'relative',
            overflow: 'hidden',
            backgroundImage: `url("${sc('hero','bgImage','/logos/hype-wolf-fundo.png')}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center right',
            backgroundRepeat: 'no-repeat',
          } as any,
        ]}
      >
        <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.78) 34%, rgba(0,0,0,0.45) 58%, rgba(0,0,0,0.18) 78%, rgba(0,0,0,0.35) 100%)' } as any} />
        <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.0) 30%, rgba(0,0,0,0.25) 100%)' } as any} />
        <View style={[s.container, s.heroInner, { position: 'relative', zIndex: 2 }]}>
          <View style={[s.heroCol, { maxWidth: 640 }]}>
            <Text style={s.eyebrow}>{sc('hero','eyebrow', text('home.heroEyebrow'))}</Text>
            <Text style={s.heroTitle}>{sc('hero','title', text('home.heroTitleTop'))}{'\n'}<Text style={s.heroTitleBlue}>{sc('hero','highlight', text('home.heroTitleHighlight'))}</Text></Text>
            <Text style={s.heroText}>{sc('hero','text', text('home.heroText'))}</Text>
            <View style={s.heroActions}>
              <Button title={sc('hero','ctaLabel', text('home.heroCtaLabel'))} onPress={() => irPara(sc('hero','ctaTo', text('home.heroCtaTo')))} />
              <Button title={sc('hero','cta2Label', text('home.heroCta2Label'))} variant="outline" onPress={() => irPara(sc('hero','cta2To', text('home.heroCta2To')))} />
            </View>
            <TouchableOpacity testID="hs-link-admin" accessibilityRole="link" accessibilityLabel="Área administrativa: entrar" onPress={() => navigate(user?.role === 'admin' ? '/admin' : '/login?redirect=/admin')} style={{ alignSelf: 'flex-start', marginTop: 14, paddingVertical: 6 }}>
              <Text style={{ color: NEON, fontSize: 12, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase', textDecorationLine: 'underline' }}>Admin</Text>
            </TouchableOpacity>
            <View style={s.heroStats}>
              <View><Text style={s.statValue}>{totalProducts || '10'}+</Text><Text style={s.statLabel}>{text('home.heroStat1Label')}</Text></View>
              <View><Text style={s.statValue}>{categories.length || '5'}</Text><Text style={s.statLabel}>{text('home.heroStat2Label')}</Text></View>
              <View><Text style={s.statValue}>100%</Text><Text style={s.statLabel}>{text('home.heroStat3Label')}</Text></View>
            </View>
          </View>
        </View>
      </View>
    ),
    banner: features.promotions === false ? <View key="banner" /> : banners.length ? (
      <View key="banner" nativeID="hs-banners-publicos">
        {banners.map((banner) => (
          <TouchableOpacity
            key={banner.id}
            testID={`hs-banner-${banner.id}`}
            disabled={!banner.linkTo}
            onPress={() => { if (banner.linkTo && destinoValido(banner.linkTo)) irPara(banner.linkTo); }}
            style={[s.container, { paddingVertical: 18, gap: 8 }]}
          >
            {banner.imageUrl ? (
              <Image source={{ uri: banner.imageUrl }} style={{ width: '100%', height: 220, borderRadius: 16, resizeMode: 'cover' }} />
            ) : null}
            <Text style={s.sectionTitle}>{banner.title}</Text>
            {banner.subtitle ? <Text style={s.sectionText}>{banner.subtitle}</Text> : null}
          </TouchableOpacity>
        ))}
      </View>
    ) : <DropExclusivoBanner cfg={cfgHome} navigate={irPara} sc={sc} />,
    categorias: (
      <View key="categorias" style={{ width: '100%' }}>
        {error ? <View style={[s.container, { paddingVertical: 20 }]}><EmptyView title="Erro ao carregar" text={error} /></View> : null}
        <CategoriasSection />
      </View>
    ),
    marcas: (
      <View key="marcas" style={[s.container, s.section]}><View nativeID="hs-vitrine-marcas"><MarcasSection /></View></View>
    ),
    original: <OriginalIdentidadeBanner cfg={cfgHome} navigate={irPara} />,
    hypefind: features.hypeFind === false ? <View key="hypefind" /> : (
      <View key="hypefind" style={{ backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <View style={[s.container, s.section]}>
          <View style={{ borderWidth: 1, borderColor: 'rgba(34,211,238,0.35)', backgroundColor: 'rgba(34,211,238,0.06)', borderRadius: 20, paddingVertical: 28, paddingHorizontal: 30 }}>
            <Text style={[s.eyebrow, { color: '#93C5FD' }]}>{sc('hypefind','eyebrow', text('hypeFind.eyebrow'))}</Text>
            <Text style={[s.sectionTitle, { fontSize: 32 }]}>{sc('hypefind','title', text('hypeFind.titulo'))}</Text>
            <Text style={[s.sectionText, { marginTop: 10, maxWidth: 760 }]}>{sc('hypefind','text', text('hypeFind.texto'))}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              {['Termo ou cor', 'Foto → cor dominante', 'Só catálogo HYPE STYLE', 'Externo: sem integração'].map((chip) => (
                <View key={chip} style={{ borderWidth: 1, borderColor: 'rgba(96,165,250,0.40)', backgroundColor: 'rgba(37,99,235,0.12)', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 }}>
                  <Text style={{ color: '#93C5FD', fontSize: 11, fontWeight: '800' as const, letterSpacing: 1, textTransform: 'uppercase' as const }}>{chip}</Text>
                </View>
              ))}
            </View>
            <View style={{ marginTop: 22 }}>
              <Button title={sc('hypefind','ctaLabel', text('hypeFind.ctaLabel'))} onPress={() => {
                const destino = sc('hypefind','ctaTo', text('hypeFind.ctaTo'));
                irPara(user ? destino : `/login?redirect=${encodeURIComponent(destino)}`);
              }} />
            </View>
          </View>
        </View>
      </View>
    ),
    destaques: (
      <View key="destaques" style={[s.container, s.section]}>
        <SectionHead eyebrow={sc('destaques','eyebrow', text('home.destaquesEyebrow'))} title={sc('destaques','title', text('home.destaquesTitle'))} text={sc('destaques','text', text('home.destaquesText'))} />
        {loading ? <LoadingView /> : featured.length === 0 ? (
          <EmptyView title={sc('destaques','emptyTitle', text('home.destaquesEmptyTitle'))} text={sc('destaques','emptyText', text('home.destaquesEmptyText'))} />
        ) : (
          <View nativeID="hs-destaques-grid" style={s.productGrid}>
            {featured.map((product) => (
              <View key={product.id} nativeID="hs-destaques-cell" style={{ flexGrow: 0, flexShrink: 1, flexBasis: 265, width: 265, maxWidth: '100%', minWidth: 0 }}>
                <ProductCard product={product} showBrand hideBadge />
                {features.cart !== false ? <Button title="Adicionar" small variant="outline" onPress={() => void addToCart(product)} style={{ marginTop: 12 }} /> : null}
              </View>
            ))}
          </View>
        )}
      </View>
    ),
  };

  const ordered = homeSections.filter((s: any) => s?.enabled !== false);
  return (
    <View>
      {ordered.map((sec: any) => blocks[sec.id] ?? null)}
    </View>
  );
}
