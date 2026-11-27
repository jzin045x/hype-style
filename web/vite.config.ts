import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Destino do proxy apenas em desenvolvimento. Em produção o Express serve `web/dist`
// e o navegador chama `/api` na mesma origem (sem localhost e sem URL fixa).
const alvoLocal = process.env.API_PROXY_TARGET || 'http://127.0.0.1:3000';

// react-native-web permite que componentes React Native rodem no navegador.
// O alias faz `import ... from 'react-native'` resolver para a versão web.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'react-native': 'react-native-web',
    },
  },
  define: {
    global: 'window',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: alvoLocal,
        changeOrigin: true,
      },
      // Fotos enviadas pelo importador sao servidas pelo Express.
      '/uploads': {
        target: alvoLocal,
        changeOrigin: true,
      },
    },
  },
});
