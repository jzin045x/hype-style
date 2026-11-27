import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { ck } from './styles';

const TIPOS_ACEITOS = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const LIMITE_BYTES = 1_500_000;

/**
 * Anexo obrigatório da carteirinha para o desconto de doador.
 * O arquivo vira data URL e é validado novamente no servidor (tipo real e tamanho).
 */
export function DonorProof({
  nome, erro, onSelecionar, onErro, onRemover,
}: {
  nome: string;
  erro: string;
  onSelecionar: (proof: string, fileName: string) => void;
  onErro: (mensagem: string) => void;
  onRemover: () => void;
}) {
  const [lendo, setLendo] = useState(false);

  async function selecionar(lista: FileList | null): Promise<void> {
    const arquivo = lista?.[0];
    if (!arquivo) return;
    if (!TIPOS_ACEITOS.includes(arquivo.type)) {
      onErro('Use uma foto PNG, JPG, WebP ou um PDF da carteirinha.');
      return;
    }
    if (arquivo.size > LIMITE_BYTES) {
      onErro('O comprovante precisa ter até 1,5 MB.');
      return;
    }
    setLendo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(String(leitor.result ?? ''));
        leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
        leitor.readAsDataURL(arquivo);
      });
      if (!dataUrl.startsWith('data:')) throw new Error('Arquivo inválido.');
      onSelecionar(dataUrl, arquivo.name);
    } catch (e) {
      onErro((e as Error).message);
    } finally {
      setLendo(false);
    }
  }

  return (
    <View style={{ marginTop: 14 }}>
      <Text style={ck.cardTitulo}>Comprovante da carteirinha</Text>
      <Text nativeID="hs-comprovante-dica" style={ck.cardDica}>
        Anexe a foto ou o PDF da carteirinha. Sem esse anexo o desconto de doador não é aplicado.
      </Text>
      <input
        id="hs-comprovante-doador"
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        aria-label="Anexar comprovante da carteirinha de doador"
        aria-describedby="hs-comprovante-dica"
        disabled={lendo}
        onChange={(evento) => void selecionar(evento.target.files)}
        style={{
          width: '100%', marginTop: 10, padding: 10, borderRadius: 10,
          border: '1px solid #1E3A8A', background: '#050505', color: '#FFFFFF', fontSize: 12,
        }}
      />
      <Text style={[ck.cardDica, { marginTop: 6 }]}>PNG, JPG, WebP ou PDF até 1,5 MB.</Text>
      {nome ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <Text style={{ color: '#86EFAC', fontSize: 12, flex: 1 }} aria-live="polite">Anexado: {nome}</Text>
          <TouchableOpacity testID="hs-remover-comprovante" accessibilityRole="button" onPress={onRemover}>
            <Text style={{ color: '#FCA5A5', fontSize: 12, textDecorationLine: 'underline' }}>Remover</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {lendo ? <Text role="status" style={ck.aviso}>Lendo o comprovante…</Text> : null}
      {erro ? <Text role="alert" style={[ck.erro, { marginTop: 8 }]}>{erro}</Text> : null}
    </View>
  );
}
