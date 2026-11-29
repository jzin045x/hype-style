import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Image, type ImageStyle, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { temaParaData, type ThemeName } from './theme-schedule';
import { useContent } from './content';
import { posicaoLogo } from './adminHelpers';
import { C, s } from './theme';

export type { ThemeName } from './theme-schedule';

interface ThemeInfo {
  id: ThemeName;
  label: string;
  emoji: string;
  accent: string;
  accentLight: string;
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  banner: string;
  bannerTitle: string;
  bannerText: string;
  badge: string;
}

export const THEMES: Record<ThemeName, ThemeInfo> = {
  normal: {
    id: 'normal', label: 'Padrão', emoji: '🐺',
    accent: '#2563EB', accentLight: '#3B82F6', bg: '#000000',
    surface: '#151A24', surface2: '#1B2230', line: '#263044',
    banner: 'rgba(37,99,235,0.12)',
    bannerTitle: 'COLEÇÃO ATUAL', bannerText: 'Atitude, estilo e identidade em cada peça.',
    badge: 'COLEÇÃO ATUAL',
  },
  'ano-novo': {
    id: 'ano-novo', label: 'Ano Novo', emoji: '🎆',
    accent: '#EAB308', accentLight: '#FACC15', bg: '#0A0900',
    surface: '#1C1A10', surface2: '#252214', line: '#3D3520',
    banner: 'rgba(234,179,8,0.12)',
    bannerTitle: 'ANO NOVO', bannerText: 'Comece o ano com atitude e estilo novo.',
    badge: 'ANO NOVO',
  },
  carnaval: {
    id: 'carnaval', label: 'Carnaval', emoji: '🎭',
    accent: '#A855F7', accentLight: '#C084FC', bg: '#0A0010',
    surface: '#1A1025', surface2: '#221430', line: '#352044',
    banner: 'rgba(168,85,247,0.12)',
    bannerTitle: 'CARNAVAL', bannerText: 'Cor, energia e atitude para cair na folia.',
    badge: 'CARNAVAL',
  },
  filho: {
    id: 'filho', label: 'Dia do Filho', emoji: '💙',
    accent: '#38BDF8', accentLight: '#7DD3FC', bg: '#000810',
    surface: '#101A24', surface2: '#162230', line: '#203344',
    banner: 'rgba(56,189,248,0.12)',
    bannerTitle: 'DIA DO FILHO', bannerText: 'Estilo para celebrar quem a gente ama.',
    badge: 'DIA DO FILHO',
  },
  pascoa: {
    id: 'pascoa', label: 'Páscoa', emoji: '🐰',
    accent: '#F472B6', accentLight: '#F9A8D4', bg: '#100008',
    surface: '#241018', surface2: '#301620', line: '#442030',
    banner: 'rgba(244,114,182,0.12)',
    bannerTitle: 'PÁSCOA', bannerText: 'Renove o estilo com atitude nesta Páscoa.',
    badge: 'PÁSCOA',
  },
  maes: {
    id: 'maes', label: 'Dia das Mães', emoji: '🌸',
    accent: '#EC4899', accentLight: '#F472B6', bg: '#100008',
    surface: '#241018', surface2: '#301620', line: '#442030',
    banner: 'rgba(236,72,153,0.12)',
    bannerTitle: 'DIA DAS MÃES', bannerText: 'Presenteie com estilo e atitude.',
    badge: 'DIA DAS MÃES',
  },
  namorados: {
    id: 'namorados', label: 'Dia dos Namorados', emoji: '❤️',
    accent: '#EF4444', accentLight: '#F87171', bg: '#100000',
    surface: '#241010', surface2: '#301616', line: '#442020',
    banner: 'rgba(239,68,68,0.12)',
    bannerTitle: 'DIA DOS NAMORADOS', bannerText: 'Estilo para compartilhar momentos especiais.',
    badge: 'NAMORADOS',
  },
  'festa-junina': {
    id: 'festa-junina', label: 'Festa Junina', emoji: '🔥',
    accent: '#F97316', accentLight: '#FB923C', bg: '#100800',
    surface: '#241810', surface2: '#302016', line: '#443020',
    banner: 'rgba(249,115,22,0.12)',
    bannerTitle: 'FESTA JUNINA', bannerText: 'Atitude e estilo para curtir o arraiá.',
    badge: 'FESTA JUNINA',
  },
  pais: {
    id: 'pais', label: 'Dia dos Pais', emoji: '👔',
    accent: '#3B82F6', accentLight: '#60A5FA', bg: '#000810',
    surface: '#101824', surface2: '#162030', line: '#203044',
    banner: 'rgba(59,130,246,0.12)',
    bannerTitle: 'DIA DOS PAIS', bannerText: 'Presenteie com atitude e estilo.',
    badge: 'DIA DOS PAIS',
  },
  setembro: {
    id: 'setembro', label: '7 de Setembro', emoji: '🇧🇷',
    accent: '#EAB308', accentLight: '#FACC15', bg: '#0A0900',
    surface: '#1C1A10', surface2: '#252214', line: '#3D3520',
    banner: 'rgba(234,179,8,0.12)',
    bannerTitle: 'INDEPENDÊNCIA DO BRASIL', bannerText: '7 de Setembro. Celebre com atitude e estilo.',
    badge: '7 DE SETEMBRO',
  },
  filhos: {
    id: 'filhos', label: 'Dia dos Filhos', emoji: '🧒',
    accent: '#22C55E', accentLight: '#4ADE80', bg: '#001008',
    surface: '#102418', surface2: '#163020', line: '#204430',
    banner: 'rgba(34,197,94,0.12)',
    bannerTitle: 'DIA DOS FILHOS', bannerText: 'Estilo para os pequenos com grande atitude.',
    badge: 'DIA DOS FILHOS',
  },
  criancas: {
    id: 'criancas', label: 'Dia das Crianças', emoji: '🎈',
    accent: '#06B6D4', accentLight: '#22D3EE', bg: '#000810',
    surface: '#101C24', surface2: '#162430', line: '#203444',
    banner: 'rgba(6,182,212,0.12)',
    bannerTitle: 'DIA DAS CRIANÇAS', bannerText: 'Diversão, cor e atitude para celebrar.',
    badge: 'DIA DAS CRIANÇAS',
  },
  hallowen: {
    id: 'hallowen', label: 'Halloween', emoji: '🎃',
    accent: '#F97316', accentLight: '#FB923C', bg: '#100800',
    surface: '#241810', surface2: '#302016', line: '#443020',
    banner: 'rgba(249,115,22,0.12)',
    bannerTitle: 'HALLOWEEN', bannerText: 'Estilo sombrio com atitude.',
    badge: 'HALLOWEEN',
  },
  natal: {
    id: 'natal', label: 'Natal', emoji: '🎄',
    accent: '#22C55E', accentLight: '#4ADE80', bg: '#001008',
    surface: '#102418', surface2: '#163020', line: '#204430',
    banner: 'rgba(34,197,94,0.12)',
    bannerTitle: 'NATAL', bannerText: 'Celebre com estilo, atitude e presentes especiais.',
    badge: 'NATAL',
  },
};

