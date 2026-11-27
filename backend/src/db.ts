import mysql from 'mysql2/promise';
import { config } from './config.js';

// Todas as credenciais vem do .env (via config.ts). Sem valores fixos no codigo.
export const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: true,
  multipleStatements: true,
});

type ParamValue = string | number | boolean | Date | null;
export type SqlParams = Record<string, ParamValue> | ParamValue[];

export async function query<T = unknown>(sql: string, params?: SqlParams): Promise<T> {
  const [rows] = await pool.execute(sql, params ?? {});
  return rows as T;
}

export async function checkConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
