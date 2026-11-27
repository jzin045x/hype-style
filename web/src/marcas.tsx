import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';

type Marca = {
  nome: string;
  logo: string;
};

// RNW repassa aria-hidden, mas os types do projeto não declaram essa prop.
const setaDecorativa: Record<string, unknown> = { testID: 'hs-marca-seta', 'aria-hidden': true };

// Mesma ordem usada no catálogo, preservando os destinos já existentes.
// Mesma ordem usada no catálogo, preservando os destinos j? existentes.
const MARCAS: Marca[] = [
  { nome: 'Nike', logo: '/logos/nike.svg' },
  { nome: 'Adidas', logo: '/logos/adidas-symbol.svg' },
  { nome: 'Puma', logo: '/logos/puma-symbol.svg' },
  { nome: 'Oakley', logo: '/logos/oakley.svg' },
  { nome: 'Lacoste', logo: '/logos/lacoste-symbol.svg' },
  { nome: 'Gucci', logo: '/logos/gucci-symbol.svg' },
  { nome: 'Prada', logo: '/logos/prada.svg' },
  { nome: 'Versace', logo: '/logos/versace.svg' },
  { nome: 'HYPE STYLE', logo: '/logo-oficial-transparente.png' },
];

function normalizarNomeMarca(nome: string): string {
  return nome.trim().toLowerCase().replace(/\s+/g, ' ');
}

function deduplicarMarcas(marcas: Marca[]): Marca[] {
  const vistas = new Set<string>();
  return marcas.filter((marca) => {
    const chave = normalizarNomeMarca(marca.nome);
    if (!chave || vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

export function MarcasSection() {
  const navigate = useNavigate();
  const marcas = deduplicarMarcas(MARCAS);

  return (
    <View nativeID="hs-marcas">
      {/* Lobo enviado pelo usuário, exclusivo desta seção e atrás dos cartões. */}
      <View nativeID="hs-marcas-lobo" pointerEvents="none" />

      <View nativeID="hs-marcas-cabecalho" style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View nativeID="hs-marcas-barra" />
        <Text nativeID="hs-marcas-titulo">MARCAS</Text>
      </View>

      <View nativeID="hs-marcas-grade" style={{ width: '100%' }}>
        {marcas.map((marca) => (
          <TouchableOpacity
            key={marca.nome}
            testID="hs-marca-card"
            accessibilityRole="link"
            accessibilityLabel={`Ver produtos da marca ${marca.nome}`}
            activeOpacity={0.9}
            onPress={() => navigate(`/catalogo?marca=${encodeURIComponent(marca.nome)}`)}
          >
            <View testID="hs-marca-conteudo" style={{ alignItems: 'center', justifyContent: 'center' }}>
              <View
                testID="hs-marca-logo"
                style={{
                  width: 120,
                  height: 51.2,
                  backgroundImage: `url("${marca.logo}")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                  backgroundSize: 'contain',
                } as never}
              />
              <Text testID="hs-marca-nome">{marca.nome}</Text>
            </View>
            {/* Seta decorativa: o nome do link já descreve a marca. */}
            <Text {...setaDecorativa}>→</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
