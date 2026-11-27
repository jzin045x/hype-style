import type { NextFunction, Request, Response } from 'express';

interface Opcoes {
  nome: string;
  janelaMs: number;
  max: number;
}

const tentativas = new Map<string, number[]>();

/**
 * Limite simples em memória para rotas de autenticação. Não substitui um
 * limite distribuído, mas barra brute force e abuso de recuperação de senha
 * sem introduzir dependências no projeto.
 */
export function limitar({ nome, janelaMs, max }: Opcoes) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'desconhecido';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const chave = `${nome}:${ip}:${email}`;
    const agora = Date.now();
    const recentes = (tentativas.get(chave) ?? []).filter((instante) => agora - instante < janelaMs);

    if (tentativas.size > 5000) {
      for (const [outraChave, historico] of tentativas) {
        if (!historico.some((instante) => agora - instante < janelaMs)) tentativas.delete(outraChave);
      }
    }

    if (recentes.length >= max) {
      const restante = Math.ceil((recentes[0] + janelaMs - agora) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, restante)));
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
      return;
    }

    recentes.push(agora);
    tentativas.set(chave, recentes);
    next();
  };
}
