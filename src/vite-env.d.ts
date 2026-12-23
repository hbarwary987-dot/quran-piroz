/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_BUILD_TIME__: number;
declare const __APP_COMMIT_SHA__: string;

interface ImportMetaEnv {
  readonly VITE_PLAY_STORE_BUILD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
