/**
 * Máscaras da prévia visual do cartão.
 *
 * Estas funções trabalham apenas no estado local do componente. Nenhum valor
 * produzido aqui é enviado à API ou salvo em armazenamento algum.
 */

function digitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

/** Agrupa os números em blocos de 4 para a prévia do cartão. */
export function mascaraNumeroCartao(valor: string): string {
  return digitos(valor).slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

/** Nome impresso: letras (incluindo acentos), espaços e até 40 caracteres. */
export function mascaraNomeCartao(valor: string): string {
  return valor.toUpperCase().replace(/[^A-ZÀ-ÿ\s]/g, '').slice(0, 40);
}

/** Validade MM/AA, inserindo a barra automaticamente. */
export function mascaraValidadeCartao(valor: string): string {
  const numeros = digitos(valor).slice(0, 4);
  return numeros.length <= 2 ? numeros : `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
}

/** CVV ilustrativo: 3 ou 4 dígitos. */
export function mascaraCvvCartao(valor: string): string {
  return digitos(valor).slice(0, 4);
}

export function dicaNumeroCartao(valor: string): string {
  const total = digitos(valor).length;
  return total > 0 && total < 16 ? 'A prévia aceita até 16 dígitos.' : '';
}

export function dicaValidadeCartao(valor: string): string {
  const numeros = digitos(valor);
  if (numeros.length !== 4) return '';
  const mes = Number(numeros.slice(0, 2));
  return mes >= 1 && mes <= 12 ? '' : 'Mês inválido. Use MM/AA.';
}

export function dicaCvvCartao(valor: string): string {
  const total = digitos(valor).length;
  return total > 0 && total < 3 ? 'O CVV ilustrativo tem 3 ou 4 dígitos.' : '';
}
