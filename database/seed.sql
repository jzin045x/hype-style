USE hype_style;

-- Categorias primeiro: os produtos referenciam category_id por FK
INSERT INTO categories (name, slug) VALUES
  ('Camisetas', 'camisetas'),
  ('Moletons', 'moletons'),
  ('Jaquetas', 'jaquetas'),
  ('Calças', 'calcas'),
  ('Acessórios', 'acessorios'),
  ('Conjuntos', 'conjuntos'),
  ('Tênis', 'tenis'),
  -- Categorias usadas pelo importador (IDs 8+ para não deslocar as existentes)
  ('Nike', 'nike'),
  ('Adidas', 'adidas'),
  ('Puma', 'puma'),
  ('Lacoste', 'lacoste'),
  ('Compacta', 'compacta'),
  ('Bermudas', 'bermudas'),
  ('Importados', 'importados');

INSERT INTO products
  (category_id, name, slug, description, price, stock, image_url, badge, featured, active)
VALUES
  -- Camisetas (1)
  (7, 'Adidas Streettalk', 'camiseta-lobo-origin',
   'Streettalk preta, tênis de visual urbano com solado robusto e design que combina com tudo.',
    47.90, 42, '/assets/produtos/camiseta-lobo-origin.jpg', NULL, 0, 1),
  (7, 'Puma Suede Forever', 'camiseta-core-black',
   'O tênis de camurça que marcou a cultura urbana. Suede Forever, design icônico e atemporal.',
    42.90, 60, '/assets/produtos/camiseta-core-black.jpg', 'BÁSICO', 0, 1),
  (7, 'Puma Clyde Premium', 'camiseta-alpha-force',
   'Clyde Premium, clássico inspirado no basquete com cabedal de couro e aquele estilo que nunca envelhece.',
    49.90, 38, '/assets/produtos/camiseta-alpha-force.jpg', 'NOVO', 0, 1),
  (1, 'Adidas Camiseta 3 Listras Azul', 'camiseta-wolf-art',
   'Camiseta de poliamida M 3S em azul, com as três listras icônicas. Leve, esportiva e cheia de personalidade.',
    46.90, 35, '/assets/produtos/camiseta-wolf-art.jpg', NULL, 0, 1),
  (7, 'Adidas Samba OG Branca', 'camiseta-hype-white',
   'Samba OG em branco, outra colorway do clássico que nunca sai de moda. Elegante e versátil.',
    44.90, 50, '/assets/produtos/camiseta-hype-white.jpg', NULL, 0, 1),

  -- Moletons (2)
  (2, 'Moletom Wolf Elite', 'moletom-wolf-elite',
   'Moletom com capuz em felpa pesada, estampa grande do lobo nas costas e modelagem oversized.',
    124.90, 22, '/assets/produtos/moletom-wolf-elite.jpg', 'DESTAQUE', 0, 1),
  (2, 'Moletom Blue Pulse', 'moletom-blue-pulse',
   'Moletom preto com detalhes em azul elétrico, bolso canguru e capuz com cadarço reforçado.',
    114.90, 28, '/assets/produtos/moletom-blue-pulse.jpg', NULL, 0, 1),
  (2, 'Moletom Shadow Core', 'moletom-shadow-core',
   'Moletom com capuz em felpa macia, detalhes em preto e azul. Conforto e estilo para o inverno urbano.',
    119.90, 26, '/assets/produtos/moletom-shadow-core.jpg', NULL, 0, 1),
  (2, 'Moletom Street Icon', 'moletom-street-icon',
   'Moletom oversized com estampa do lobo nas costas, bolso canguru e punhos elásticos reforçados.',
    129.90, 18, '/assets/produtos/moletom-street-icon.jpg', 'NOVO', 0, 1),
  (2, 'Nike Moletom Club Fleece', 'moletom-night-essential',
     'Blusão Nike Club Fleece, o moletom clássico da marca com tecido macio e modelagem confortável. Essencial para o dia a dia.',
    109.90, 30, '/assets/produtos/moletom-night-essential.jpg', 'BÁSICO', 0, 1),

  -- Jaquetas (3)
  (3, 'Jaqueta Edge Pro', 'jaqueta-edge-pro',
   'Jaqueta corta-vento em tecido técnico com zíper frontal, capuz e detalhes reflexivos em azul.',
    189.90, 12, '/assets/produtos/jaqueta-edge-pro.jpg', 'DESTAQUE', 0, 1),
  (3, 'Jaqueta Wind Core', 'jaqueta-wind-core',
   'Jaqueta urbana de manga longa com modelagem reta, acabamento impermeável e logo discreto no peito.',
    154.90, 20, '/assets/produtos/jaqueta-wind-core.jpg', NULL, 0, 1),
  (3, 'Jaqueta Utility Gear', 'jaqueta-utility-gear',
   'Jaqueta utility com bolsos funcionais, zíper resistente e tecido técnico impermeável.',
    194.90, 14, '/assets/produtos/jaqueta-utility-gear.jpg', 'NOVO', 0, 1),
  (3, 'Jaqueta Reflect Night', 'jaqueta-reflect-night',
   'Jaqueta com detalhes reflexivos, capuz e acabamento corta-vento. Feita para brilhar na noite da cidade.',
    184.90, 16, '/assets/produtos/jaqueta-reflect-night.jpg', NULL, 0, 1),
  (3, 'Jaqueta Urban Light', 'jaqueta-urban-light',
   'Jaqueta leve com modelagem reta, tecido resistente e visual streetwear para todas as estações.',
    149.90, 24, '/assets/produtos/jaqueta-urban-light.jpg', NULL, 0, 1),

  -- Calças (4)
  (4, 'Calça Cargo Curve', 'calca-cargo-curve',
   'Calça cargo com bolsos laterais, cintura elástica e modelagem solta em sarja resistente.',
    104.90, 32, '/assets/produtos/calca-cargo-curve.jpg', NULL, 0, 1),
  (4, 'Calça Jogger Core', 'calca-jogger-core',
   'Jogger com punhos elásticos e cordão na cintura. Conforto e mobilidade com a identidade HYPE STYLE.',
    94.90, 40, '/assets/produtos/calca-jogger-core.jpg', 'BÁSICO', 0, 1),
  (4, 'Calça Cargo Electric', 'calca-cargo-electric',
   'Calça cargo em sarja resistente, bolsos laterais e detalhes em azul. Modelagem solta e confortável.',
    99.90, 34, '/assets/produtos/calca-cargo-electric.jpg', 'NOVO', 0, 1),
  (4, 'Calça Shadow Fit', 'calca-shadow-fit',
   'Calça preta com modelagem solta, cintura elástica e bolsos funcionais. Visual urbano e confortável.',
    102.90, 30, '/assets/produtos/calca-shadow-fit.jpg', NULL, 0, 1),
  (4, 'Calça Hype Move', 'calca-hype-move',
   'Jogger com punhos elásticos, cordão na cintura e estampa discreta. Ideal para o dia a dia.',
    89.90, 45, '/assets/produtos/calca-hype-move.jpg', NULL, 0, 1),

  -- Acessórios (5)
  (5, 'Boné Lobo Classic', 'bone-lobo-classic',
   'Boné snapback com aba plana, painel frontal estruturado e bordado do lobo. Ajuste traseiro unissex.',
    52.90, 55, '/assets/produtos/bone-lobo-classic.jpg', 'DESTAQUE', 0, 1),
  (5, 'Boné Wolf Blue', 'bone-wolf-blue',
   'Boné snapback com bordado do lobo em azul, aba plana e ajuste traseiro unissex.',
    56.90, 48, '/assets/produtos/bone-wolf-blue.jpg', NULL, 0, 1),
  (5, 'Mochila Urban Core', 'mochila-urban-core',
   'Mochila resistente com compartimento para notebook, bolso frontal e alças acolchoadas.',
    84.90, 26, '/assets/produtos/mochila-urban-core.jpg', NULL, 0, 1),
  (5, 'Boné Street Snap', 'bone-street-snap',
   'Boné snapback preto com aba plana e bordado discreto. Acessório essencial do streetwear.',
    49.90, 60, '/assets/produtos/bone-street-snap.jpg', 'BÁSICO', 0, 1),
  (5, 'Mochila Night Move', 'mochila-night-move',
   'Mochila preta com detalhes azuis, compartimento para notebook e alças reforçadas.',
    89.90, 22, '/assets/produtos/mochila-night-move.jpg', 'NOVO', 0, 1),

  -- Conjuntos (6)
  (6, 'Conjunto Alpha Night', 'conjunto-alpha-night',
   'Conjunto completo com camiseta e calça jogger em algodão, estampa do lobo e detalhes em azul.',
    139.90, 18, '/assets/produtos/conjunto-alpha-night.jpg', 'DESTAQUE', 0, 1),
  (6, 'Conjunto Runner Elite', 'conjunto-runner-elite',
   'Conjunto de moletom com capuz e calça jogger em felpa pesada. Visual urbano completo.',
    179.90, 15, '/assets/produtos/conjunto-runner-elite.jpg', NULL, 0, 1),
  (6, 'Conjunto Blue Line', 'conjunto-blue-line',
   'Conjunto com jaqueta corta-vento e calça cargo em tecido técnico, detalhes reflexivos e caimento streetwear.',
    239.90, 10, '/assets/produtos/conjunto-blue-line.jpg', 'NOVO', 0, 1),
  (6, 'Conjunto Core Basic', 'conjunto-core-basic',
   'Camiseta essencial e calça jogger em algodão macio. O conjunto básico que combina com tudo.',
    124.90, 20, '/assets/produtos/conjunto-core-basic.jpg', 'BÁSICO', 0, 1),
  (6, 'Conjunto Wolf Complete', 'conjunto-wolf-complete',
   'Conjunto com camiseta estampada e calça jogger. Prontinho para usar, com a identidade HYPE STYLE.',
    134.90, 16, '/assets/produtos/conjunto-wolf-complete.jpg', NULL, 0, 1),

  -- Tênis (7) — modelos Nike com fotos reais licenciadas (Wikimedia Commons)
  (7, 'Nike Dunk Low Retro', 'tenis-urban-flow',
   'A Dunk Low Retro, lendária das quadras e das ruas. Cabedal de couro, cores clássicas e aquele caimento perfeito.',
    144.90, 24, '/assets/produtos/tenis-urban-flow.jpg', 'NOVO', 0, 1),
  (7, 'Nike Shox TL', 'tenis-street-edge',
   'Shox TL com coluna de amortecimento escultural e visual futurista. Um clássico dos anos 2000 que voltou com tudo.',
    164.90, 18, '/assets/produtos/tenis-street-edge.jpg', 'DESTAQUE', 0, 1),
  (7, 'Nike Revolution 8', 'tenis-runner-lite',
   'Revolution 8: leveza e respirabilidade para a corrida diária, com entressola macia e design esportivo.',
    139.90, 28, '/assets/produtos/tenis-runner-lite.jpg', NULL, 0, 1),
  (7, 'Nike SB Force 58', 'tenis-pro-black',
   'SB Force 58, a fusão do clássico com a cultura skate. Durabilidade e estilo para o dia a dia.',
    169.90, 16, '/assets/produtos/tenis-pro-black.jpg', NULL, 0, 1),
  (7, 'Nike Court Vision Low', 'tenis-city-run',
   'Court Vision Low: visual de basquete retrô com cabedal de couro sintético e sola de borracha. Versátil e atemporal.',
    149.90, 22, '/assets/produtos/tenis-city-run.jpg', NULL, 0, 1);

