import { useEffect, useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSearchParams } from 'react-router-dom';
import { api, type Brand, type Category, type Product } from '../api';
import { coresDisponiveis } from '../catalogFilters';
import { EmptyView, LoadingView, ProductCard } from '../components';
import { C, s } from '../theme';

const TAMANHOS = ['P', 'M', 'G', 'GG', 'XG'];
const CORES = ['Preto', 'Branco', 'Azul', 'Dourada', 'Prata'];

// Mesma ordem usada na Home, para manter CATEGORIAS e MARCAS consistentes.
const ORDEM_CATEGORIAS = ['acessorios', 'bermudas', 'calcas', 'camisetas', 'conjuntos', 'moletons', 'jaquetas', 'tenis', 'importados'];
const ORDEM_MARCAS = ['Nike', 'Adidas', 'Puma', 'Oakley', 'Lacoste', 'Gucci', 'Prada', 'Versace', 'HYPE STYLE'];

const TITULOS: Record<string, { titulo: string; descricao: string }> = {
  novidades: { titulo: 'Novidades', descricao: 'Os lançamentos e peças em destaque da HYPE STYLE.' },
  vestuario: { titulo: 'Vestuário', descricao: 'Camisetas, moletons, jaquetas, calças, conjuntos e bermudas.' },
  acessorios: { titulo: 'Acessórios', descricao: 'Bonés, bolsas, colares e todos os detalhes do seu look.' },
};

