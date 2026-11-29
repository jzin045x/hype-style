import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components';
import { redePorSlug } from '../social';
import { C, s } from '../theme';

const estilos = StyleSheet.create({
  pagina: {
    width: '100%' as never,
    paddingHorizontal: 56, paddingTop: 56, paddingBottom: 80,
  },
  voltar: { alignSelf: 'flex-start' as const, marginBottom: 22 },
  cartao: {
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
    borderRadius: 20, padding: 32, maxWidth: 1120, alignSelf: 'center' as const,
    width: '100%' as never,
  },
  faixa: { height: 6, borderRadius: 3, marginBottom: 26 },
  cabecalho: { flexDirection: 'row', flexWrap: 'wrap', gap: 28, alignItems: 'center' as const },
  perfilWrap: { width: 108, height: 108, marginRight: 4 },
  perfilImg: { width: 108, height: 108, borderRadius: 54 },
  logoWrap: {
    position: 'absolute' as const, right: -2, bottom: -2,
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#0B1220', borderWidth: 2, borderColor: '#0B1220',
    alignItems: 'center' as const, justifyContent: 'center' as const,
  },
  icone: { width: 22, height: 22 },
  dados: { flex: 1, minWidth: 260 },
  nome: { color: C.blueLight, fontSize: 15, fontWeight: '900' as const, letterSpacing: 2, textTransform: 'uppercase' as const },
  usuario: { color: C.white, fontSize: 34, fontWeight: '900' as const, marginTop: 6 },
  bio: { color: '#CBD5E1', fontSize: 16, lineHeight: 24, marginTop: 10, maxWidth: 620 },
  numeros: { flexDirection: 'row', flexWrap: 'wrap', gap: 34, marginTop: 26 },
  numeroValor: { color: C.white, fontSize: 24, fontWeight: '900' as const },
  numeroLabel: { color: C.muted, fontSize: 12, fontWeight: '700' as const, letterSpacing: 1.5, textTransform: 'uppercase' as const, marginTop: 2 },
  aviso: { color: C.muted, fontSize: 13, marginTop: 22, lineHeight: 20 },
  tituloPosts: { color: C.white, fontSize: 26, fontWeight: '900' as const, marginTop: 40, marginBottom: 18 },
  posts: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  post: {
    backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line,
    borderRadius: 12, overflow: 'hidden', width: 320, flexGrow: 1, flexBasis: 280,
  },
  postImg: { width: '100%' as never, aspectRatio: 1, resizeMode: 'cover' as const },
  postCorpo: { padding: 14 },
  postLegenda: { color: C.white, fontSize: 14, fontWeight: '700' },
  postCurtidas: { color: C.blueLight, fontSize: 12, fontWeight: '800' as const, marginTop: 6 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 36, alignSelf: 'center' as const },
});

export function RedeSocialScreen() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const rede = redePorSlug(slug);

  if (!rede) {
    return (
      <View style={estilos.pagina}>
        <View style={estilos.cartao}>
          <Text style={s.sectionTitle}>Perfil não encontrado</Text>
          <Text style={[s.sectionText, { marginTop: 10 }]}>Escolha uma rede na página “Sobre a loja”.</Text>
          <View style={{ marginTop: 24, alignSelf: 'flex-start' as const }}>
            <Button title="Voltar para Sobre a loja" onPress={() => navigate('/sobre')} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View nativeID="hs-redes-page" style={estilos.pagina}>
      <TouchableOpacity
        onPress={() => navigate('/sobre')}
        accessibilityLabel="Voltar para a página Sobre a loja"
        style={estilos.voltar}
      >
        <Text style={{ color: C.blueLight, fontSize: 15, fontWeight: '800' as const }}>← Sobre a loja</Text>
      </TouchableOpacity>

      <View nativeID="hs-redes-card" style={estilos.cartao}>
        <View style={[estilos.faixa, { backgroundColor: rede.cor }]} />
        <View nativeID="hs-redes-header" style={estilos.cabecalho}>
          <View style={estilos.perfilWrap}>
            <Image source={{ uri: rede.perfil }} style={estilos.perfilImg} resizeMode="cover" accessible={false} />
            <View style={estilos.logoWrap}>
              <Image source={{ uri: rede.icone }} style={estilos.icone} resizeMode="contain" accessible={false} />
            </View>
          </View>
          <View nativeID="hs-redes-dados" style={estilos.dados}>
            <Text style={estilos.nome}>{rede.nome} · perfil</Text>
            <Text nativeID="hs-redes-usuario" style={estilos.usuario}>{rede.usuario}</Text>
            <Text style={estilos.bio}>{rede.bio}</Text>
            <View style={estilos.numeros}>
              <View>
                <Text style={estilos.numeroValor}>{rede.destaque}</Text>
                <Text style={estilos.numeroLabel}>{rede.detalhe}</Text>
              </View>
              <View>
                <Text style={estilos.numeroValor}>128</Text>
                <Text style={estilos.numeroLabel}>publicações</Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={estilos.aviso}>
          Perfil interno da HYPE STYLE. As publicações abaixo usam fotos da nossa própria coleção.
        </Text>

        <Text style={estilos.tituloPosts}>Publicações</Text>
        <View nativeID="hs-redes-posts" style={estilos.posts}>
          {rede.posts.map((post, indice) => (
            <View key={post.imagem} style={estilos.post}>
              <Image
                source={{ uri: post.imagem }}
                style={estilos.postImg}
                resizeMode="cover"
                accessibilityLabel={`Publicação ilustrativa ${indice + 1}: ${post.legenda}`}
              />
              <View style={estilos.postCorpo}>
                <Text style={estilos.postLegenda}>{post.legenda}</Text>
                <Text style={estilos.postCurtidas}>♥ {post.curtidas} curtidas</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View nativeID="hs-redes-acoes" style={estilos.acoes}>
        <Button title="Voltar para Sobre a loja" variant="outline" onPress={() => navigate('/sobre')} />
        <Button title="Ver a coleção" onPress={() => navigate('/catalogo')} />
      </View>
    </View>
  );
}
