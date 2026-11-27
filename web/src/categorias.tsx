import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useSiteConfig } from './site-config';

type Categoria = { nome: string; slug: string; icone: string; visible?: boolean };

const DEFAULT_CATEGORIAS: Categoria[] = [
  { nome: 'Acessórios', slug: 'acessorios', icone: '/icons/acessorios.svg', visible: true },
  { nome: 'Bermudas', slug: 'bermudas', icone: '/icons/bermudas.svg', visible: true },
  { nome: 'Calças', slug: 'calcas', icone: '/icons/calcas.svg', visible: true },
  { nome: 'Camisetas', slug: 'camisetas', icone: '/icons/camisetas.svg', visible: true },
  { nome: 'Conjuntos', slug: 'conjuntos', icone: '/icons/conjuntos.svg', visible: true },
  { nome: 'Moletons', slug: 'moletons', icone: '/icons/moletons.svg', visible: true },
  { nome: 'Jaquetas', slug: 'jaquetas', icone: '/icons/jaquetas.svg', visible: true },
  { nome: 'Tênis', slug: 'tenis', icone: '/icons/tenis.svg', visible: true },
  { nome: 'Importados', slug: 'importados', icone: '/icons/importados.svg', visible: true },
];

const setaDecorativa: Record<string, unknown> = { testID: 'hs-categoria-seta', 'aria-hidden': true };

export function CategoriasSection() {
  const navigate = useNavigate();
  const { config } = useSiteConfig();
  const sec = (config?.homeSections || []).find((s: any) => s.id === 'categorias');
  const content: any = sec?.content || {};
  const title = String(content.title ?? 'CATEGORIAS');
  const bgImage = String(content.bgImage ?? '/images/categorias-bg.png');
  const overlay = Math.max(0, Math.min(95, Number(content.overlay ?? 0))) / 100;
  const showWolf = content.showWolf === true;
  const items: Categoria[] = (Array.isArray(content.items) && content.items.length ? content.items : DEFAULT_CATEGORIAS)
    .filter((c: any) => c && c.visible !== false && c.slug);

  const sectionStyle: any = {
    backgroundImage: overlay > 0 ? `linear-gradient(180deg, rgba(3,7,18,${overlay}), rgba(3,7,18,${overlay})), url("${bgImage}")` : `url("${bgImage}")`,
    backgroundPosition: 'center',
    backgroundSize: 'cover',
    backgroundRepeat: 'no-repeat',
  };

  return (
    <View nativeID="hs-categorias" style={sectionStyle as never}>
      {showWolf ? <View nativeID="hs-categorias-lobo" pointerEvents="none" /> : null}
      <View nativeID="hs-categorias-cabecalho" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View nativeID="hs-categorias-barra" />
        <Text nativeID="hs-categorias-titulo">{title}</Text>
      </View>

      <View nativeID="hs-categorias-grade" style={{ width: '100%' }}>
        {items.map((categoria) => (
          <TouchableOpacity
            key={categoria.slug}
            testID="hs-categoria-card"
            accessibilityRole="link"
            accessibilityLabel={`Ver produtos da categoria ${categoria.nome}`}
            activeOpacity={0.85}
            onPress={() => navigate(`/catalogo?categoria=${categoria.slug}`)}
          >
            <View
              testID="hs-categoria-icone"
              style={{
                width: 27.2,
                height: 27.2,
                backgroundImage: `url("${categoria.icone}")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                backgroundSize: 'contain',
              } as never}
            />
            <Text testID="hs-categoria-nome">{categoria.nome}</Text>
            <Text {...setaDecorativa}>→</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
