/** Data de nascimento exibida ao usuário sempre como DD/MM/AAAA (ex.: 05/09/2011). */

/** Aceita apenas dígitos e já insere as barras enquanto a pessoa digita. */
export function mascararDataBR(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

/** Só aceita DD/MM/AAAA com dia real, ano desde 1900 e sem data futura. */
export function dataBRValida(valor: string): boolean {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(valor)) return false;
  const [dia, mes, ano] = valor.split('/').map(Number);
  if (ano < 1900) return false;
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() + 1 !== mes || data.getDate() !== dia) return false;
  const hoje = new Date();
  return data <= new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
}

/** Converte DD/MM/AAAA para AAAA-MM-DD, formato usado pela API e pelo banco. */
export function dataBRParaISO(valor: string): string {
  if (!dataBRValida(valor)) return '';
  const [dia, mes, ano] = valor.split('/');
  return `${ano}-${mes}-${dia}`;
}

/** Converte AAAA-MM-DD vindo da API para DD/MM/AAAA. */
export function isoParaDataBR(valor: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return '';
  const [ano, mes, dia] = valor.split('-');
  const convertida = `${dia}/${mes}/${ano}`;
  return dataBRValida(convertida) ? convertida : '';
}
