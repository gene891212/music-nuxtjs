# 單曲路由遷移規劃（`/player/<id>` → `/songs/<id>`）

> **定位說明**：本文件記錄將單曲雙語歌詞播放頁由 `/player/<id>` 遷移至 `/songs/<id>` 的架構決策、全站修改清單、已上線正式站的 301 永久轉址與 SEO 銜接設計，以及上線前驗證步驟。
> **狀態**：程式已完成並在本機驗證（2026-12-29），隨 `main` 部署上線。勾選框代表待辦進度。
> **版本基準**：以下轉址與路由細節已對照專案目前安裝的 `nuxt@4.1.3`、`nitropack@2.12.7` 原始碼確認。

---

## 一、遷移背景與決策摘要

| 項目                         | 決定                                                                                                                          | 理由                                                                                                                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 單曲頁正式路由               | 由 `/player/<id>` 改為 `/songs/<id>`（對應 `app/pages/songs/[id].vue`，Vue Router 路由名稱由 `player-id` 變為 `songs-id`）    | 與列表頁 `/songs`、演唱會路由 `/concerts` → `/concerts/<id>` 及後端 API `/api/songs/<id>` 完全對稱；該頁本質為曲目典藏頁（含雙語歌詞、注音、製作名單、版本出處、演出紀錄），不單是播放器工具 |
| 舊網址相容性（已上線正式站） | 保留 `/player/<id>` 並回傳 **HTTP `301 Moved Permanently`** 轉址至 `/songs/<id>`（保留 query string）                         | 正式站 `https://music.hsiehmin.com` 已上線且舊版 `sitemap.xml` 已送出 `/player/<id>`，需確保搜尋引擎索引權重平滑轉移、外部書籤與社群分享連結不失效                                           |
| 301 轉址實作方式             | 新增 Nitro Server Route **`server/routes/player/[id].ts`**（**不使用** `nuxt.config.ts` 的 `routeRules` 萬用字元 `redirect`） | 避開 Nuxt 4 `#app-manifest` 不會展開 `/**` 萬用字元的陷阱，並可在轉址前驗證 `id`（詳見第二節）                                                                                               |
| 頁尾（Footer）隱藏判斷       | `app/app.vue` 改用 `route.name !== 'songs-id'`                                                                                | 避免 `/songs/`（帶結尾斜線）誤觸 `startsWith('/songs/')` 而把曲庫列表頁的頁尾藏掉                                                                                                            |

---

## 二、兩個關鍵技術陷阱（已對照原始碼確認）

### 1. 為什麼不用 `routeRules: { '/player/**': { redirect: { to: '/songs/**', statusCode: 301 } } }`？

- `nitropack@2.12.7`（`dist/runtime/internal/route-rules.mjs`）在伺服器端雖然會處理 `/**` 前綴剝除並帶上 query string，但 `nuxt@4.1.3` 在建置 `#app-manifest`（`nuxt/dist/index.mjs:4406`）時，會直接把字面字串 `"/songs/**"` 原樣寫入 client manifest，並自動註冊前端 stub 路由 `/player/:pathMatch(.*)`。
- 一旦前端路由觸發 `manifest-route-rule.js` middleware，Vue Router 會被導向字面上的 `"/songs/**"`（未展開參數）而落入 404。
- 此外，`routeRules` 萬用字元無法先驗證 `id` 是否為正整數（例如 `/player/abc` 會多跳一次無意義的 301 才回 404）。
- **正解**：使用 `server/routes/player/[id].ts` 由 Nitro 伺服器端直接處理 `GET` / `HEAD` 請求。因為站內所有 `<NuxtLink>` 與 `navigateTo()` 都會同步改為 `/songs/<id>`，前端 SPA 導覽不會再產生 `/player/<id>`，而所有外部連結、書籤、搜尋引擎與社群預覽爬蟲都會直接命中 Nitro 路由拿到乾淨的 `301`。

### 2. `app/app.vue` 的 `showFooter` 不能直接替換成 `!route.path.startsWith('/songs/')`

- 原本寫法：`const showFooter = computed(() => !route.path.startsWith('/player/'))`（因為沒有 `/player` 列表頁，所以不會誤傷）。
- 遷移後 `/songs` 是曲庫列表頁（**需要**顯示 `AppFooter`），只有單曲頁 `/songs/<id>` 填滿視窗不顯示頁尾。若寫成 `!route.path.startsWith('/songs/')`，當使用者以帶結尾斜線的 `/songs/` 進入列表頁時，頁尾會被誤藏。
- **正解**：改為 `const showFooter = computed(() => route.name !== 'songs-id')`。在 Nuxt 4 的 SSR 與 CSR hydration 階段，`router.isReady()` 完成後 `route.name` 皆已解析為 `'songs-id'`，不會產生 hydration mismatch。

