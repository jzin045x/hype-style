/** Código da simulação acadêmica; não existe no banco de cupons. */
export const CUPOM_CARIDADE_DEMO = 'CARIDADE';

interface EstadoDoador {
  usarDoador: boolean;
  carteirinha: string;
  comprovante: string;
}

/** Condições liberadas na demonstração: qualquer número e qualquer imagem servem. */
export function itensFaltantesDemo({ usarDoador, carteirinha, comprovante }: EstadoDoador): string[] {
  const faltantes: string[] = [];
  if (!usarDoador) faltantes.push('Selecione a opção de doador.');
  if (!carteirinha.trim()) faltantes.push('Preencha o número da carteirinha.');
  if (!comprovante) faltantes.push('Anexe uma imagem de comprovante.');
  return faltantes;
}

/** No checkout real a validação atual permanece; no demo basta preencher os três campos. */
export function dadosDoadorCompletos({
  modoDemonstracao, isDonor, usarDoador, carteirinha, comprovante,
}: EstadoDoador & { modoDemonstracao: boolean; isDonor: boolean }): boolean {
  if (modoDemonstracao) {
    return itensFaltantesDemo({ usarDoador, carteirinha, comprovante }).length === 0;
  }
  return Boolean(isDonor && usarDoador && carteirinha.trim().length >= 4 && comprovante);
}
