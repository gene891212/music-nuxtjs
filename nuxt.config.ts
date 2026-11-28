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

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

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
  },

  runtimeConfig: {
    adminPassword: process.env.NUXT_ADMIN_PASSWORD || '',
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
      { name: 'Inter', provider: 'google' },
      { name: 'Roboto', provider: 'google' },
    ],
  },

  image: {},

  vue: {
    compilerOptions: {
      isCustomElement: tag => tag === 'rb',
    },
  },
})
