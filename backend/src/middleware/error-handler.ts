import type { NextFunction, Request, Response } from 'express';

export function tratarErro(
  erro: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const bruto = typeof erro === 'object' && erro !== null && 'status' in erro
    ? Number((erro as { status?: number }).status)
    : 500;
  const status = Number.isInteger(bruto) && bruto >= 400 && bruto < 600 ? bruto : 500;
  console.error('Erro não tratado:', erro instanceof Error ? erro.message : 'erro desconhecido');
  res.status(status).json({
    error: status === 400 ? 'JSON inválido.' : status < 500 ? 'Requisição inválida.' : 'Erro interno do servidor.',
  });
}
