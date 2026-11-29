import { garantirTabelaBanners } from './banners-schema.js';

garantirTabelaBanners()
  .then(() => {
    console.log('Tabela banners verificada com sucesso.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Falha ao criar tabela banners:', error);
    process.exit(1);
  });
