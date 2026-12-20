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
      title: '音帖 · 日語歌詞與現場紀錄',
      meta: [
        {
          name: 'color-scheme',
          content: 'light dark',
        },
      ],
      script: [
        {
          innerHTML: THEME_INIT_SCRIPT,
          tagPosition: 'head',
        },
      ],
    },
  },

  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/image',
    '@nuxtjs/tailwindcss',
    '@vueuse/nuxt',
    '@pinia/nuxt',
    '@nuxthub/core',
  ],

  hub: {
    db: 'sqlite',
    blob: true,
  },

  runtimeConfig: {
    adminPassword: '',
    agentApiKey: '',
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

  image: {},

  vue: {
    compilerOptions: {
      isCustomElement: tag => tag === 'rb',
    },
  },
})
