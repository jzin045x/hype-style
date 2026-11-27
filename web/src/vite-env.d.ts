/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origem da ponte Render. Vazia = mesma origem (produção no Render). */
  readonly VITE_RENDER_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
