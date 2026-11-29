import { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { api, imageUrl, money, type WishlistItem } from '../api';
import { Button, EmptyView, LoadingView, ProductImage } from '../components';
import { useAuth } from '../auth';
import { useCart } from '../cart';
import { useToast } from '../toast';
import { C, s } from '../theme';

export function WishlistScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { add } = useCart();
  const { show } = useToast();
  const [itens, setItens] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  async function carregar() {
    setErro('');
    try {
      setItens(await api.wishlist());
    } catch (err) {
      setItens([]);
      setErro((err as Error).message || 'Não foi possível carregar os favoritos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (user) void carregar(); else setLoading(false); }, [user]);

  async function remover(id: number) {
    try {
      await api.removeFavorite(id);
      await carregar();
      window.dispatchEvent(new Event('hypestyle:wishlist'));
      show('Removido dos favoritos.');
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  if (!user) {
    return <View style={[s.container, s.authWrap]}><EmptyView title="Entre para ver seus favoritos" text="Faça login para guardar as peças que você amou." action={<Button title="Ir para login" onPress={() => navigate('/login?redirect=/favoritos')} />} /></View>;
  }
  if (loading) return <View style={[s.container, { paddingVertical: 60 }]}><LoadingView /></View>;
  if (erro) {
    return <View style={[s.container, s.authWrap]}><EmptyView title="Erro ao carregar favoritos" text={erro} action={<Button title="Tentar novamente" onPress={() => { setLoading(true); void carregar(); }} />} /></View>;
  }
  if (!itens.length) {
    return <View style={[s.container, s.authWrap]}><EmptyView title="Nenhum favorito ainda" text="Toque no coração de um produto para deixá-lo aqui." action={<Button title="Explorar catálogo" onPress={() => navigate('/catalogo')} />} /></View>;
  }

  return (
    <View style={[s.container, { paddingTop: 50, paddingBottom: 60 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Favoritos</Text>
      <Text style={s.pageTitle}>Amei</Text>
      <Text style={s.pageText}>{itens.length} peça(s) salva(s) para comprar depois.</Text>
      <View style={{ marginTop: 24, flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {itens.map((item) => (
          <View key={item.id} style={[s.productCard, { width: 240 }]}>
            <TouchableOpacity onPress={() => navigate(`/produto/${item.slug}`)}>
              <ProductImage uri={imageUrl(item.image_url)} style={s.productImage} />
            </TouchableOpacity>
            <View style={s.productBody}>
              <Text style={s.productCategory}>{item.category_name ?? 'HYPE STYLE'}</Text>
              <Text style={s.productName}>{item.name}</Text>
              <Text style={s.price}>{money(Number(item.price))}</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                <Button title="Adicionar" small onPress={() => void add(item.id, 1).then(() => show('Adicionado ao carrinho.')).catch((err: Error) => show(err.message, true))} />
                <Button title="Remover" small variant="outline" onPress={() => void remover(item.id)} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
