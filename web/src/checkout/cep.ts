import type { ViaCepResult } from './types';

export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

export function mascaraCep(valor: string): string {
  const digitos = somenteDigitos(valor).slice(0, 8);
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
}

/** Consulta real ao ViaCEP. Nunca inventa endereço: em falha, o campo fica manual. */
export async function consultarCep(cep: string, sinalExterno?: AbortSignal): Promise<ViaCepResult> {
  const digitos = somenteDigitos(cep);
  if (digitos.length !== 8) throw new Error('Informe os 8 dígitos do CEP.');

  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 5000);
  const abortar = () => controle.abort();
  if (sinalExterno) {
    if (sinalExterno.aborted) controle.abort();
    else sinalExterno.addEventListener('abort', abortar, { once: true });
  }

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { signal: controle.signal });
    if (!resposta.ok) throw new Error('Não foi possível consultar o CEP agora. Preencha o endereço manualmente.');
    const dados = (await resposta.json()) as {
      erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string;
    };
    if (dados.erro) throw new Error('CEP não encontrado. Preencha o endereço manualmente.');
    return {
      street: dados.logradouro ?? '',
      neighborhood: dados.bairro ?? '',
      city: dados.localidade ?? '',
      state: dados.uf ?? '',
    };
  } catch (erro) {
    if (controle.signal.aborted && !sinalExterno?.aborted) {
      throw new Error('A consulta do CEP demorou demais. Preencha o endereço manualmente.');
    }
    throw erro;
  } finally {
    clearTimeout(tempo);
    if (sinalExterno) sinalExterno.removeEventListener('abort', abortar);
  }
}