function Chips({ opcoes, atual, onSelect }: { opcoes: string[]; atual: string; onSelect: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
      {opcoes.map((opcao) => (
        <TouchableOpacity key={opcao} onPress={() => onSelect(atual === opcao ? '' : opcao)}
          style={{
            borderWidth: 1,
            borderColor: atual === opcao ? C.blue : C.line,
            backgroundColor: atual === opcao ? 'rgba(37,99,235,0.14)' : 'transparent',
            borderRadius: 6, paddingVertical: 8, paddingHorizontal: 12,
          }}>
          <Text style={{ color: atual === opcao ? C.blueLight : C.muted, fontSize: 12, fontWeight: '700' }}>{opcao}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function Catalog({ mode }: { mode?: 'novidades' | 'vestuario' | 'acessorios' }) {
  const [params, setParams] = useSearchParams();
  const category = params.get('categoria') ?? (mode === 'acessorios' ? 'acessorios' : '');
  const search = params.get('q') ?? '';
  const sort = params.get('ordem') ?? '';
  const size = params.get('tamanho') ?? '';
  const color = params.get('cor') ?? '';
  const brand = params.get('marca') ?? '';
  const group = mode === 'novidades' ? 'novidades' : mode === 'vestuario' ? 'roupas' : '';
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cores, setCores] = useState<string[]>(CORES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(search);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => undefined);
    api.brands().then(setBrands).catch(() => undefined);
    api.products().then((catalogo) => {
      const reais = coresDisponiveis(catalogo);
      if (reais.length) setCores(reais);
    }).catch(() => undefined);
  }, []);

  const categoriasOrdenadas = useMemo(() => {
    const porSlug = new Map(categories.map((c) => [c.slug, c]));
    return ORDEM_CATEGORIAS.map((slug) => porSlug.get(slug)).filter((c): c is Category => Boolean(c));
  }, [categories]);

  const marcasOrdenadas = useMemo(() => {
    const porNome = new Map(brands.map((b) => [b.name, b]));
    const lista: Brand[] = ORDEM_MARCAS.slice(0, 8).map((nome) => porNome.get(nome) ?? { name: nome, total: 0 });
    if (porNome.has('HYPE STYLE')) lista.push(porNome.get('HYPE STYLE')!);
    for (const b of brands) if (!ORDEM_MARCAS.includes(b.name)) lista.push(b);
    return lista;
  }, [brands]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.products({ category, q: search, sort, size, color, group, brand })
      .then((data) => { if (active) setProducts(data); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category, search, sort, size, color, group, brand]);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Corrige URLs antigas/manuais que vieram com marca + categoria juntos.
  // Sem isso, "Gucci + Calças" resulta em 0 produtos e parece bug.
  useEffect(() => {
    if (params.get('categoria') && params.get('marca')) {
      const next = new URLSearchParams(params);
      next.delete('marca');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    // Categoria e marca são exclusivas: escolher uma limpa a outra.
    // Evita combinações vazias como "Calças + Nike" (0 produtos).
    if (key === 'categoria' && value) next.delete('marca');
    if (key === 'marca' && value) next.delete('categoria');
    setParams(next);
  }

  const title = useMemo(() => {
    if (mode && TITULOS[mode]) return TITULOS[mode].titulo;
    if (category) return categories.find((c) => c.slug === category)?.name ?? 'Categoria';
    if (brand) return brand;
    if (search) return `Busca: ${search}`;
    return 'Catálogo';
  }, [mode, category, categories, brand, search]);

  return (
    <View>
      <View nativeID="hs-catalogo-head" style={[s.container, s.pageHead]}>
        <Text style={s.eyebrow}>HYPE STYLE / Coleção</Text>
        <Text style={s.pageTitle}>{title}</Text>
        <Text style={s.pageText}>{mode && TITULOS[mode] ? TITULOS[mode].descricao : `${products.length} produto(s) disponível(is)`}</Text>
      </View>

      <View nativeID="hs-catalogo-layout" style={[s.container, s.catalogLayout]}>
        <TouchableOpacity
          nativeID="hs-filtros-toggle"
          accessibilityRole="button"
          accessibilityLabel={filtrosAbertos ? 'Ocultar filtros' : 'Abrir filtros'}
          onPress={() => setFiltrosAbertos((aberto) => !aberto)}
        >
          <Text style={{ color: C.blueLight, fontSize: 13, fontWeight: '800', letterSpacing: 1 }}>
            {filtrosAbertos ? 'OCULTAR FILTROS' : 'FILTRAR'}
          </Text>
        </TouchableOpacity>

        <View nativeID="hs-filtros" {...({ dataSet: { aberta: filtrosAbertos ? '1' : '0' } } as any)} style={s.filters}>
          <Text style={[s.label, { marginBottom: 12 }]}>Categorias</Text>
          <TouchableOpacity onPress={() => updateParam('categoria', '')}>
            <Text style={[s.filterLink, !category && s.filterLinkActive]}>Todas</Text>
          </TouchableOpacity>
          {categoriasOrdenadas.map((cat) => (
            <TouchableOpacity key={cat.id} onPress={() => updateParam('categoria', cat.slug)}>
              <Text style={[s.filterLink, category === cat.slug && s.filterLinkActive]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
          <Text style={[s.label, { marginTop: 22, marginBottom: 12 }]}>Marcas</Text>
          <TouchableOpacity onPress={() => updateParam('marca', '')}>
            <Text style={[s.filterLink, !brand && s.filterLinkActive]}>Todas</Text>
          </TouchableOpacity>
          {marcasOrdenadas.map((marca) => (
            <TouchableOpacity key={marca.name} onPress={() => updateParam('marca', marca.name)}>
              <Text style={[s.filterLink, brand === marca.name && s.filterLinkActive]}>{marca.name}</Text>
            </TouchableOpacity>
          ))}
          <Text style={[s.label, { marginTop: 22, marginBottom: 10 }]}>Tamanho</Text>
          <Chips opcoes={TAMANHOS} atual={size} onSelect={(v) => updateParam('tamanho', v)} />
          <Text style={[s.label, { marginTop: 10, marginBottom: 10 }]}>Cor</Text>
          <Chips opcoes={cores} atual={color} onSelect={(v) => updateParam('cor', v)} />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View nativeID="hs-catalogo-toolbar" style={s.toolbar}>
            <View style={s.searchBox}>
              <Text style={{ color: C.muted }}>⌕</Text>
              <TextInput
                style={{ flex: 1, color: C.white, fontSize: 14 }}
                placeholder="Buscar produto..."
                placeholderTextColor="#64748B"
                value={searchInput}
                onChangeText={setSearchInput}
                onSubmitEditing={() => updateParam('q', searchInput.trim())}
              />
            </View>
            <TouchableOpacity onPress={() => updateParam('q', searchInput.trim())} style={[s.btn, s.btnSm]}>
              <Text style={[s.btnText, s.btnSmText]}>Buscar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => updateParam('ordem', sort === 'price_asc' ? 'price_desc' : 'price_asc')}>
              <Text style={{ color: C.muted, fontSize: 13 }}>
                {sort === 'price_asc' ? 'Menor preço ↑' : sort === 'price_desc' ? 'Maior preço ↓' : 'Ordenar: padrão'}
              </Text>
            </TouchableOpacity>
          </View>

          {(size || color) ? (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
              <Text style={s.mutedText}>Filtros:</Text>
              {size ? <Text style={{ color: C.blueLight }}>{size} </Text> : null}
              {color ? <Text style={{ color: C.blueLight }}>{color}</Text> : null}
              <TouchableOpacity onPress={() => {
                const next = new URLSearchParams(params);
                next.delete('tamanho');
                next.delete('cor');
                setParams(next);
              }}>
                <Text style={{ color: C.muted, textDecorationLine: 'underline' }}>limpar</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {error ? <EmptyView title="Erro ao carregar" text={error} /> : null}
          {loading ? <LoadingView label="Carregando produtos..." /> : products.length === 0 ? (
            <EmptyView title="Nenhum produto encontrado" text="Tente outra busca ou categoria." />
          ) : (
            <View nativeID="hs-product-grid" style={s.productGrid}>
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
