import { Text, View } from 'react-native';
import { C, s } from '../theme';

/**
 * Apresentação visual do HYPE FIND (TCC / integração futura).
 * Os componentes funcionais de busca/histórico/catálogo permanecem preservados
 * no backend e nas APIs; esta tela foi reformulada para apresentação da visão.
 */
export function HypeFindScreen() {
  return (
    <View style={{ backgroundColor: C.black, paddingBottom: 70 }}>
      <View style={[s.container, s.pageHead]}>
        <Text style={s.eyebrow}>PROJETO EM DESENVOLVIMENTO • INTEGRAÇÃO FUTURA</Text>
        <Text style={s.pageTitle}>HYPE FIND</Text>
        <Text style={[s.pageText, { maxWidth: 820 }]}>
          NOSSA FERRAMENTA DE DESCOBERTA DE MODA
        </Text>
      </View>

      <View style={[s.container, { paddingTop: 24, gap: 24 }]}>
        <View
          style={{
            borderWidth: 1,
            borderColor: 'rgba(96,165,250,0.28)',
            backgroundColor: 'rgba(37,99,235,0.08)',
            borderRadius: 22,
            padding: 28,
            gap: 16,
          }}
        >
          <Text
            style={{
              color: C.white,
              fontSize: 18,
              lineHeight: 30,
              fontWeight: '500',
            }}
          >
            O HYPE FIND é uma ferramenta desenvolvida pela nossa equipe como parte deste TCC. Nossa proposta é ampliar as possibilidades de descoberta de moda, permitindo que os usuários encontrem marcas, explorem produtos e construam seus próprios catálogos personalizados.
          </Text>
          <Text
            style={{
              color: '#DBEAFE',
              fontSize: 18,
              lineHeight: 30,
              fontWeight: '500',
            }}
          >
            Planejamos integrar essa tecnologia à HYPE STYLE futuramente, criando uma experiência de descoberta que vai muito além de uma loja virtual tradicional.
          </Text>
        </View>

        <View style={{ gap: 14, alignItems: 'center' }}>
          <Text
            style={{
              color: '#93C5FD',
              fontSize: 12,
              fontWeight: '800',
              letterSpacing: 2,
              textTransform: 'uppercase',
              textAlign: 'center',
            }}
          >
            COMO O HYPE FIND PRETENDE FUNCIONAR
          </Text>

          <View
            style={{
              width: '100%',
              borderWidth: 1,
              borderColor: 'rgba(96,165,250,0.35)',
              backgroundColor: 'rgba(2,6,23,0.72)',
              borderRadius: 24,
              padding: 16,
              alignItems: 'center',
              shadowColor: '#3B82F6',
              shadowOpacity: 0.18,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 8 },
            }}
          >
            <img
              src="/hype-find/hype-find-visao.png"
              alt="Ilustração conceitual do HYPE FIND mostrando a visão futura de descoberta de moda, marcas e catálogos personalizados"
              style={{
                display: 'block',
                width: '100%',
                maxWidth: 1120,
                height: 'auto',
                borderRadius: 16,
                objectFit: 'contain',
              }}
            />
          </View>

          <Text
            style={{
              color: C.muted,
              fontSize: 14,
              lineHeight: 22,
              textAlign: 'center',
              fontStyle: 'italic',
            }}
          >
            Uma visão do futuro da descoberta de moda.
          </Text>
        </View>

        <View
          style={{
            alignItems: 'center',
            paddingTop: 8,
          }}
        >
          <View
            style={{
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.14)',
              backgroundColor: 'rgba(255,255,255,0.03)',
              borderRadius: 999,
              paddingVertical: 10,
              paddingHorizontal: 18,
            }}
          >
            <Text
              style={{
                color: '#BFDBFE',
                fontSize: 11,
                fontWeight: '800',
                letterSpacing: 1.8,
                textTransform: 'uppercase',
                textAlign: 'center',
              }}
            >
              PROJETO EM DESENVOLVIMENTO • INTEGRAÇÃO FUTURA
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
