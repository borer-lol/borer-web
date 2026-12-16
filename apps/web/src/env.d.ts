// What vite.config.ts defines for the client: the site's own address
// (https://borer.lol, or SITE_URL at build time).
interface ImportMetaEnv {
  readonly SITE_URL: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
