/**
 * Migração aditiva que alinha o banco da HYPE STYLE ao que o TCC descreve.
 * Roda com: npm run db:tcc
 * Nada é removido: apenas colunas, tabelas e produtos novos são adicionados.
 */
import { pool, query } from './db.js';
import { config } from './config.js';

async function colunaExiste(tabela: string, coluna: string): Promise<boolean> {
  const rows = await query<{ total: number }[]>(
    'SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tabela AND COLUMN_NAME = :coluna',
    { tabela, coluna },
  );
  return Number(rows[0]?.total ?? 0) > 0;
}

async function garantirColuna(tabela: string, coluna: string, definicao: string): Promise<void> {
  if (!(await colunaExiste(tabela, coluna))) {
    await query(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${definicao}`);
    console.log(`  + ${tabela}.${coluna}`);
  }
}

async function constraintExiste(tabela: string, constraint: string): Promise<boolean> {
  const rows = await query<{ total: number }[]>(
    `SELECT COUNT(*) AS total FROM information_schema.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tabela AND CONSTRAINT_NAME = :constraint`,
    { tabela, constraint },
  );
  return Number(rows[0]?.total ?? 0) > 0;
}

async function main(): Promise<void> {
  console.log('Aplicando migração do TCC...');

  // Perfil, preferências e descontos pedidos no documento.
  await garantirColuna('users', 'phone', "VARCHAR(30) NULL AFTER role");
  await garantirColuna('users', 'cpf', "VARCHAR(20) NULL AFTER phone");
  await garantirColuna('users', 'is_donor', "TINYINT(1) NOT NULL DEFAULT 0 AFTER cpf");
  await garantirColuna('users', 'drop_alerts', "TINYINT(1) NOT NULL DEFAULT 0 AFTER is_donor");
  await garantirColuna('users', 'coupon', "VARCHAR(30) NULL AFTER drop_alerts");
  // Declaracoes opcionais feitas no cadastro (idoso / deficiente fisico).
  await garantirColuna('users', 'is_elderly', "TINYINT(1) NOT NULL DEFAULT 0 AFTER coupon");
  await garantirColuna('users', 'is_disabled', "TINYINT(1) NOT NULL DEFAULT 0 AFTER is_elderly");
  // Data de nascimento: usada só para verificar maioridade/autorização de menores.
  await garantirColuna('users', 'birth_date', 'DATE NULL AFTER is_disabled');
  await garantirColuna('orders', 'discount', "DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER total");
  await garantirColuna('orders', 'coupon', "VARCHAR(30) NULL AFTER discount");

  await query(`
    CREATE TABLE IF NOT EXISTS wishlists (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      product_id INT UNSIGNED NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_wishlist (user_id, product_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      token VARCHAR(100) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      used TINYINT(1) NOT NULL DEFAULT 0,
      PRIMARY KEY (id),
      UNIQUE KEY uq_reset_token (token)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Autorização local de menores: código de uso único em hash, nunca em claro.
  await query(`
    CREATE TABLE IF NOT EXISTS guardian_authorizations (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT UNSIGNED NOT NULL,
      guardian_name VARCHAR(120) NOT NULL,
      guardian_email VARCHAR(190) NOT NULL,
      guardian_cpf_hash VARCHAR(64) NULL,
      guardian_cpf_last4 CHAR(4) NULL,
      token_hash VARCHAR(64) NOT NULL,
      status ENUM('pending','confirmed','expired','revoked') NOT NULL DEFAULT 'pending',
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      confirmed_at TIMESTAMP NULL,
      PRIMARY KEY (id),
      KEY idx_guardian_user (user_id),
      KEY idx_guardian_status (status),
      CONSTRAINT fk_guardian_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  // Bancos antigos podem ter a tabela sem a chave estrangeira; nada é removido.
  if (!(await constraintExiste('guardian_authorizations', 'fk_guardian_user'))) {
    await query(
      `ALTER TABLE guardian_authorizations ADD CONSTRAINT fk_guardian_user
       FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`,
    );
  }

  // Conteúdo customizável pelo painel admin (textos e logos arrastáveis).
  await query(`
    CREATE TABLE IF NOT EXISTS site_content (
      content_key VARCHAR(80) NOT NULL,
      value TEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (content_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS site_assets (
      slot VARCHAR(40) NOT NULL,
      image_url VARCHAR(255) NULL,
      pos_x INT NOT NULL DEFAULT 50,
      pos_y INT NOT NULL DEFAULT 50,
      width_pct INT NOT NULL DEFAULT 40,
      positioned TINYINT(1) NOT NULL DEFAULT 0,
      visible TINYINT(1) NOT NULL DEFAULT 1,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (slot)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Configuração central do site (draft/publicado + histórico).
  await query(`
    CREATE TABLE IF NOT EXISTS site_config (
      config_key VARCHAR(60) NOT NULL,
      draft_json LONGTEXT NULL,
      published_json LONGTEXT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      published_at TIMESTAMP NULL,
      PRIMARY KEY (config_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS site_config_history (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      config_key VARCHAR(60) NOT NULL,
      snapshot_json LONGTEXT NOT NULL,
      action VARCHAR(30) NOT NULL DEFAULT 'save',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_cfg_hist_key (config_key, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS coupons (
      code VARCHAR(30) NOT NULL,
      percent DECIMAL(5,2) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      PRIMARY KEY (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Cupons: o documento fala em até 40% no cadastro e 35% para doadores.
  const coupons: Array<[string, number]> = [
    ['BEMVINDO10', 10], ['HYPE15', 15], ['HYPE40', 40], ['DOADOR35', 35], ['CARIDADE10', 10],
  ];
  for (const [code, percent] of coupons) {
    await query('INSERT IGNORE INTO coupons (code, percent, active) VALUES (:code, :percent, 1)', { code, percent });
  }

  // Campos aditivos dos cupons: defaults preservam as regras antigas (sem minimo,
  // sem validade, todos os produtos e sem acumulo). Nada e removido ou zerado.
  await garantirColuna('coupons', 'min_value', 'DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER percent');
  await garantirColuna('coupons', 'valid_from', 'DATE NULL AFTER min_value');
  await garantirColuna('coupons', 'valid_until', 'DATE NULL AFTER valid_from');
  await garantirColuna('coupons', 'eligible_products', 'TEXT NULL AFTER valid_until');
  await garantirColuna('coupons', 'stackable', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER eligible_products');
  await garantirColuna('coupons', 'conditions_text', 'VARCHAR(255) NULL AFTER stackable');
  await garantirColuna('orders', 'donor_card', 'VARCHAR(80) NULL AFTER coupon');
  await garantirColuna('orders', 'donor_proof', 'MEDIUMTEXT NULL AFTER donor_card');
  await garantirColuna('orders', 'donor_proof_name', 'VARCHAR(180) NULL AFTER donor_proof');
  // Pedido de menor só existe quando há autorização confirmada (quando aplicável).
  await garantirColuna('orders', 'guardian_authorization_id', 'INT UNSIGNED NULL AFTER address_id');
  if (!(await constraintExiste('orders', 'fk_orders_guardian'))) {
    await query(
      `ALTER TABLE orders ADD CONSTRAINT fk_orders_guardian
       FOREIGN KEY (guardian_authorization_id) REFERENCES guardian_authorizations(id) ON DELETE SET NULL`,
    );
  }
  // Compra direta: o tamanho escolhido passa a fazer parte do snapshot do pedido.
  await garantirColuna('order_items', 'size', 'VARCHAR(10) NULL AFTER quantity');
  await query(
    `UPDATE coupons SET conditions_text = :texto
     WHERE code = 'DOADOR35' AND (conditions_text IS NULL OR conditions_text = '')`,
    { texto: 'Reservado a doadores; exige caixinha marcada, numero e anexo da carteirinha (foto ou PDF). Nao acumula com outros cupons.' },
  );

  await query(
    `UPDATE coupons SET conditions_text = :texto
     WHERE code = 'CARIDADE10' AND (conditions_text IS NULL OR conditions_text = '')`,
    { texto: 'Cupom de caridade: 10% OFF para quem apoia instituicoes de caridade. Use o codigo no checkout. Nao acumula com outros cupons.' },
  );

  // Idempotencia: linhas antigas nao sao alteradas; a chave e sempre opcional.
  await query(`
    CREATE TABLE IF NOT EXISTS order_idempotency (
      idempotency_key VARCHAR(100) NOT NULL,
      user_id INT UNSIGNED NOT NULL,
      fingerprint CHAR(64) NOT NULL,
      order_id INT UNSIGNED NOT NULL,
      response_json TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (idempotency_key, user_id),
      KEY idx_idem_usuario (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Remoções são opt-in. Por padrão esta migração é 100% aditiva.
  if (config.allowDestructiveSetup) {
    const removidos: Array<[string, string]> = [
      ['dolce-gabbana-camiseta-logo', 'dolce-gabbana'],
      ['balenciaga-camiseta-oversized', 'balenciaga'],
      ['brown-jeans-calca-slim', 'brown-jeans'],
      ['jay-jones-camiseta-core', 'jay-jones'],
      ['fendi-bone-ff', 'fendi'],
    ];
    for (const [produto, categoria] of removidos) {
      await query('DELETE FROM wishlists WHERE product_id IN (SELECT id FROM products WHERE slug = :produto)', { produto });
      await query('DELETE FROM cart_items WHERE product_id IN (SELECT id FROM products WHERE slug = :produto)', { produto });
      await query('DELETE FROM products WHERE slug = :produto', { produto });
      await query('DELETE FROM categories WHERE slug = :categoria', { categoria });
    }
    await query(
      "DELETE FROM categories WHERE slug = 'compacta' AND NOT EXISTS (SELECT 1 FROM products WHERE products.category_id = categories.id)",
    );
  } else {
    console.log('  = remoções de marcas puladas (use ALLOW_DESTRUCTIVE_SETUP=1 para habilitar)');
  }

  // Categorias das marcas citadas no TCC (as 62 peças originais ficam intactas).
  const marcas = [
    'Nike', 'Adidas', 'Puma', 'Lacoste', 'Oakley',
    'Gucci', 'Versace', 'Prada',
  ];
  for (const nome of marcas) {
    const slug = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
    await query('INSERT IGNORE INTO categories (name, slug) VALUES (:nome, :slug)', { nome, slug });
  }

  // Produtos de exemplo (linha Wolf e marcas do TCC) nao fazem parte do catalogo
  // pedido e so sao criados quando SEED_TCC_PRODUCTS=1. Nada e apagado aqui.
  if (config.seedTccProducts) {
    const imagens = await query<{ image_url: string }[]>(
      "SELECT image_url FROM products WHERE image_url IS NOT NULL AND image_url <> '' ORDER BY id LIMIT 1",
    );
    const imagem = imagens[0]?.image_url || '/produtos/placeholder.jpg';
    const wolf: Array<[string, number, string, string]> = [
      ['Blusa Wolf', 249, 'camisetas', 'Camiseta streetwear da linha Wolf, com o lobo estilizado em destaque.'],
      ['Cargo Wolf', 220, 'calcas', 'Calça cargo com bolsos táticos e caimento urbano da linha Wolf.'],
      ['Camisa Wolf', 199, 'camisetas', 'Camiseta básica com logo minimalista do lobo.'],
      ['Wolf Cap', 170, 'acessorios', 'Boné da linha Wolf com o símbolo bordado.'],
      ['Jaqueta Wolf', 209.9, 'jaquetas', 'Jaqueta da linha Wolf para o estilo streetwear premium.'],
      ['Bermuda Wolf', 139.9, 'bermudas', 'Bermuda da linha Wolf, conforto para o dia a dia.'],
      ['Colar Wolf', 59.9, 'acessorios', 'Colar com pingente do lobo HYPE STYLE.'],
      ['Anel Wolf', 49.9, 'acessorios', 'Anel da linha Wolf com acabamento em metal.'],
      ['Brincos Wolf', 49.9, 'acessorios', 'Par de brincos com o símbolo do lobo.'],
      ['Pochete Wolf', 89.9, 'acessorios', 'Pochete tática da linha Wolf.'],
    ];
    const outrasMarcas: Array<[string, number, string, string]> = [
      ['Oakley Óculos Frogskins', 189.9, 'oakley', 'Óculos de sol Oakley com lentes de alta proteção.'],
      ['Gucci Camiseta GG', 289.9, 'gucci', 'Camiseta Gucci com o clássico monograma GG.'],
      ['Versace Camiseta Medusa', 279.9, 'versace', 'Camiseta Versace com estampa Medusa.'],
      ['Prada Mochila Re-Nylon', 289.9, 'prada', 'Mochila Prada em nylon reciclado.'],
    ];

    for (const [nome, preco, slugCategoria, descricao] of [...wolf, ...outrasMarcas]) {
      const slug = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const marca = wolf.some(([n]) => n === nome) ? 'HYPE STYLE' : nome.split(' ')[0];
      await query(
        `INSERT IGNORE INTO products
          (category_id, name, slug, description, price, stock, image_url, badge, brand, sizes, colors, featured, active, status)
         VALUES
          ((SELECT id FROM categories WHERE slug = :categoria), :nome, :slug, :descricao, :preco, 20, :imagem, 'WOLF', :marca,
           'P,M,G,GG,XG', 'Preto,Branco,Azul,Dourada,Prata', 1, 1, 'published')`,
        { categoria: slugCategoria, nome, slug, descricao, preco, imagem, marca },
      );
    }
  } else {
    console.log('  = produtos de exemplo do TCC pulados (use SEED_TCC_PRODUCTS=1 para criar)');
  }

  // Filtros de tamanho/cor do TCC: sem isso os filtros ficariam vazios.
  await query(`
    UPDATE products SET sizes = 'P,M,G,GG,XG'
    WHERE (sizes IS NULL OR sizes = '') AND category_id IN
      (SELECT id FROM categories WHERE slug IN ('camisetas','moletons','jaquetas','calcas','conjuntos','bermudas'))
  `);
  await query(`
    UPDATE products SET sizes = 'Único'
    WHERE (sizes IS NULL OR sizes = '') AND category_id IN
      (SELECT id FROM categories WHERE slug IN ('acessorios','tenis'))
  `);
  await query(`
    UPDATE products SET colors = 'Preto,Branco,Azul,Dourada,Prata'
    WHERE colors IS NULL OR colors = ''
  `);

  // Quem já tem conta ganha o cupom de boas-vindas se ainda não tiver nenhum.
  await query("UPDATE users SET coupon = 'BEMVINDO10' WHERE coupon IS NULL OR coupon = ''");

  console.log('✅ Migração do TCC aplicada.');
  await pool.end();
}

main().catch((error) => {
  console.error('Erro na migração do TCC:', error);
  process.exit(1);
});
