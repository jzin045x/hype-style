// Regras de data dos temas comemorativos da HYPE STYLE.
// Arquivo puro (sem React): fácil de testar e de ajustar.

export type ThemeName =
  | 'normal'
  | 'ano-novo'
  | 'carnaval'
  | 'filho'
  | 'pascoa'
  | 'maes'
  | 'namorados'
  | 'festa-junina'
  | 'pais'
  | 'setembro'
  | 'filhos'
  | 'criancas'
  | 'hallowen'
  | 'natal';

export interface AgendaTema {
  tema: ThemeName;
  ocasiao: string;
}

const chave = (data: Date): number =>
  data.getFullYear() * 10000 + (data.getMonth() + 1) * 100 + data.getDate();

const somarDias = (data: Date, dias: number): Date =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias);

// Algoritmo de computus (calendário gregoriano).
export function domingoDePascoa(ano: number): Date {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

// mes = 0..11 (maio = 4, agosto = 7)
function segundoDomingo(ano: number, mes: number): Date {
  const primeiroDia = new Date(ano, mes, 1).getDay();
  const dia = 1 + ((7 - primeiroDia) % 7) + 7;
  return new Date(ano, mes, dia);
}

/** Retorna o tema da data, ou null quando não há ocasião. */
export function temaParaData(data: Date): AgendaTema | null {
  const ano = data.getFullYear();
  const mes = data.getMonth();
  const dia = data.getDate();
  const hoje = chave(data);
  const entre = (inicio: Date, fim: Date) => hoje >= chave(inicio) && hoje <= chave(fim);
  const mesmoDia = (alvo: Date) => alvo.getMonth() === mes && alvo.getDate() === dia;

  // Ano Novo (31/12 e 01/01) vem primeiro para não colidir com Natal.
  if ((mes === 11 && dia === 31) || (mes === 0 && dia === 1)) {
    return { tema: 'ano-novo', ocasiao: 'Ano Novo' };
  }

  const pascoa = domingoDePascoa(ano);
  // Carnaval: sexta anterior até a terça de Carnaval (Quaresma começa na quarta).
  if (entre(somarDias(pascoa, -51), somarDias(pascoa, -47))) {
    return { tema: 'carnaval', ocasiao: 'Carnaval' };
  }
  if (mesmoDia(pascoa)) return { tema: 'pascoa', ocasiao: 'Páscoa' };

  if (mes === 3 && dia === 5) return { tema: 'filho', ocasiao: 'Dia do Filho' };

  if (mesmoDia(segundoDomingo(ano, 4))) {
    return { tema: 'maes', ocasiao: 'Dia das Mães' };
  }

  if (mes === 5 && dia === 12) {
    return { tema: 'namorados', ocasiao: 'Dia dos Namorados' };
  }
  if (mes === 5) return { tema: 'festa-junina', ocasiao: 'Festa Junina' };

  if (mesmoDia(segundoDomingo(ano, 7))) {
    return { tema: 'pais', ocasiao: 'Dia dos Pais' };
  }

  // Dia dos Filhos (23/09) antes de Setembro Amarelo.
  if (mes === 8 && dia === 23) return { tema: 'filhos', ocasiao: 'Dia dos Filhos' };
  if (mes === 8) return { tema: 'setembro', ocasiao: 'Setembro Amarelo' };

  if (mes === 9 && dia === 12) return { tema: 'criancas', ocasiao: 'Dia das Crianças' };
  if (mes === 9 && dia === 31) return { tema: 'hallowen', ocasiao: 'Halloween' };

  if (mes === 11 && dia <= 25) return { tema: 'natal', ocasiao: 'Natal' };

  return null;
}