INSERT INTO products
  (category_id, name, slug, description, price, stock, image_url, badge, featured, active)
VALUES
  (1, 'Adidas Camiseta PrimeLift Essentials', 'camiseta-lobo-alpha',
   'Camiseta PrimeLift Essentials em algodão, com modelagem clássica e as três listras. Básico que nunca falha.',
    49.90, 39, '/assets/produtos/camiseta-lobo-alpha.jpg', 'MAIS VENDIDO', 1, 1),
  (1, 'Lacoste Polo L.12.12 Slim Fit', 'camiseta-hype-core',
   'A lendária polo L.12.12 em piqué, com o crocodilo bordado. Slim fit, elegância casual e tradição.',
    44.90, 55, '/assets/produtos/camiseta-hype-core.jpg', NULL, 0, 1),
  (2, 'Puma Moletom HYROX Heavyweight', 'moletom-wolf-premium',
   'Moletom com capuz Heavyweight, tecido encorpado e modelagem esportiva. Conforto para treinar e relaxar.',
    119.90, 25, '/assets/produtos/moletom-wolf-premium.jpg', 'NOVO', 1, 1),
  (1, 'Nike Camiseta Sportswear Club', 'moletom-night-city',
   'Camiseta Sportswear Club em algodão macio, com o logo Futura bordado. O essencial da Nike para todo dia.',
    109.90, 30, '/assets/produtos/moletom-night-city.jpg', NULL, 0, 1),
  (1, 'Nike Camiseta Sportswear Icon Futura', 'jaqueta-blue-edge',
   'Camiseta Icon Futura com graficão exclusivo e modelagem relaxada. Atitude Nike em cada detalhe.',
    179.90, 18, '/assets/produtos/jaqueta-blue-edge.jpg', 'DESTAQUE', 1, 1),
  (1, 'Nike Camiseta Dri-FIT Legend', 'jaqueta-urban-wind',
   'Camiseta Dri-FIT Legend com tecnologia de secagem rápida. Leve, confortável e pronta para o treino.',
    149.90, 22, '/assets/produtos/jaqueta-urban-wind.jpg', NULL, 0, 1),
  (4, 'Lacoste Calça de Moletom', 'calca-cargo-shadow',
   'Calça de moletom de algodão com modelagem clássica. Conforto premium com o toque Lacoste.',
    99.90, 35, '/assets/produtos/calca-cargo-shadow.jpg', NULL, 0, 1),
  (4, 'Puma Calça de Moletom Pumatech', 'calca-jogger-hype',
   'Calça de moletom Pumatech com modelagem esportiva e cintura elástica. Leve e confortável.',
    89.90, 28, '/assets/produtos/calca-jogger-hype.jpg', 'NOVO', 0, 1),
  (5, 'Puma Boné Essentials', 'bone-lobo-snapback',
   'Boné de beisebol Essentials com aba curva e ajuste snapback. O toque final do seu look.',
    49.90, 60, '/assets/produtos/bone-lobo-snapback.jpg', NULL, 0, 1),
  (5, 'Puma Mochila Teambag', 'mochila-street-pack',
   'Mochila Teambag com compartimento principal espaçoso e alças confortáveis. Para a academia e a rua.',
    79.90, 20, '/assets/produtos/mochila-street-pack.jpg', NULL, 0, 1),
   (6, 'Conjunto Lobo Alpha', 'conjunto-lobo-alpha',
    'Conjunto completo com camiseta e calça jogger em algodão, estampa do lobo e detalhes em azul. Prontinho para usar.',
    129.90, 20, '/assets/produtos/conjunto-lobo-alpha.jpg', 'CONJUNTO', 1, 1),
   (6, 'Conjunto Night Runner', 'conjunto-night-runner',
    'Conjunto de moletom com capuz e calça jogger em felpa pesada. Visual urbano combinado do cabeça aos pés.',
    169.90, 15, '/assets/produtos/conjunto-night-runner.jpg', 'NOVO', 1, 1),
   (6, 'Conjunto Urban Blue', 'conjunto-urban-blue',
    'Conjunto com jaqueta corta-vento e calça cargo em tecido técnico, detalhes reflexivos e caimento streetwear.',
    229.90, 12, '/assets/produtos/conjunto-urban-blue.jpg', 'DESTAQUE', 1, 1),
   (6, 'Conjunto Core Essentials', 'conjunto-core-essential',
    'Camiseta essencial e calça jogger em algodão macio. O conjunto básico que combina com tudo e nunca sai de moda.',
    119.90, 18, '/assets/produtos/conjunto-core-essential.jpg', 'CONJUNTO', 0, 1),
   (1, 'Lacoste Polo Piqué Stretch', 'camiseta-alpha-blue',
   'Polo em piqué stretch com caimento regular. Conforto e sofisticação para qualquer ocasião.',
    49.90, 45, '/assets/produtos/camiseta-alpha-blue.jpg', 'NOVO', 0, 1),
   (7, 'Adidas Superstar', 'camiseta-wolf-sketch',
   'O ícone do bico de concha. Superstar branca com as três listras, queridinha do streetwear mundo afora.',
    44.90, 38, '/assets/produtos/camiseta-wolf-sketch.jpg', NULL, 0, 1),
   (2, 'Moletom Hype Shadow', 'moletom-hype-shadow',
    'Moletom com capuz em felpa pesada, forro macio e detalhes em preto e azul. Ideal para o inverno urbano.',
    119.90, 24, '/assets/produtos/moletom-hype-shadow.jpg', NULL, 0, 1),
   (2, 'Moletom Street Wolf', 'moletom-street-wolf',
    'Moletom oversized com estampa do lobo nas costas, bolso canguru e punhos elásticos reforçados.',
    124.90, 20, '/assets/produtos/moletom-street-wolf.jpg', NULL, 0, 1),
   (3, 'Lacoste Jaqueta Harrington', 'jaqueta-cargo-utility',
   'Jaqueta Harrington de sarja com treated repelente à água. Clássico britânico com assinatura Lacoste.',
    189.90, 14, '/assets/produtos/jaqueta-cargo-utility.jpg', 'NOVO', 0, 1),
   (3, 'Lacoste Jaqueta Bomber', 'jaqueta-night-reflect',
   'Bomber de cetim bordada, modelagem oversized. Peça de impacto com o crocodilo bordado.',
    179.90, 15, '/assets/produtos/jaqueta-night-reflect.jpg', NULL, 0, 1),
   (7, 'Adidas Samba OG', 'calca-cargo-blue',
   'A Samba OG, clássico do futebol de salão que virou febre urbana. Camurça, três listras e estilo atemporal.',
    99.90, 30, '/assets/produtos/calca-cargo-blue.jpg', NULL, 0, 1),
   (5, 'Boné Wolf Azul', 'bone-wolf-azul',
    'Boné snapback com bordado do lobo em azul, aba plana e ajuste traseiro unissex.',
    54.90, 40, '/assets/produtos/bone-wolf-azul.jpg', 'NOVO', 0, 1),
   (7, "Nike Air Force 1 '07", 'tenis-urban-runner',
    'O ícone absoluto: Air Force 1 ''07 em branco, com cabedal de couro e a silhueta que domina o streetwear há décadas.',
    139.90, 22, '/assets/produtos/tenis-urban-runner.jpg', 'NOVO', 0, 1),
   (7, 'Nike Air Max Excee', 'tenis-street-pro',
   'Air Max Excee com amortecimento visível e design inspirado nos clássicos Air Max. Conforto e estilo em cada passo.',
    159.90, 18, '/assets/produtos/tenis-street-pro.jpg', NULL, 0, 1),
   (6, 'Kit Casal Alpha', 'kit-casal-alpha',
    'Kit casal com duas peças Alpha: camiseta e calça jogger com estampa do lobo HYPE STYLE. Ideal para presentear quem você ama.',
    189.90, 20, '/assets/produtos/kit-casal-alpha.jpg', 'CASAL', 1, 1),
   (6, 'Kit Casal Night', 'kit-casal-night',
    'Kit casal com duas peças Night: moletom e calça jogger em felpa pesada com detalhes em azul elétrico.',
    219.90, 15, '/assets/produtos/kit-casal-night.jpg', NULL, 0, 1),
   (6, 'Kit Casal Natal', 'kit-casal-natal',
    'Kit casal especial de Natal com duas peças em edição festiva. Presenteie quem você ama e ganhe 15% OFF no combo casal até 24/12.',
    229.90, 15, '/assets/produtos/kit-casal-natal.jpg', 'NATAL', 0, 1);