---

## 三、全站程式修改清單

### 1. 路由檔案搬移與單曲頁內部連結

- [x] 將 `app/pages/player/[id].vue` 搬移至 `app/pages/songs/[id].vue`（可用 `git mv` 保留 Git 歷史），並移除空的 `app/pages/player/` 目錄。
- [x] `app/pages/songs/[id].vue`（原第 450 行）：「關聯版本（`related_versions`）」的 ``:to="`/player/${rel.id}`"`` 改為 ``:to="`/songs/${rel.id}`"``。

### 2. 全域版面與頂部導覽列

- [x] `app/app.vue`（第 18 行）：

  ```ts
  // The song player fills the viewport and has no footer (keep footer on /songs catalog)
  const showFooter = computed(() => route.name !== 'songs-id')
  ```

- [x] `app/components/AppHeader.vue`（第 181–183 行）：
  - `isSongsActive` 簡化為 `const isSongsActive = computed(() => route.path.startsWith('/songs'))`（移除 `|| route.path.startsWith('/player')`）。
  - 備註：同檔第 213 行 `handleSearchSubmit` 為 `if (route.path !== '/' && route.path !== '/songs')`（精確比對），在 `/songs/42` 送出搜尋時仍會正確跳轉至 `/songs?q=...`，無需修改。

### 3. 前台公開頁面與元件連結（共 3 檔、7 處）

- [x] `app/pages/index.vue`：
  - 第 210 行：焦點曲目主按鈕 ``:to="`/player/${heroSong.id}`"`` → ``:to="`/songs/${heroSong.id}`"``
  - 第 512 行：`handleHeroOpen` 內 ``navigateTo(`/player/${heroSong.value.id}`)`` → ``navigateTo(`/songs/${heroSong.value.id}`)``
- [x] `app/components/SongMasonryGrid.vue`：
  - 第 12 行：瀑布流卡片 ``<NuxtLink :to="`/player/${song.id}`">`` → ``:to="`/songs/${song.id}`"``
  - 第 52 行：清單模式列 ``:to="`/player/${song.id}`"`` → ``:to="`/songs/${song.id}`"``
- [x] `app/pages/concerts/[id].vue`：
  - 第 136 行：鏡面記憶牆 ``<NuxtLink ... :to="`/player/${entry.song_id}`">`` → ``:to="`/songs/${entry.song_id}`"``
  - 第 194 行：分段曲目表 ``:to="item.song_id ? `/player/${item.song_id}` : undefined"`` → `` `/songs/${item.song_id}` ``
  - 第 612 行：鏡面牆動畫中途點擊防護 ``navigateTo(`/player/${activeSongId.value}`)`` → ``navigateTo(`/songs/${activeSongId.value}`)``

### 4. 後台管理頁連結（`app/pages/upload/*`，共 4 檔、6 處）

- [x] `app/pages/upload/index.vue`（第 185 行）：曲目列表「播放」按鈕 ``:to="`/player/${song.id}`"`` → ``:to="`/songs/${song.id}`"``
- [x] `app/pages/upload/songs/new.vue`：
  - 第 9 行：頁首「播放頁 ↗」按鈕 ``:to="`/player/${editingId}`"`` → ``:to="`/songs/${editingId}`"``
  - 第 249 行：儲存成功提示「進入雙語播放器 ↗」按鈕 ``:to="`/player/${savedSong.id}`"`` → ``:to="`/songs/${savedSong.id}`"``
- [x] `app/pages/upload/lyrics/new.vue`：
  - 第 14 行：頁首「前往播放頁 ↗」按鈕 ``:to="`/player/${selectedSongId}`"`` → ``:to="`/songs/${selectedSongId}`"``
  - 第 508 行：儲存成功提示「立即前往播放頁查看 ↗」連結 ``:to="`/player/${selectedSongId}`"`` → ``:to="`/songs/${selectedSongId}`"``
- [x] `app/pages/upload/translations/new.vue`（第 11 行）：頁首「播放頁 ↗」按鈕 ``:to="`/player/${selectedSongId}`"`` → ``:to="`/songs/${selectedSongId}`"``

### 5. 伺服器端 301 永久轉址與 Sitemap / SEO

