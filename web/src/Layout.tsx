import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { AcessibilidadeSwitcher } from './accessibility';
import { AppLink } from './components';
import { api } from './api';
import { useAuth } from './auth';
import { useCart } from './cart';
import { useContent } from './content';
import { useSiteConfig } from './site-config';
import { SeasonalBanner, ThemeSwitcher, ThemedLogo } from './seasonal';
import { C, s } from './theme';

function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();
  const { cart } = useCart();
  const { config } = useSiteConfig();
  const features: any = config.features ?? {};
  const appearance: any = (config as any).appearance ?? {};
  const headerCfg: any = (config as any).header ?? {};
  const [busca, setBusca] = useState('');
  const [favoritos, setFavoritos] = useState(0);
  const [menuAberto, setMenuAberto] = useState(false);
  const path = location.pathname;

  useEffect(() => {
    if (!user || features.wishlist === false) { setFavoritos(0); return; }
    api.wishlist()
      .then((itens) => setFavoritos(itens.length))
      .catch(() => setFavoritos(0));
    const atualizar = () => {
      api.wishlist().then((itens) => setFavoritos(itens.length)).catch(() => undefined);
    };
    window.addEventListener('hypestyle:wishlist', atualizar);
    return () => window.removeEventListener('hypestyle:wishlist', atualizar);
  }, [user, features.wishlist]);

  const navCfg: any[] = Array.isArray((config as any).navigation?.header) ? (config as any).navigation.header : [];
  const fallbackHeader = [
    { id: 'home', label: 'Início', to: '/', visible: true },
    { id: 'novidades', label: 'Novidades', to: '/novidades', visible: true },
    { id: 'vestuario', label: 'Vestuário', to: '/vestuario', visible: true },
    { id: 'acessorios', label: 'Acessórios', to: '/acessorios', visible: true },
    { id: 'hypefind', label: 'HYPE FIND', to: '/hype-find', visible: true },
    { id: 'catalogo', label: 'Catálogo', to: '/catalogo', visible: true },
    { id: 'pedidos', label: 'Pedidos', to: '/pedidos', visible: true },
  ];
  const headerItems = (navCfg.length ? navCfg : fallbackHeader).filter((l: any) => l?.visible !== false && l?.to && l?.label);
  const featureAllowed = (to: string) => {
    const t = String(to);
    if (t.startsWith('/hype-find')) return features.hypeFind !== false;
    if (t.startsWith('/pedidos')) return features.orders !== false;
    if (t.startsWith('/carrinho') || t.startsWith('/checkout')) return features.cart !== false;
    if (t.startsWith('/favoritos')) return features.wishlist !== false;
    if (t.startsWith('/login') || t.startsWith('/cadastro') || t.startsWith('/perfil')) return features.login !== false;
    return true;
  };
  const isActive = (to: string) => {
    const t = String(to);
    if (t === '/') return path === '/';
    if (t === '/catalogo') return path.startsWith('/catalogo') || path.startsWith('/produto');
    return path === t || path.startsWith(t + '/') || path.startsWith(t);
  };
  const links = headerItems.filter((l: any) => featureAllowed(String(l.to))).map((l: any) => ({ to: String(l.to), label: String(l.label), active: isActive(String(l.to)) }));

  return (
    <View nativeID="hs-header" style={[s.header, { zIndex: 100 }]}>
      <View style={[s.container, s.headerInner]}>
        <TouchableOpacity nativeID="hs-header-logo" onPress={() => navigate('/')} activeOpacity={0.8}>
          <ThemedLogo posicionavel size={Number(appearance.headerLogoHeight) > 0 ? Number(appearance.headerLogoHeight) : 46} />
        </TouchableOpacity>

        <View nativeID="hs-nav-wrap" style={s.nav}>
          {links.map((link) => (
            <AppLink key={link.to} to={link.to} active={link.active}>{link.label}</AppLink>
          ))}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isAdmin ? 'Abrir painel administrativo' : 'Acessar área administrativa'}
            accessibilityState={{ selected: isAdmin }}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            onPress={() => navigate(isAdmin ? '/admin' : '/admin-login')}
            style={{
              backgroundColor: isAdmin ? C.blueLight : C.blue,
              borderRadius: 6, paddingVertical: 6, paddingHorizontal: 10,
              minHeight: 40, justifyContent: 'center',
              borderWidth: isAdmin ? 2 : 0, borderColor: '#fff',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>ADMIN</Text>
          </TouchableOpacity>
        </View>

        <View
          nativeID="hs-acoes-header"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end', flex: 1 }}
        >
          <TouchableOpacity
            nativeID="hs-menu-toggle"
            accessibilityRole="button"
            accessibilityLabel={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            onPress={() => setMenuAberto((aberto) => !aberto)}
          >
            <Text style={{ color: C.white, fontSize: 18, fontWeight: '800' }}>{menuAberto ? '✕' : '☰'}</Text>
          </TouchableOpacity>
          {headerCfg.showSearch === false ? null : (
            <View nativeID="hs-header-search" style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 10, flex: 1, minWidth: 0, maxWidth: 220 }}>
              <TextInput
                style={{ backgroundColor: 'transparent', color: C.white, paddingVertical: 8, paddingHorizontal: 4, flex: 1, minWidth: 0, width: '100%', fontSize: 13, outlineStyle: 'none' } as any}
                placeholder="Pesquisar..."
                placeholderTextColor={C.muted}
                value={busca}
                onChangeText={setBusca}
                onSubmitEditing={() => navigate(`/catalogo?q=${encodeURIComponent(busca.trim())}`)}
              />
            </View>
          )}
          {headerCfg.showThemeSwitcher === false ? null : <View nativeID="hs-header-theme"><ThemeSwitcher /></View>}
          {headerCfg.showAccessibility === false ? null : <View nativeID="hs-header-a11y"><AcessibilidadeSwitcher /></View>}
          {features.login === false ? null : user ? (
            <View nativeID="hs-header-user" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity onPress={() => navigate('/perfil')}>
                <Text style={s.userName}>Olá, {user.name.split(' ')[0]}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { logout(); navigate('/'); }}>
                <Text style={s.linkButton}>Sair</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View nativeID="hs-header-login" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppLink to="/login"><Text style={{ color: C.muted, fontSize: 13, fontWeight: '700' }}>Entrar</Text></AppLink>
              <TouchableOpacity onPress={() => navigate('/cadastro')}>
                <View style={[s.btn, s.btnSm]}><Text style={[s.btnText, s.btnSmText]}>Cadastrar</Text></View>
              </TouchableOpacity>
            </View>
          )}
          {features.wishlist === false ? null : (
            <TouchableOpacity nativeID="hs-header-wishlist" style={s.cartLink} onPress={() => navigate('/favoritos')} accessibilityLabel="Favoritos">
              <Text style={{ color: C.white, fontSize: 20 }}>♡</Text>
              {favoritos > 0 ? <View style={s.cartBadge}><Text style={s.cartBadgeText}>{favoritos}</Text></View> : null}
            </TouchableOpacity>
          )}
          {features.cart === false ? null : (
            <TouchableOpacity nativeID="hs-header-cart" style={s.cartLink} onPress={() => navigate('/carrinho')} accessibilityLabel="Carrinho">
              <Text style={{ color: C.white, fontSize: 20 }}>🛒</Text>
              {cart.count > 0 ? <View style={s.cartBadge}><Text style={s.cartBadgeText}>{cart.count}</Text></View> : null}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {menuAberto ? (
        <View nativeID="hs-menu-mobile" style={{ flexDirection: 'column', gap: 2, paddingHorizontal: 20, paddingBottom: 12 }}>
          {links.map((link) => (
            <TouchableOpacity key={link.to} onPress={() => { setMenuAberto(false); navigate(link.to); }} style={{ paddingVertical: 12 }}>
              <Text style={{ color: link.active ? C.blueLight : C.muted, fontSize: 14, fontWeight: '800', textTransform: 'uppercase' }}>{link.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => { setMenuAberto(false); navigate(isAdmin ? '/admin' : '/admin-login'); }} style={{ paddingVertical: 12 }}>
            <Text style={{ color: C.blueLight, fontSize: 14, fontWeight: '800', textTransform: 'uppercase' }}>Admin</Text>
          </TouchableOpacity>
          {(features.login === false ? [] : user
            ? [{ label: 'Meu perfil', to: '/perfil' }, { label: 'Sair', to: '/' }]
            : [{ label: 'Entrar', to: '/login' }, { label: 'Cadastrar', to: '/cadastro' }]
          ).map((item) => (
            <TouchableOpacity key={item.label} onPress={() => {
              setMenuAberto(false);
              if (item.label === 'Sair') logout();
              navigate(item.to);
            }} style={{ paddingVertical: 14 }}>
              <Text style={{ color: C.blueLight, fontSize: 14, fontWeight: '800', textTransform: 'uppercase' }}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Footer() {
  const navigate = useNavigate();
  const { text } = useContent();
  const { config } = useSiteConfig();
  const store: any = config.store ?? {};
  const social: any = config.social ?? {};
  const features: any = config.features ?? {};
  const appearance: any = (config as any).appearance ?? {};
  const footerCfg: any = (config as any).footer ?? {};
  const customPages: any[] = Array.isArray((config as any).customPages) ? (config as any).customPages : [];
  const nav: any = (config as any).navigation ?? {};
  const navFooter: any[] = Array.isArray(nav.footerNav) ? nav.footerNav : [];
  const navAccount: any[] = Array.isArray(nav.footerAccount) ? nav.footerAccount : [];
  const slogan = (store.slogan || text('layout.footerSlogan')) as string;
  const ig = (social.instagram || '/redes/instagram') as string;
  const wa = (social.whatsapp || '/redes/whatsapp') as string;
  const tk = (social.tiktok || '/redes/tiktok') as string;
  const openSocial = (to: string) => { if (/^https?:\/\//i.test(to)) { window.open(to, '_blank', 'noopener,noreferrer'); } else { navigate(to); } };
  const allowNav = (to: string) => {
    const t = String(to);
    if (t.startsWith('/carrinho') || t.startsWith('/checkout')) return features.cart !== false;
    if (t.startsWith('/favoritos')) return features.wishlist !== false;
    if (t.startsWith('/pedidos')) return features.orders !== false;
    if (t.startsWith('/login') || t.startsWith('/cadastro') || t.startsWith('/perfil') || t.startsWith('/esqueceu-senha')) return features.login !== false;
    if (t.startsWith('/hype-find')) return features.hypeFind !== false;
    return true;
  };
  const footerNav = navFooter.filter((l: any) => l?.visible !== false && l?.to && l?.label && allowNav(String(l.to)));
  const footerAccount = navAccount.filter((l: any) => l?.visible !== false && l?.to && l?.label && allowNav(String(l.to)));
  return (
    <View nativeID="hs-footer" style={s.footer}>
      <View style={s.container}>
        <View nativeID="hs-footer-grid" style={s.footerGrid}>
          <View style={s.footerCol}>
            <ThemedLogo size={Number(appearance.footerLogoHeight) > 0 ? Number(appearance.footerLogoHeight) : 54} />
            <Text style={s.footerText}>{slogan}</Text>
          </View>
          <View style={s.footerCol}>
            <Text style={s.footerTitle}>Navegação</Text>
            {footerNav.map((l: any) => <AppLink key={String(l.id || l.to)} to={String(l.to)}><Text style={s.footerLink}>{String(l.label)}</Text></AppLink>)}
            {customPages.filter((p: any) => p?.enabled !== false && p?.slug).slice(0, 4).map((p: any) => (
              <AppLink key={String(p.id || p.slug)} to={`/pagina/${encodeURIComponent(String(p.slug))}`}><Text style={s.footerLink}>{String(p.title || 'Página')}</Text></AppLink>
            ))}
          </View>
          <View style={s.footerCol}>
            <Text style={s.footerTitle}>Conta</Text>
            {footerAccount.map((l: any) => <AppLink key={String(l.id || l.to)} to={String(l.to)}><Text style={s.footerLink}>{String(l.label)}</Text></AppLink>)}
          </View>
          <View style={[s.footerCol, { alignItems: 'center' as const, gap: 12, minWidth: 220 }]}>
            <Text style={[s.footerTitle, { marginBottom: 0, textAlign: 'center' }]}>{String(store.name || 'HYPE STYLE')}</Text>
            <AppLink to="/sobre"><Text style={s.footerCenteredLink}>Sobre a loja</Text></AppLink>
            {footerCfg.showSocial === false ? null : (
              <View testID="hs-linha-social" style={{
                flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center',
                justifyContent: 'center', columnGap: 10, rowGap: 4, width: '100%' as never,
              }}>
                <TouchableOpacity onPress={() => openSocial(ig)} accessibilityLabel="Abrir perfil do Instagram">
                  <Text style={s.footerCenteredLink}>Instagram</Text>
                </TouchableOpacity>
                <Text style={[s.footerLink, { marginBottom: 0 }]} {...({ 'aria-hidden': true } as { 'aria-hidden': boolean })}>•</Text>
                <TouchableOpacity onPress={() => openSocial(wa)} accessibilityLabel="Abrir perfil do WhatsApp">
                  <Text style={s.footerCenteredLink}>WhatsApp</Text>
                </TouchableOpacity>
                <Text style={[s.footerLink, { marginBottom: 0 }]} {...({ 'aria-hidden': true } as { 'aria-hidden': boolean })}>•</Text>
                <TouchableOpacity onPress={() => openSocial(tk)} accessibilityLabel="Abrir perfil do TikTok">
                  <Text style={s.footerCenteredLink}>TikTok</Text>
                </TouchableOpacity>
              </View>
            )}
            {store.email ? <Text style={s.footerCenteredLink}>{String(store.email)}</Text> : null}
            {store.phone || store.whatsapp ? <Text style={s.footerCenteredLink}>{String(store.phone || store.whatsapp)}</Text> : null}
            {store.city || store.address ? <Text style={s.footerCenteredLink}>{String([store.address, store.city].filter(Boolean).join(' - '))}</Text> : null}
            {store.cnpj ? <Text style={s.footerCenteredLink}>CNPJ {String(store.cnpj)}</Text> : null}
            <AppLink to="/nossa-equipe"><Text style={s.footerCenteredLink}>TCC — Loja virtual completa</Text></AppLink>
            <Text style={s.footerCenteredLink}>React Native Web + TypeScript</Text>
            <Text style={s.footerCenteredLink}>Node.js + MySQL</Text>
          </View>
        </View>
        <View style={s.footerBottom}>
          {footerCfg.bottomText ? <Text style={{ color: C.muted, fontSize: 12, marginBottom: 4, textAlign: 'center' }}>{String(footerCfg.bottomText)}</Text> : null}
          <Text style={{ color: C.muted, fontSize: 12 }}>© {new Date().getFullYear()} {String(store.name || 'HYPE STYLE')}. Todos os direitos reservados.</Text>
        </View>
      </View>
    </View>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const rolagemRef = useRef<number | null>(null);
  const { preview, config } = useSiteConfig();
  const ann: any = (config as any).announcementBar ?? {};

  // Toda troca de tela volta ao topo. A animação é própria (não depende do
  // scroll suave nativo, que alguns navegadores desligam). Quem marcou
  // "sem animação" no menu ♿ ou no sistema recebe o salto imediato.
  useEffect(() => {
    if (rolagemRef.current !== null) cancelAnimationFrame(rolagemRef.current);

    const semAnimacao = document.documentElement.getAttribute('data-acessibilidade')?.includes('sem-animacao')
      || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const inicio = window.scrollY;
    if (semAnimacao || inicio <= 0) {
      window.scrollTo(0, 0);
      return;
    }

    const duracao = 320;
    const marcadoEm = performance.now();
    const passo = (agora: number) => {
      const progresso = Math.min((agora - marcadoEm) / duracao, 1);
      const suavizado = 1 - Math.pow(1 - progresso, 3);
      window.scrollTo(0, Math.round(inicio * (1 - suavizado)));
      rolagemRef.current = progresso < 1 ? requestAnimationFrame(passo) : null;
    };
    rolagemRef.current = requestAnimationFrame(passo);

    return () => {
      if (rolagemRef.current !== null) cancelAnimationFrame(rolagemRef.current);
      rolagemRef.current = null;
    };
  }, [location.pathname]);

  return (
    <View style={s.app}>
      {preview ? (
        <View style={{ backgroundColor: '#1D4ED8', paddingVertical: 8, paddingHorizontal: 16 }}>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800', textAlign: 'center' }}>
            PRÉ-VISUALIZAÇÃO DO RASCUNHO — esta visualização não está publicada para visitantes.
          </Text>
        </View>
      ) : null}
      {ann.enabled && String(ann.text || '').trim() ? (
        <TouchableOpacity
          activeOpacity={ann.link ? 0.8 : 1}
          onPress={() => { const link = String(ann.link || '').trim(); if (!link) return; if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener,noreferrer'); else window.location.assign(link.startsWith('/') ? link : `/${link}`); }}
          style={{ backgroundColor: String(ann.bg || '#2563EB'), paddingVertical: 8, paddingHorizontal: 16 }}
        >
          <Text style={{ color: String(ann.color || '#FFFFFF'), fontSize: 12, fontWeight: '800', textAlign: 'center' }}>{String(ann.text)}</Text>
        </TouchableOpacity>
      ) : null}
      <SeasonalBanner />
      <Header />
      {/* A key reinicia a animação de entrada em cada nova tela. */}
      <View
        key={location.pathname}
        style={{ flex: 1 }}
        nativeID="conteudo-principal"
        {...({ role: 'main' } as { role: 'main' })}
      >
        {children}
      </View>
      <Footer />
    </View>
  );
}