type ThemeMode = 'auto' | 'manual';

interface SeasonalContextValue {
  theme: ThemeName;
  info: ThemeInfo;
  mode: ThemeMode;
  autoTheme: ThemeName | null;
  occasion: string | null;
  setMode: (mode: ThemeMode) => void;
  setTheme: (theme: ThemeName) => void;
}

const SeasonalContext = createContext<SeasonalContextValue | null>(null);

function applyTheme(info: ThemeInfo) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--hs-accent', info.accent);
  root.style.setProperty('--hs-accent-light', info.accentLight);
  root.style.setProperty('--hs-bg', info.bg);
  root.style.setProperty('--hs-surface', info.surface);
  root.style.setProperty('--hs-surface2', info.surface2);
  root.style.setProperty('--hs-line', info.line);
  root.style.setProperty('--hs-banner', info.banner);
  root.setAttribute('data-tema', info.id);
}

export function SeasonalProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    try { return (localStorage.getItem('hs-tema-modo') as ThemeMode) || 'auto'; } catch { return 'auto'; }
  });
  const [manualTheme, setManualTheme] = useState<ThemeName>(() => {
    try { return (localStorage.getItem('hs-tema-manual') as ThemeName) || 'normal'; } catch { return 'normal'; }
  });
  const auto = useMemo(() => { try { return temaParaData(new Date()); } catch { return null; } }, []);
  const autoTheme = auto?.tema ?? null;
  const occasion = auto?.ocasiao ?? null;
  const theme: ThemeName = mode === 'auto' ? (autoTheme ?? 'normal') : manualTheme;
  const info = THEMES[theme] ?? THEMES.normal;

  useEffect(() => { applyTheme(info); }, [info]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    try { localStorage.setItem('hs-tema-modo', m); } catch {}
  }, []);
  const setTheme = useCallback((t: ThemeName) => {
    setManualTheme(t);
    setModeState('manual');
    try { localStorage.setItem('hs-tema-manual', t); localStorage.setItem('hs-tema-modo', 'manual'); } catch {}
  }, []);

  const value = useMemo(() => ({ theme, info, mode, autoTheme, occasion, setMode, setTheme }), [theme, info, mode, autoTheme, occasion, setMode, setTheme]);
  return <SeasonalContext.Provider value={value}>{children}</SeasonalContext.Provider>;
}

