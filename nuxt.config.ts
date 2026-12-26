import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

function getLibsqlTraceIncludes(): string[] {
  if (process.env.NITRO_PRESET?.includes('cloudflare')) {
    return []
  }
  try {
    const rootRequire = createRequire(import.meta.url)
    const clientEntry = rootRequire.resolve('@libsql/client')
    const clientRequire = createRequire(clientEntry)
    const libsqlEntry = clientRequire.resolve('libsql')
    const libsqlRequire = createRequire(libsqlEntry)
    const scopeDir = join(dirname(libsqlEntry), '..', '@libsql')
    return readdirSync(scopeDir).flatMap(entry => {
      try {
        return [libsqlRequire.resolve(`@libsql/${entry}`)]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

const THEME_INIT_SCRIPT =
  "try{var m=localStorage.getItem('otote_theme');if(m==='light'||m==='dark'){var el=document.querySelector('meta[name=\"color-scheme\"]');if(el)el.setAttribute('content',m);}}catch(e){}"

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: {
        lang: 'zh-Hant',
      },
      title: 'Live & Loop · 走過的現場，反覆聽著的歌',
      meta: [
        {
          name: 'color-scheme',
          content: 'light dark',
        },
        { property: 'og:site_name', content: 'Live & Loop' },
        { property: 'og:locale', content: 'zh_TW' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      script: [
        {
          innerHTML: THEME_INIT_SCRIPT,
          tagPosition: 'head',
        },
      ],
    },
  },

  modules: ['@nuxt/eslint', '@nuxt/fonts', '@nuxtjs/tailwindcss', '@vueuse/nuxt', '@nuxthub/core'],

  hub: {
    db: 'sqlite',
    blob: true,
  },

  runtimeConfig: {
    adminPassword: '',
    agentApiKey: '',
    public: {
      // canonical、OG 與 sitemap 用的正式網址（可用 NUXT_PUBLIC_SITE_URL 覆寫）
      siteUrl: 'https://music.hsiehmin.com',
    },
  },

  routeRules: {
    // 管理頁不進搜尋索引（用 header 而非 robots.txt Disallow，爬蟲才看得到 noindex）
    '/upload': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/upload/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
  },

  nitro: {
    externals: {
      traceInclude: getLibsqlTraceIncludes(),
    },
  },

  // 組件自動導入配置
  components: [
    {
      path: '~/components',
      pathPrefix: false, // 不使用路徑作為前綴
    },
  ],

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    exposeConfig: true,
    viewer: true,
  },

  fonts: {
    families: [
      { name: 'Shippori Mincho', provider: 'google', weights: [500, 700], global: true },
      { name: 'Noto Serif TC', provider: 'google', weights: [500, 700], global: true },
      { name: 'Inter', provider: 'google', weights: [400, 500, 600], global: true },
      { name: 'Noto Sans JP', provider: 'google', weights: [400, 500, 600, 700], global: true },
      { name: 'Noto Sans TC', provider: 'google', weights: [400, 500, 600, 700], global: true },
      { name: 'IBM Plex Mono', provider: 'google', weights: [400, 500], global: true },
    ],
  },

  hooks: {
    // @nuxt/fonts also emits each Google font as one full .woff for old browsers. It has no
    // unicode-range and comes last, so browsers download it (3-4 MB per CJK weight) instead of
    // the small woff2 subsets. Keep only the subsets.
    'fonts:providers': providers => {
      const google = providers.google
      if (typeof google !== 'function') return

      // Typed as taking no arguments, but it is called with the provider's options
      const createGoogle = google as (
        options?: unknown
      ) => ReturnType<Extract<typeof google, () => unknown>>
      providers.google = (options?: unknown) => {
        const provider = createGoogle(options)
        const subsetsOnly: typeof provider = Object.assign(
          async (ctx: Parameters<typeof provider>[0]) => {
            const instance = await provider(ctx)
            if (!instance) return instance
            return {
              ...instance,
              resolveFont: async (...args: Parameters<typeof instance.resolveFont>) => {
                const result = await instance.resolveFont(...args)
                return (
                  result && { ...result, fonts: result.fonts.filter(f => f.unicodeRange?.length) }
                )
              },
            }
          },
          { _name: provider._name }
        )
        return subsetsOnly
      }
    },
  },

  vue: {
    compilerOptions: {
      isCustomElement: tag => tag === 'rb',
    },
  },
})
