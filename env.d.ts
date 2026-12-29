/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLATFORM_ENABLED?: string
  readonly VITE_CONTENT_API?: string
  readonly VITE_SITE_SLUG?: string
  readonly VITE_SITE_ID?: string
  /** The site's public https origin, set by the provisioner (custom domain wins);
   *  the canonical, sitemap and share URLs are built on it. */
  readonly VITE_SITE_URL?: string
  readonly VITE_GOOGLE_MAPS_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