export function useSeasonal(): SeasonalContextValue {
  const ctx = useContext(SeasonalContext);
  if (!ctx) throw new Error('useSeasonal deve ser usado dentro de SeasonalProvider');
  return ctx;
}

const seasonalStyles = StyleSheet.create({
  menuWrap: { position: 'relative' as const, zIndex: 50 },
  switcher: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
    borderRadius: 18, paddingVertical: 5, paddingHorizontal: 8, maxWidth: 148,
  },
  switcherEmoji: { fontSize: 14 },
  switcherLabel: { color: C.white, fontSize: 11, fontWeight: '800' as const, maxWidth: 96 },
  switcherArrow: { color: C.accentLight, fontSize: 12, fontWeight: '900' as const },
  menu: {
    position: 'fixed' as const,
    width: 244, maxHeight: 430, backgroundColor: C.surface,
    borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 6,
    overflow: 'auto',
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45, shadowRadius: 20,
    zIndex: 100000,
  } as never,
  menuItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, gap: 8,
  },
  menuItemAtivo: { backgroundColor: 'rgba(37,99,235,0.16)' },
  menuItemText: { color: C.white, fontSize: 12, fontWeight: '700' as const },
  menuItemHint: { color: C.muted, fontSize: 10, fontWeight: '600' as const, flex: 1, textAlign: 'right' as const },
  menuCheck: { color: C.accentLight, fontSize: 13, fontWeight: '900' as const },
  menuDivider: { height: 1, backgroundColor: C.line, marginVertical: 3 },
  menuTitle: {
    color: C.muted, fontSize: 9, fontWeight: '900' as const, letterSpacing: 1.6,
    textTransform: 'uppercase' as const, paddingHorizontal: 10, paddingVertical: 4,
  },
  promoBar: { paddingVertical: 10, backgroundColor: C.black, borderBottomWidth: 1, borderBottomColor: C.black },
  promoInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  promoBadge: { backgroundColor: C.accent, borderRadius: 4, paddingVertical: 4, paddingHorizontal: 9 },
  promoBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' },
  autoTag: {
    color: C.accentLight, fontSize: 9, fontWeight: '900' as const, letterSpacing: 1,
    textTransform: 'uppercase' as const, maxWidth: 180,
  },
  promoText: { color: C.white, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  happy: { color: C.accentLight, fontWeight: '900' },
  logoWrap: { position: 'relative' },
  logoImage: { borderRadius: 8, resizeMode: 'contain' as const },
});

interface MenuPos {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function ThemeSwitcher() {
  const { theme, info, mode, setMode, setTheme, autoTheme, occasion } = useSeasonal();
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const ids = Object.keys(THEMES) as ThemeName[];
  const fechar = () => setAberto(false);

  useEffect(() => {
    if (!aberto) {
      setPos(null);
      return;
    }
    const atualizar = () => {
      const botao = document.getElementById('hs-tema-switcher');
      if (!botao) return;
      const rect = botao.getBoundingClientRect();
      const width = Math.min(244, window.innerWidth - 16);
      const abaixo = window.innerHeight - rect.bottom - 12;
      const acima = rect.top - 12;
      const maxHeight = Math.min(430, Math.max(160, Math.max(abaixo, acima)));
      const usarAbaixo = abaixo >= acima || acima < 160;
      const top = usarAbaixo
        ? rect.bottom + 8
        : Math.max(8, rect.top - 8 - maxHeight);
      const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8);
      setPos({ top, left, width, maxHeight });
    };
    atualizar();
    window.addEventListener('resize', atualizar);
    window.addEventListener('scroll', atualizar, true);
    return () => {
      window.removeEventListener('resize', atualizar);
      window.removeEventListener('scroll', atualizar, true);
    };
  }, [aberto]);

  const rotulo = mode === 'auto' ? `Auto: ${THEMES[autoTheme ?? 'normal'].label}` : info.label;

