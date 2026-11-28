import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components';
import { useContent } from '../content';
import { redes } from '../social';
import { C, s } from '../theme';

const estilos = StyleSheet.create({
  pagina: {
    width: '100%' as never,
    paddingHorizontal: 56, paddingTop: 80, paddingBottom: 80,
  },
  redes: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 48, marginTop: 56,
    alignSelf: 'center' as const, width: '100%' as never, maxWidth: 1120,
    justifyContent: 'center' as const,
  },
  rede: { flex: 1, minWidth: 280 },
  perfilWrap: { width: 76, height: 76, marginBottom: 14 },
  perfilImg: { width: 76, height: 76, borderRadius: 38 },
  logoWrap: {
    position: 'absolute' as const, right: -4, bottom: -4,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#0B1220', borderWidth: 2, borderColor: '#0B1220',
    alignItems: 'center' as const, justifyContent: 'center' as const,
  },
  icone: { width: 20, height: 20 },
  nome: {
    color: C.blueLight, fontSize: 16, fontWeight: '900' as const,
    letterSpacing: 2, textTransform: 'uppercase' as const,
  },
  descricao: {
    color: C.white, fontSize: 18, fontWeight: '700' as const,
    lineHeight: 26, marginTop: 14, maxWidth: 320,
  },
  destaque: { color: C.white, fontSize: 24, fontWeight: '900' as const, marginTop: 18 },
  detalhe: { color: C.muted, fontSize: 16, fontWeight: '700' as const, marginTop: 2 },
  abrir: { color: C.blueLight, fontSize: 13, fontWeight: '800' as const, marginTop: 14, textDecorationLine: 'underline' as const },
  acao: { alignItems: 'center' as const, marginTop: 56 },
});

export function AboutScreen() {
  const navigate = useNavigate();
  const { text } = useContent();
  return (
    <View style={estilos.pagina}>
      <Text style={s.eyebrow}>HYPE STYLE / Sobre</Text>
      <Text style={s.pageTitle}>Sobre a loja</Text>
      <Text style={[s.pageText, { maxWidth: 1120, lineHeight: 26, marginTop: 12, fontSize: 16 }]}>
        {text('sobre.texto')}
      </Text>
      <View nativeID="hs-sobre-banner" style={[s.banner, { marginTop: 30 }]}>
        <View>
          <Text style={[s.sectionTitle, { fontSize: 28 }]}>Fale com a gente</Text>
          <Text style={[s.sectionText, { marginTop: 10 }]}>{text('sobre.contatoTexto')}</Text>
        </View>
      </View>
      <View style={estilos.redes}>
        {redes.map((rede) => (
          <TouchableOpacity
            key={rede.nome}
            onPress={() => navigate(`/redes/${rede.slug}`)}
            accessibilityLabel={`${rede.nome}: ${rede.descricao} ${rede.destaque} ${rede.detalhe}. Abrir perfil`}
            style={estilos.rede}
          >
            <View style={estilos.perfilWrap}>
              <Image
                source={{ uri: rede.perfil }}
                style={estilos.perfilImg}
                resizeMode="cover"
                accessible={false}
              />
              <View style={estilos.logoWrap}>
                <Image
                  source={{ uri: rede.icone }}
                  style={estilos.icone}
                  resizeMode="contain"
                  accessible={false}
                />
              </View>
            </View>
            <Text style={estilos.nome}>{rede.nome}</Text>
            <Text style={estilos.descricao}>{rede.descricao}</Text>
            <Text style={estilos.destaque}>{rede.destaque}</Text>
            <Text style={estilos.detalhe}>{rede.detalhe}</Text>
            <Text style={estilos.abrir}>Abrir perfil →</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={estilos.acao}>
        <Button title="Ver a coleção" onPress={() => navigate('/catalogo')} />
      </View>
    </View>
  );
}
