import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import { api, imageUrl, priceLabel, type Product as ProductType } from '../api';
import { Button, EmptyView, LoadingView, ProductCard, ProductImage, QtyStepper } from '../components';
import { useAuth } from '../auth';
import { useCart } from '../cart';
import { useToast } from '../toast';
import { useSiteConfig } from '../site-config';
import { C, s } from '../theme';
import { DIRECT_PARAM, guardarCompraDireta } from '../checkout/direct';

const precoDe = (p: ProductType) => Number(p.effective_price ?? p.price);

/** Destaque da compra direta: preto, azul elétrico e brilho discreto. */
const estiloCompraDireta = StyleSheet.create({
  botao: {
    backgroundColor: '#050505', borderWidth: 1, borderColor: C.blue, borderRadius: 12,
    paddingVertical: 15, paddingHorizontal: 26,
    shadowColor: '#2563EB', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.45, shadowRadius: 14,
    elevation: 6,
  },
  texto: { color: C.blueLight, fontSize: 13, fontWeight: '900', letterSpacing: 1.4, textTransform: 'uppercase' },
});

export function ProductScreen() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { add } = useCart();
  const { show } = useToast();
  const { config } = useSiteConfig();
  const features: any = config.features ?? {};
  const [product, setProduct] = useState<ProductType | null>(null);
  const [related, setRelated] = useState<ProductType[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');
  const [favorito, setFavorito] = useState(false);
  const [tamanho, setTamanho] = useState('');
  const [cor, setCor] = useState('');
  const [erroCompra, setErroCompra] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.product(slug)
      .then(async (data) => {
        if (!active) return;
        setProduct(data);
        setActiveImage('');
        setTamanho('');
        setCor('');
        setErroCompra('');
        if (user) {
          api.wishlist()
            .then((itens) => { if (active) setFavorito(itens.some((item) => item.id === data.id)); })
            .catch(() => undefined);
        }
        const all = await api.products({ category: data.category_slug ?? undefined }).catch(() => []);
        if (active) setRelated(all.filter((item) => item.id !== data.id).slice(0, 4));
      })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, user?.id]);

  async function toggleFavorito() {
    if (!product) return;
    if (!user) {
      show('Entre na sua conta para salvar favoritos.', true);
      navigate('/login');
      return;
    }
    try {
      if (favorito) await api.removeFavorite(product.id);
      else await api.addFavorite(product.id);
      setFavorito(!favorito);
      window.dispatchEvent(new Event('hypestyle:wishlist'));
      show(favorito ? 'Removido dos favoritos.' : 'Salvo nos favoritos ❤');
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  async function addToCart() {
    if (!product) return;
    if (precoDe(product) <= 0) {
      show('Preço a definir. Este produto ainda não pode ser comprado.', true);
      return;
    }
    if (!user) {
      show('Entre na sua conta para adicionar ao carrinho.', true);
      navigate('/login');
      return;
    }
    try {
      await add(product.id, quantity);
      show(`${quantity}x ${product.name} adicionado ao carrinho.`);
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  /** Compra direta: leva só este produto ao checkout e não chama add() do carrinho. */
  function buyNow() {
    if (!product) return;
    const opcoes = (product.sizes ?? '').split(',').map((parte) => parte.trim()).filter(Boolean);
    const problemas: string[] = [];
    if (precoDe(product) <= 0) problemas.push('Preço a definir. Este produto ainda não pode ser comprado.');
    if (product.stock <= 0) problemas.push('Produto esgotado.');
    if (opcoes.length > 0 && !tamanho) problemas.push(`Escolha o tamanho antes de continuar: ${opcoes.join(', ')}.`);
    if (!Number.isInteger(quantity) || quantity < 1) problemas.push('Informe uma quantidade válida.');
    else if (quantity > product.stock) problemas.push(`Estoque disponível: ${product.stock} unidade(s).`);

    if (problemas.length > 0) {
      setErroCompra(problemas.join(' '));
      show(problemas[0], true);
      return;
    }
    setErroCompra('');
    const itens = [{
      productId: product.id,
      quantity,
      size: tamanho,
      name: product.name,
      slug: product.slug,
      price: precoDe(product),
      imageUrl: product.image_url,
    }];
    const token = guardarCompraDireta(itens);
    const destino = `/checkout?${DIRECT_PARAM}=${encodeURIComponent(token)}`;
    if (!user) {
      show('Entre na sua conta para finalizar a compra.', true);
      navigate(`/login?redirect=${encodeURIComponent(destino)}`);
      return;
    }
    navigate(destino, { state: { itensDiretos: itens } });
  }

  if (loading) return <View style={[s.container, { paddingVertical: 60 }]}><LoadingView label="Carregando produto..." /></View>;
  if (error || !product) return <View style={[s.container, { paddingVertical: 60 }]}><EmptyView title="Produto não encontrado" text={error || 'Este produto não está disponível.'} /></View>;

  const tamanhos = (product.sizes ?? '').split(',').map((parte) => parte.trim()).filter(Boolean);
  const cores = (product.colors ?? '').split(',').map((parte) => parte.trim()).filter(Boolean);
  const buyable = precoDe(product) > 0 && product.stock > 0;
  const buttonTitle = precoDe(product) <= 0
    ? 'Preço a definir'
    : product.stock > 0 ? 'Adicionar ao carrinho' : 'Esgotado';

  return (
    <View>
      <View style={[s.container, { paddingTop: 40, paddingBottom: 60 }]}>
        <Text style={{ color: C.muted, fontSize: 12, marginBottom: 24 }}>Início / Catálogo / {product.name}</Text>
        <View nativeID="hs-produto-layout" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 40 }}>
          <View style={{ flex: 1, minWidth: 300 }}>
            <ProductImage uri={imageUrl(activeImage || product.image_url)} style={s.detailImage} />
            {product.images && product.images.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                {product.images.map((image) => (
                  <TouchableOpacity key={image.id} onPress={() => setActiveImage(image.image_url)}>
                    <Image
                      source={{ uri: imageUrl(image.image_url) }}
                      style={{ width: 64, height: 64, borderRadius: 6, borderWidth: activeImage === image.image_url ? 2 : 1, borderColor: activeImage === image.image_url ? C.blue : C.line }}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ flex: 1, minWidth: 300 }}>
            <Text style={s.eyebrow}>{product.category_name}</Text>
            <Text style={s.detailTitle}>{product.name}</Text>
            <TouchableOpacity nativeID="hs-produto-favorito" onPress={() => void toggleFavorito()} style={{ alignSelf: 'flex-start', marginTop: 10 }}>
              <Text style={{ color: favorito ? '#F472B6' : C.muted, fontSize: 22 }}>{favorito ? '❤' : '♡'}</Text>
            </TouchableOpacity>
            {product.badge ? (
              <View style={{ marginTop: 16, alignSelf: 'flex-start', backgroundColor: C.blue, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 12 }}>
                <Text style={s.badgeText}>{product.badge}</Text>
              </View>
            ) : null}
            {product.brand ? <Text style={{ color: C.muted, fontSize: 13, marginTop: 8 }}>{product.brand}</Text> : null}
            <Text style={s.priceBlue}>{priceLabel(precoDe(product))}</Text>
            <Text style={s.detailDescription}>{product.description || 'Descrição a definir.'}</Text>
            <View style={s.detailMeta}>
              <View style={s.metaPill}><Text style={s.metaText}>Frete para todo o Brasil</Text></View>
              <View style={s.metaPill}><Text style={s.metaText}>Compra segura</Text></View>
              <View style={s.metaPill}><Text style={s.metaText}>Estilo HYPE STYLE</Text></View>
            </View>
            {tamanhos.length > 0 ? (
              <View style={{ marginTop: 24 }}>
                <Text style={s.label}>Tamanho</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {tamanhos.map((opcao) => (
                    <TouchableOpacity key={opcao} onPress={() => { setTamanho(opcao); setErroCompra(''); }}
                      style={{ borderWidth: 1, borderColor: tamanho === opcao ? C.blue : C.line, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 14 }}>
                      <Text style={{ color: tamanho === opcao ? C.blueLight : C.muted, fontSize: 12, fontWeight: '700' }}>{opcao}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
            {cores.length > 0 ? (
              <View style={{ marginTop: 20 }}>
                <Text style={s.label}>Cor</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {cores.map((opcao) => (
                    <TouchableOpacity key={opcao} onPress={() => setCor(opcao)}
                      style={{ borderWidth: 1, borderColor: cor === opcao ? C.blue : C.line, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 14 }}>
                      <Text style={{ color: cor === opcao ? C.blueLight : C.muted, fontSize: 12, fontWeight: '700' }}>{opcao}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
            <View style={{ marginTop: 32 }}>
              <Text style={s.label}>Quantidade</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                <QtyStepper value={quantity} onChange={setQuantity} max={Math.max(1, product.stock)} />
                <Text style={s.stockNote}>{product.stock > 0 ? `${product.stock} unidade(s) em estoque` : 'Estoque a definir'}</Text>
              </View>
            </View>
            {erroCompra ? <Text role="alert" style={{ marginTop: 20, color: '#FCA5A5', fontSize: 13, lineHeight: 20 }}>{erroCompra}</Text> : null}
            <View style={{ marginTop: 26, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {features.cart !== false ? <Button title={buttonTitle} onPress={() => void addToCart()} disabled={!buyable} /> : null}
              {features.cart !== false ? (
                <Button
                  title="Comprar agora"
                  onPress={buyNow}
                  disabled={!buyable}
                  style={estiloCompraDireta.botao}
                  textStyle={estiloCompraDireta.texto}
                />
              ) : null}
              <Button title="Continuar comprando" variant="outline" onPress={() => navigate('/catalogo')} />
            </View>
            {features.cart !== false ? (
              <Text style={{ marginTop: 10, color: C.muted, fontSize: 12 }}>
                Comprar agora leva somente este item ao checkout, sem mexer no seu carrinho.
              </Text>
            ) : (
              <Text style={{ marginTop: 10, color: C.muted, fontSize: 12 }}>
                O carrinho está temporariamente indisponível.
              </Text>
            )}
          </View>
        </View>
      </View>

      {related.length > 0 ? (
        <View style={[s.container, s.section, { borderTopWidth: 1, borderTopColor: C.line }]}>
          <Text style={[s.sectionTitle, { fontSize: 28, marginBottom: 24 }]}>Você também pode gostar</Text>
          <View style={s.productGrid}>
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </View>
        </View>
      ) : null}
    </View>
  );
}