  return (
    <View style={seasonalStyles.menuWrap}>
      <TouchableOpacity
        nativeID="hs-tema-switcher"
        onPress={() => setAberto((v) => !v)}
        style={seasonalStyles.switcher}
        activeOpacity={0.75}
      >
        <Text style={seasonalStyles.switcherEmoji}>{info.emoji}</Text>
        <Text style={seasonalStyles.switcherLabel} numberOfLines={1}>{rotulo}</Text>
        <Text style={seasonalStyles.switcherArrow}>{aberto ? '▴' : '▾'}</Text>
      </TouchableOpacity>

      {aberto && pos ? createPortal(
        <View
          nativeID="hs-tema-menu"
          style={[seasonalStyles.menu, { top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }]}
        >
          <Text style={seasonalStyles.menuTitle}>Modo</Text>
          <TouchableOpacity
            onPress={() => { setMode('auto'); fechar(); }}
            activeOpacity={0.7}
            style={[seasonalStyles.menuItem, mode === 'auto' && seasonalStyles.menuItemAtivo]}
          >
            <Text style={seasonalStyles.menuItemText}>🗓 Automático</Text>
            <Text style={seasonalStyles.menuItemHint} numberOfLines={1}>
              {autoTheme ? `${THEMES[autoTheme].label}${occasion ? ` • ${occasion}` : ''}` : 'Padrão (sem data)'}
            </Text>
          </TouchableOpacity>

          <View style={seasonalStyles.menuDivider} />
          <Text style={seasonalStyles.menuTitle}>Temas</Text>
          {ids.map((id) => (
            <TouchableOpacity
              key={id}
              onPress={() => { setTheme(id); fechar(); }}
              activeOpacity={0.7}
              style={[seasonalStyles.menuItem, mode === 'manual' && theme === id && seasonalStyles.menuItemAtivo]}
            >
              <Text style={seasonalStyles.menuItemText}>{THEMES[id].emoji} {THEMES[id].label}</Text>
              {mode === 'manual' && theme === id ? <Text style={seasonalStyles.menuCheck}>✓</Text> : null}
            </TouchableOpacity>
          ))}
        </View>,
        document.body,
      ) : null}
    </View>
  );
}

export function SeasonalBanner() {
  const { info, mode, occasion } = useSeasonal();
  return (
    <View nativeID="hs-promo-bar" style={seasonalStyles.promoBar}>
      <View nativeID="hs-promo-inner" style={[s.container, seasonalStyles.promoInner]}>
        <View style={seasonalStyles.promoBadge}><Text style={seasonalStyles.promoBadgeText}>{info.badge}</Text></View>
        {mode === 'auto' && occasion ? (
          <Text nativeID="hs-promo-auto" style={seasonalStyles.autoTag}>Automático • {occasion}</Text>
        ) : null}
        <Text nativeID="hs-promo-text" style={seasonalStyles.promoText}>
          {info.bannerTitle} <Text style={seasonalStyles.happy}>•</Text> {info.bannerText}
        </Text>
      </View>
    </View>
  );
}

const THEME_LOGO: Record<ThemeName, string> = {
  normal: '/logo-oficial-transparente.png',
  'ano-novo': '/logo-ano-novo.png',
  carnaval: '/logo-carnaval.png',
  filho: '/logo-filho.png',
  pascoa: '/logo-pascoa.png',
  maes: '/logo-maes.png',
  namorados: '/logo-namorados.png',
  'festa-junina': '/logo-festa-junina.png',
  pais: '/logo-pais.png',
  setembro: '/logo-setembro.png',
  filhos: '/logo-filhos.png',
  criancas: '/logo-criancas.png',
  hallowen: '/logo-hallowen.png',
  natal: '/logo-natal.png',
};

function themeLogo(theme: ThemeName): string {
  return THEME_LOGO[theme] ?? '/logo-oficial.jpg';
}

function logoDoTema(theme: ThemeName, personalizada: string): string {
  return personalizada || themeLogo(theme);
}

export function ThemedLogo({ size = 46, posicionavel = false }: { size?: number; posicionavel?: boolean }) {
  const { theme } = useSeasonal();
  const { asset } = useContent();
  const logotipo = asset('logo');
  const uri = logoDoTema(theme, logotipo?.imageUrl ?? '');
  const posicao = posicionavel ? posicaoLogo(logotipo, size) : {};
  return (
    <View nativeID={posicionavel ? 'hs-logo' : undefined} style={[seasonalStyles.logoWrap, posicao]}>
      <Image
        source={{ uri }}
        style={[seasonalStyles.logoImage, {
          width: posicao.width ? '100%' : size,
          height: size,
        } as ImageStyle]}
        accessibilityLabel="Logotipo HYPE STYLE"
      />
    </View>
  );
}

export function ThemedWolf({ width = 240, height = 240 }: { width?: number | string; height?: number | string }) {
  useSeasonal();
  useContent();
  const uri = '/logos/hype-wolf-foto.png';
  return (
    <View style={{ width: '100%', maxWidth: width, aspectRatio: 1, maxHeight: height, alignItems: 'center', justifyContent: 'center' } as any}>
      <Image
        source={{ uri }}
        style={{ width: '100%', height: '100%', resizeMode: 'contain' } as ImageStyle}
        accessibilityLabel="Lobo HYPE STYLE"
      />
    </View>
  );
}