- [x] 新增 `server/routes/player/[id].ts`（不加 `.get` 後綴，讓 `GET` 與爬蟲／預覽器的 `HEAD` 請求皆能命中）：

  ```ts
  export default defineEventHandler(event => {
    const method = event.method.toUpperCase()
    if (method !== 'GET' && method !== 'HEAD') {
      throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' })
    }

    const id = getRouterParam(event, 'id') ?? ''
    if (!/^[1-9]\d*$/.test(id)) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Not Found',
        data: { kind: 'song' },
      })
    }

    const { search } = getRequestURL(event)
    return sendRedirect(event, `/songs/${id}${search}`, 301)
  })
  ```

  - 說明：無效 `id`（如 `/player/abc`）直接拋出帶 `data: { kind: 'song' }` 的 404，會由 Nuxt 的 Nitro `errorHandler` 直接渲染 `app/error.vue` 的「找不到曲目檔案」畫面，不浪費一次轉址。

- [x] `server/routes/sitemap.xml.ts`（第 45 行）：`` loc: `${siteUrl}/player/${row.id}` `` 改為 `` loc: `${siteUrl}/songs/${row.id}` ``。

**無需修改但已確認自動相容的項目**：

- `app/composables/usePageSeo.ts`：`canonical` 與 `og:url` 皆由 `route.path` 動態計算，遷移後自動輸出 `https://music.hsiehmin.com/songs/<id>`。
- `app/error.vue`：`kind === 'song'` 的 404 主按鈕原本即導向 `/songs`。
- `server/middleware/auth.ts`：僅攔截 `/api/*`，不影響 `/player/*` 轉址路由。

### 6. 文件同步更新

- [x] 實際執行遷移時，一併更新 `docs/ui-roadmap.md`（第 49、58 行）提及的 `app/pages/player/[id].vue` 與 `/player/[id]` 路徑描述。

---

## 四、測試驗證與上線後 SEO 收尾步驟

### 1. 靜態檢查

- [x] 全站搜尋 `/player`，確認除 `server/routes/player/[id].ts` 與 `docs/` 外無任何殘留硬編碼。
- [ ] 執行 `pnpm lint` 與 `pnpm format:check` 通過。（改動的檔案已通過 Prettier；`pnpm lint` 目前因 ESLint 設定無法解析 `.vue` 內的 TypeScript 而全面報錯，與本次遷移無關）

### 2. 本機（`pnpm dev`）與 Cloudflare Workers 模擬環境（`pnpm preview:cf`）實測

- [x] `/songs` 與 `/songs/`（帶結尾斜線）皆正常顯示曲庫列表，且頁面底部**有** `AppFooter`。
- [x] `/songs/<有效id>` 正常載入 YouTube 播放器、同步歌詞與曲目檔案；頂部導覽「曲庫」呈高亮狀態；頁面底部**無** `AppFooter`；檢視原始碼確認 `<link rel="canonical">` 與 `<meta property="og:url">` 為 `https://music.hsiehmin.com/songs/<id>`。
- [x] 在 `/songs/<有效id>` 的頂部搜尋欄輸入關鍵字送出，能正確跳轉至 `/songs?q=...`。
- [x] `/songs/999999` 與 `/songs/abc` 皆回傳 HTTP 404 並顯示 `app/error.vue`「找不到曲目檔案」畫面。
- [x] 舊網址轉址驗證：
  - `curl -I http://localhost:3000/player/1` → 回傳 `301` 且 `Location: /songs/1`
  - `curl -I "http://localhost:3000/player/1?utm_source=test"` → 回傳 `301` 且 `Location: /songs/1?utm_source=test`
  - `curl -I http://localhost:3000/player/1/`（結尾斜線）→ 回傳 `301` 且 `Location: /songs/1`
  - `curl -I http://localhost:3000/player/abc` → 直接回傳 `404`
- [x] `/sitemap.xml` 內所有曲目 `<loc>` 皆已更新為 `https://music.hsiehmin.com/songs/<id>`。

### 3. 正式站部署後（push `main` 會自動部署）

- [ ] 實測線上 `https://music.hsiehmin.com/player/<有效id>` 自動 `301` 跳轉至 `/songs/<有效id>`。
- [ ] 至 **Google Search Console** 重新提交 `https://music.hsiehmin.com/sitemap.xml`（因 `sitemap.xml` 設有 `Cache-Control: public, max-age=3600`，部署後最多 1 小時快取即更新），加速搜尋引擎完成舊網址索引替換。
- [ ] 長期保留 `server/routes/player/[id].ts`（僅十餘行且零外部依賴），確保歷史外部連結永久有效。
