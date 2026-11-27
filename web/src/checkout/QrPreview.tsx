import { StyleSheet, View } from 'react-native';

/**
 * QR Code puramente decorativo: um padrão fixo, gerado sem rede e sem qualquer
 * dado de cobrança. Serve apenas para mostrar onde o QR real apareceria.
 */
const TAMANHO = 15;
const LADO = 8;
const MARGEM = 6;

function localizador(x: number, y: number): boolean {
  const borda = x === 0 || y === 0 || x === 6 || y === 6;
  const centro = x >= 2 && x <= 4 && y >= 2 && y <= 4;
  return borda || centro;
}

function escuro(x: number, y: number): boolean {
  if (x === 7 || y === 7) return false;
  if (x < 7 && y < 7) return localizador(x, y);
  if (x >= 8 && y < 7) return localizador(x - 8, y);
  if (x < 7 && y >= 8) return localizador(x, y - 8);
  return (x * 13 + y * 7 + x * y) % 4 < 2;
}

interface Quadrado {
  key: string;
  left: number;
  top: number;
}

const QUADRADOS: Quadrado[] = Array.from({ length: TAMANHO * TAMANHO }, (_, indice) => {
  const x = indice % TAMANHO;
  const y = Math.floor(indice / TAMANHO);
  return escuro(x, y)
    ? { key: `${x}-${y}`, left: MARGEM + x * LADO, top: MARGEM + y * LADO }
    : null;
}).filter((item): item is Quadrado => item !== null);

const estilos = StyleSheet.create({
  moldura: {
    width: MARGEM * 2 + TAMANHO * LADO,
    height: MARGEM * 2 + TAMANHO * LADO,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    flexShrink: 0,
  },
  quadrado: {
    position: 'absolute',
    width: LADO,
    height: LADO,
    backgroundColor: '#050505',
  },
});

export function QrPreview() {
  return (
    <View
      testID="hs-pix-qr-ilustrativo"
      accessibilityLabel="QR Code ilustrativo. Nenhuma cobrança foi criada."
      style={estilos.moldura}
    >
      {QUADRADOS.map((quadrado) => (
        <View key={quadrado.key} style={[estilos.quadrado, { left: quadrado.left, top: quadrado.top }]} />
      ))}
    </View>
  );
}
