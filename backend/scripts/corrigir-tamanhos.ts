import { writeFile } from 'node:fs/promises';
import { pool, query } from '../src/db.js';

const antes = await query<any[]>(`
  SELECT p.id, p.name, c.slug AS categoria, p.sizes
  FROM products p JOIN categories c ON c.id = p.category_id
  WHERE c.slug IN ('camisetas','moletons','jaquetas','calcas','bermudas','conjuntos','tenis','acessorios','importados','oakley','gucci','versace','prada')
`);
await writeFile(
  new URL('../../_backup-banco-20261124/tamanhos-antes.json', import.meta.url),
  JSON.stringify(antes, null, 2),
  'utf8',
);

const roupas = await query<any>(`
  UPDATE products p JOIN categories c ON c.id = p.category_id
  SET p.sizes = 'P,M,G,GG,XG'
  WHERE c.slug IN ('camisetas','moletons','jaquetas','calcas','bermudas','conjuntos')
    AND (p.sizes IS NULL OR p.sizes = '' OR p.sizes IN ('P,M,G','P,M,G,GG'))
`);

const outros = await query<any>(`
  UPDATE products p JOIN categories c ON c.id = p.category_id
  SET p.sizes = 'Único'
  WHERE c.slug IN ('tenis','acessorios','importados','oakley','gucci','versace','prada')
    AND (p.sizes IS NULL OR p.sizes = '' OR p.sizes IN ('P,M','P,M,G','P,M,G,GG'))
`);

const restantes = await query<any[]>(`
  SELECT p.id, p.name, c.slug AS categoria, p.sizes
  FROM products p JOIN categories c ON c.id = p.category_id
  WHERE c.slug IN ('camisetas','moletons','jaquetas','calcas','bermudas','conjuntos')
    AND (p.sizes IS NULL OR p.sizes = '' OR p.sizes NOT LIKE '%XG%')
`);

console.log(JSON.stringify({ roupasAtualizadas: roupas.affectedRows, outrosAtualizados: outros.affectedRows, restantes: restantes.length }, null, 2));
await pool.end();
