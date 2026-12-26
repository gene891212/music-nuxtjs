# Cloudflare 部署規劃（Workers + D1 + R2）

> **定位說明**：本文件記錄從 Netlify 轉移到 Cloudflare Workers + D1 的決策、上線前必須完成的程式修改、部署步驟，以及演唱會封面改用 R2 儲存的設計。
> **狀態**：規劃完成，尚未實作。勾選框代表待辦進度。
> **版本基準**：以下細節已對照專案目前安裝的 `@nuxthub/core@0.10.12`、`nitropack@2.12.7`、`@nuxt/cli@3.29.3` 原始碼確認；升級這些套件後需重新檢查。

---

## 一、已確定的決策

| 項目 | 決定 | 理由 |
| --- | --- | --- |
| 託管平台 | Cloudflare Workers（取代 Netlify） | 網域已託管在 Cloudflare；`@nuxthub/core` + Drizzle 可直接對接 D1，schema 與查詢不需改寫 |
| 正式資料庫 | Cloudflare D1 | 底層同為 SQLite，與本機開發語法一致 |
| 本機開發 | 維持 `pnpm dev` + `.data/db/sqlite.db` | 不連網、速度快、不會誤改正式資料 |
| 資料主從 | 以線上 D1 為唯一正式來源（Single Source of Truth） | 避免雙邊衝突；本機需要最新資料時再拉回 |
| API 寫入驗證 | **Bearer Token**（沿用 `adminAuth.ts`） | 單人管理用不到多人登入／個別撤銷；本機與線上邏輯一致；Bot 可共用同一機制 |
| 寫入路由 | **不搬到 `/api/admin/*`** | 不使用 Access 時，路徑前綴只剩分類意義；改用 middleware 依 HTTP method 擋即可達到「新增路由自動受保護」 |
| Cloudflare Access | **不用於 API**；可選擇性套在 `/upload*` 頁面 | Access 依路徑而非 method 判斷，無法只擋寫入；套在頁面上僅是遮擋（見第五節） |
| 演唱會封面 | **上傳到 R2**（透過 NuxtHub `hub:blob`），仍保留貼外部網址 | 外部網址會失效或擋盜連；R2 免出站流量費，本機自動改用檔案系統（見第四節） |

---

## 二、上線前必須完成的程式修改

### 1. `adminAuth.ts` 改為正式環境預設拒絕（Fail-closed）【最重要】
- **現況**：`server/utils/adminAuth.ts` 在未設定密碼時直接放行。若上線時漏設環境變數，所有人都能新增／修改／刪除資料。
- [x] 完成

### 2. `runtimeConfig` 不要在 build 時讀入密碼，並統一環境變數命名
- **現況**：`nuxt.config.ts` 寫的是 `adminPassword: process.env.NUXT_ADMIN_PASSWORD || ''`。若 build 環境（例如 Cloudflare Workers Builds）有設這個變數，密碼會在 build 時被**寫死進打包產物**。
- **修改**：改為 `runtimeConfig: { adminPassword: '', agentApiKey: '' }`，由 Nitro 在執行期以環境變數覆寫。
- [x] 完成

### 3. 新增 `server/middleware/auth.ts`，依 HTTP method 統一擋寫入
- **規則**：對 `/api/*` **只放行 `GET` / `HEAD` / `OPTIONS`，其餘一律驗證**。採白名單而非列舉寫入 method，較安全，也不會擋到 CORS preflight。
- **驗證邏輯**：直接呼叫現有的 `requireAdminAuth(event)`，因此同時接受 `x-admin-password`（前端 `useDatabase.ts` 目前送的）與 `Authorization: Bearer`，前端不用改。
- **開發模式例外**：`@nuxthub/core` 在 `pnpm dev` 時會註冊 `POST /api/_hub/db/launch-studio`（DevTools 開啟 Drizzle Studio 用）。在 `import.meta.dev` 下放行 `/api/_hub/`，避免本機 `.env` 設了密碼測試時擋到 DevTools。
- **好處**：未來新增寫入 API（包括第四節的封面上傳）時即使忘記呼叫 `requireAdminAuth` 也不會裸奔；路徑與前端完全不用改。
- **現況核對**：目前 9 支寫入 API（`songs` / `lyrics` / `concerts` 的 POST、PATCH、DELETE）都已呼叫 `requireAdminAuth`。各 handler 內的呼叫保留作為第二層保險。
- [x] 完成

### 4. Bot 使用獨立的 `NUXT_AGENT_API_KEY`
- 依 [agent-design.md](./agent-design.md) 第 6 點，未來 `/api/agent/*` 給 Bot 呼叫。
- **規則**：middleware 依路徑區分：`/api/agent/*` 只接受 `agentApiKey`；其他寫入只接受 `adminPassword`。
- **好處**：Bot 金鑰外洩時可單獨撤換，不影響管理員。
- [x] 完成（middleware 已依路徑預留並區分 `agentApiKey` / `adminPassword`，待 Agent 實作時再於線上設定 `NUXT_AGENT_API_KEY`）

### 5. Cloudflare 建置設定

#### 5.1 `NITRO_PRESET` 一律用環境變數傳入，不要寫在 `nuxt.config.ts`
- **原因 A（打包錯誤）**：`nuxt.config.ts` 的 `getLibsqlTraceIncludes()` 只檢查 `process.env.NITRO_PRESET`。若改在設定檔寫 `nitro: { preset: 'cloudflare_module' }`，它會讀不到，把本機 `@libsql` 原生 binary 塞進 Worker 打包清單。
- **原因 B（本機開發）**：Nitro 的 `cloudflare-dev` preset 以 `cloudflare-module` 為別名，設定檔寫死 preset 後 `pnpm dev` 也會改走 Cloudflare 模擬環境（需要 wrangler、啟動較慢）。
- **也不要用 `nuxt build --preset cloudflare_module`**：`@nuxt/cli` 的 `--preset` 只會覆寫 Nitro 設定，不會設定 `process.env.NITRO_PRESET`，一樣會踩到原因 A。
- **做法**：
  - Cloudflare Workers Builds：在 Build 設定的環境變數加 `NITRO_PRESET=cloudflare_module`。
  - 本機建置：`package.json` 加 `"build:cf": "cross-env NITRO_PRESET=cloudflare_module nuxt build"`。Windows 上 pnpm 預設用 cmd 執行 scripts，不支援 `VAR=x cmd` 寫法，所以需要 `cross-env`。
- [x] 完成

#### 5.2 根目錄 `wrangler.jsonc`
NuxtHub 在 Cloudflare build 時會自動開啟 Nitro 的 `deployConfig` 與 `nodeCompat`，由 Nitro 產出 `.output/server/wrangler.json`，並寫入 `.wrangler/deploy/config.json` 讓之後在專案根目錄執行的 `wrangler` 指令自動改讀產出的設定。根目錄 `wrangler.jsonc` 會被**原樣合併**進產出檔（相對路徑不會被改寫）。

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "music-nuxtjs",
  "compatibility_date": "2026-12-20",
  "workers_dev": false,
  "preview_urls": false,
  "observability": {
    "enabled": true,
    "logs": { "enabled": true, "head_sampling_rate": 1 },
    "traces": { "enabled": true, "head_sampling_rate": 1 }
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "music-nuxtjs-db",
      "database_id": "9ee4e869-487f-4691-9327-841ea5af2b0d"
    }
  ],
  "r2_buckets": [
    {
      "binding": "BLOB",
      "bucket_name": "music-nuxtjs-blob"
    }
  ]
}
```

- **綁定名稱固定**：D1 必須叫 `DB`、R2 必須叫 `BLOB`（NuxtHub 內部寫死讀取這兩個名稱）。
- **不要寫 `main` / `assets`**：Nitro 會覆寫並發出警告。
- **不要寫 `migrations_dir` / `migrations_table`**：NuxtHub 會把 migration 複製到 `.output/server/db/migrations/`，並在產出的 `wrangler.json` 自動補上 `migrations_dir: "db/migrations/sqlite/"` 與 `migrations_table: "_hub_migrations"`。若在根目錄手寫 `server/db/migrations/sqlite`，因為合併後相對路徑以 `.output/server/` 為基準，會指到不存在的 `.output/server/server/db/...`。
- `workers_dev: false` / `preview_urls: false` 寫在設定檔裡，比在 Dashboard 手動關閉更不容易漏。
- `observability` 同時開啟 `logs` 與 `traces`（只設頂層 `enabled: true` 不會啟用 traces），方便在 Dashboard 排查 Worker 錯誤與 D1 / R2 追蹤。
- [x] 完成

#### 5.3 其他
- [x] 專案加入 `wrangler`、`cross-env` devDependency（並於 `pnpm-workspace.yaml` 允許 `workerd` 執行建置腳本）。
- [x] 本機跑一次 `pnpm build:cf`，並用 `wrangler dev`（載入真實 225 首歌資料）驗證 Workers Runtime 下可正常運作。

#### 5.4 D1 執行期相容性修正（於 `wrangler dev` 實測時發現）
- **移除 `db.transaction(...)` 改用 `db.batch([...])`**：Cloudflare D1 不允許 SQL `BEGIN TRANSACTION` / `SAVEPOINT`。已將 `concerts`（POST / PATCH）與 `lyrics`（POST / PATCH）共 4 支路由改寫為 `libsql` / `d1` / `sqlite-proxy` 皆支援的原子 `db.batch([...])`。
- **將 `inArray(...)` 改為 `json_each()`（`server/utils/db.ts`）**：Cloudflare D1 單一 SQL 查詢最多 100 個綁定參數，真實曲庫有 225 首歌曲會超過上限。已將 `songs/index.get.ts` 與 `concerts/index.get.ts` 改為序列化成單一 JSON 字串參數再以 `json_each()` 展開。
- [x] 完成

### 6. D1 migration 需手動套用
- 使用 D1 driver 時，NuxtHub 會強制關閉 `applyMigrationsDuringBuild`，build 不會自動更新線上 schema。
- **`.wrangler/deploy/config.json` 的自動轉向不支援 `d1 migrations apply`**（僅對 `deploy`、`dev`、`versions`、`pages` 生效），因此執行 migration 時必須明確指定 `--config .output/server/wrangler.json`。
- **每次有新 migration 時**，build 完、deploy 前執行：`wrangler d1 migrations apply DB --remote --config .output/server/wrangler.json`（已包成 `pnpm db:migrate:remote`）。
- 已包成 `pnpm deploy:cf`：`build:cf` → `db:migrate:remote` → `wrangler deploy`。
- [x] 完成

### 7. 資料同步指令（用 Node 腳本實作，放在 `scripts/db/`）
不用 shell 重導向產生 SQL：專案資料含大量日文漢字與假名，Windows PowerShell 5.1 的 `>` 會輸出 UTF-16LE，導致匯入亂碼或失敗。統一用 Node 腳本搭配現有的 `@libsql/client` 讀寫，並以 UTF-8 寫檔。

#### 7.1 首次匯出（本機 → D1）
- 只匯出 `songs`、`lyric_versions`、`concerts`、`concert_items` 4 張表的 `INSERT` 語句，依外鍵順序排列（`songs` → `lyric_versions`；`concerts` → `concert_items`）。
- **不能**直接用 `sqlite3 .dump`，因為它包含：
  - `CREATE TABLE`：會與已套用的 migration 衝突；
  - `_hub_migrations` 與 `sqlite_sequence` 的資料；
  - `BEGIN TRANSACTION` / `COMMIT`：`wrangler d1 execute --remote --file` 不接受。
- 針對 `songs.parent_song_id` 的前向自我參照（例如 `id=7` 指向 `id=8`），腳本會先寫 `NULL` 並於所有 `songs` INSERT 後補上 `UPDATE`，確保外鍵開啟時也能一次匯入成功。
- [x] 完成

#### 7.2 `pnpm db:pull`（D1 → 本機）
1. `wrangler d1 export <DB> --remote --output=dump.sql`。
2. **先停掉 `pnpm dev`**（Windows 會鎖住資料庫檔）。
3. 把舊的 `.data/db/sqlite.db`（含 `-wal`、`-shm`）改名備份，否則匯入會撞 `table already exists`。
4. 以 `@libsql/client` 建立新檔並執行 `dump.sql`。
5. **校正 `_hub_migrations` 名稱**（見下方）。
- [x] 完成

> **Migration 紀錄名稱陷阱**：NuxtHub 與 wrangler 共用 `_hub_migrations` 表，但寫入的名稱格式可能不同：NuxtHub 記錄**不含副檔名**（本機實際為 `0000_eager_iron_fist`、`0001_pretty_harry_osborn`），wrangler 一般記錄完整檔名（`0000_eager_iron_fist.sql`，實作時需實測確認）。若不一致，`db:pull` 拉回本機後 `pnpm dev` 會判定 migration 尚未套用而重跑 `CREATE TABLE`，然後失敗。腳本在第 5 步需把名稱統一為 NuxtHub 格式（去掉 `.sql`）。

#### 7.3（選用）`pnpm db:push`
- 本機整庫覆蓋到 D1。僅限確定線上沒有新改動時使用；平常批次寫入建議改走 API（帶 Bearer Token），不會覆蓋既有資料。

### 8. 清理舊設定
- [x] `.gitignore` 補上 `.wrangler`、`.dev.vars*`、`dump.sql`、`seed-data.sql`。（`.data/`，包括本機 blob，已被忽略）
- [ ] 確定不再使用 Netlify 後移除 `netlify.toml`（內含已不使用的 `SUPABASE_*` 字樣）。
- [x] 移除 `data/supabase-complete-songs.json` 與 `scripts/seed-local.mjs`。
- [x] 前台公開頁面的「管理／上傳」入口按鈕：已確認目前 `app/`（`pages/upload/` 以外）沒有連到 `/upload` 的入口。

---

## 三、Cloudflare 端部署步驟

1. **建立 D1 資料庫與 R2 bucket**：
   - D1 `music-nuxtjs-db`（UUID: `9ee4e869-487f-4691-9327-841ea5af2b0d`，APAC）已建立並填入 `wrangler.jsonc`。
   - R2 bucket `music-nuxtjs-blob` 需先於 Cloudflare Dashboard 啟用 R2 後再建立。
2. **Build 並套用 migration**：`pnpm build:cf`，再執行 `pnpm db:migrate:remote`（即 `wrangler d1 migrations apply DB --remote --config .output/server/wrangler.json`，見第二節第 6 點）。
3. **首次匯入資料**：用第二節 7.1 的腳本匯出 SQL，再用 `wrangler d1 execute <DB> --remote --file=...` 匯入。
4. **設定 Secrets**：
   - `NUXT_ADMIN_PASSWORD`：用 `openssl rand -base64 32` 產生長隨機值，`wrangler secret put NUXT_ADMIN_PASSWORD`。
   - `NUXT_AGENT_API_KEY`：同上，另產一把（Agent 上線時再設）。
   - token 夠長即可忽略暴力猜測風險，不需另做 rate limiting。
5. **部署方式二選一**：
   - 本機部署：`pnpm dlx wrangler login` 後執行 `pnpm deploy:cf`。
   - Git 自動部署（Cloudflare Workers Builds）：推上 Git 自動 build & deploy，Build 環境變數設 `NITRO_PRESET=cloudflare_module`。注意 build 環境**不要**放 `NUXT_ADMIN_PASSWORD`（見第二節第 2 點）；新 migration 仍需手動 apply 或在 deploy command 中加入。
6. **綁定自訂網域**：在 Workers → Custom Domains 綁定子網域，DNS 與 SSL 自動處理。
7. **上線後驗證**：
   - 未帶 token 的 `POST /api/songs` 應回 `401`；帶錯誤 token 應回 `401`；帶正確 token 可寫入。
   - 公開 `GET /api/songs`、`GET /api/concerts` 正常。
   - `*.workers.dev` 網址無法存取。
   - 上傳一張演唱會封面，確認 `/images/...` 可正常顯示。

---

## 四、演唱會封面改用 R2 儲存

### 現況
- **歌曲封面**：完全依 `youtube_video_id` 組 YouTube 縮圖網址（`maxres` → `sd` → `hq` → 佔位 SVG 降級），不存任何圖片；比例由 `songs.cover_aspect` 控制。**此部分不改**。
- **演唱會封面**：`concerts.cover_image_url` 是手動貼上的外部網址，後端只做 trim 就存。載入失敗時前端會改用歌單中已連結歌曲的 YouTube 縮圖拼成視覺。
- **問題**：外部網址可能失效或擋盜連；沒有上傳功能。

### 設計
1. **啟用 NuxtHub blob**：`nuxt.config.ts` 的 `hub` 加上 `blob: true`。
   - 本機 `pnpm dev`：自動使用 `fs` driver，檔案存在 `.data/blob/`。
   - Cloudflare：自動使用 `cloudflare-r2` driver，讀取 `BLOB` 綁定（見 5.2 的 `r2_buckets`）。
   - 程式一律 `import { blob } from 'hub:blob'`，兩邊不用寫分支。
2. **上傳 API**：`POST /api/uploads/concert-cover`（multipart）。
   - 因為是 POST，自動受第二節第 3 點的 middleware 保護。
   - 以 `ensureBlob(file, { maxSize: '5MB', types: ['image/jpeg', 'image/png', 'image/webp'] })` 驗證。**不允許 SVG**：SVG 可內嵌 script，由同網域送出時有 XSS 風險。
   - `blob.put('concerts/cover.<ext>', file, { addRandomSuffix: true, contentType: file.type })` 依 `file.type` 動態決定副檔名（`.webp` / `.png` / `.jpg`）並存成不重複檔名，回傳 `/images/<pathname>`。
3. **讀取路由**：`server/routes/images/[...pathname].get.ts`，呼叫 `blob.serve(event, pathname)`。
   - 檔名帶隨機後綴、內容不會變，可設 `Cache-Control: public, max-age=31536000, immutable`。
   - 加上 `X-Content-Type-Options: nosniff`。
   - 只允許讀取 `concerts/` 前綴，避免變成任意檔案讀取入口。
4. **資料庫不改 schema**：`cover_image_url` 存相對路徑（例如 `/images/concerts/cover-1a2b3c4d.webp`）。前端本來就把它當 `<img src>`，外部網址也照舊支援。
5. **管理頁**：`upload/concerts/new.vue` 的封面欄位旁加「上傳圖片」按鈕。
   - 前端先用 canvas 縮到長邊 1600px 左右並轉 WebP，再上傳，可省空間與流量。
   - 上傳成功後把回傳路徑填入 `form.cover_image_url`，沿用現有預覽。
6. **舊圖清理**：`PATCH` 換掉封面、或 `DELETE` 演唱會時，若舊值以 `/images/concerts/` 開頭，剝除 `/images/` 前綴取得 R2 object key，並先確認沒有其他演唱會仍參照該網址後，再呼叫 `blob.del()`（失敗只記 log，不阻擋主要操作）。

### 注意事項
- **本機與線上的圖不同步**：`db:pull` 只拉資料庫，本機會拿到 `/images/...` 路徑但 `.data/blob/` 沒有檔案。前端既有的降級機制會改顯示歌曲縮圖，不會破圖；需要時可另寫 `pnpm blob:pull`（`wrangler r2 object get`）。
- **選用：既有外部封面轉存**：可寫一次性腳本把現有外部網址的圖下載後上傳 R2，避免日後失效。
- **費用**：R2 免出站流量費，免費額度對個人站封面用量綽綽有餘（實際額度以 Cloudflare 官方定價頁為準）。
- **日後升級**：流量變大時，可改為 R2 bucket 綁定自訂網域（例如 `img.<網域>`）直接由 Cloudflare CDN 提供，不經過 Worker；`cover_image_url` 改存完整網址即可。

### 待辦
- [x] `hub.blob: true` + `wrangler.jsonc` 加 `r2_buckets`
- [x] `POST /api/uploads/concert-cover`
- [x] `server/routes/images/[...pathname].get.ts`
- [x] 管理頁上傳按鈕與前端縮圖轉檔
- [x] PATCH／DELETE 時清理舊圖
- [ ] （選用）`pnpm blob:pull`、既有外部封面轉存腳本

---

## 五、選用：用 Cloudflare Access 遮住 `/upload*` 頁面

- **做法**：在 Zero Trust 面板建立 Application，保護 `<網域>/upload*`，只允許自己的 Email（OTP 或 Google／GitHub 登入）。免費方案即可，**不需改任何程式碼**。
- **限制**：Nuxt 站內導覽（client-side navigation）不會重新向伺服器請求 HTML，因此 Access 只擋得住「直接輸入網址進 `/upload`」。**真正保護資料的是 API 的 Bearer Token**，Access 在這裡只是遮住管理介面。
- **若啟用 Access**：`workers_dev` 必須保持關閉（5.2 已設定），否則可繞過自訂網域（也就繞過 Access）直接存取 Worker。

---

## 六、目前不做、但保留的升級路線

當出現以下需求時，再考慮升級為「Access 全權擋關」方案：
- 想要「登入一次即可，不用在管理頁貼 token」；
- 出現第二位管理者，需要個別撤銷或稽核紀錄。

**升級做法**：
1. 寫入 API 搬到 `/api/admin/*`，Access 同時保護 `/upload*` 與 `/api/admin/*`，未登入的寫入請求在 Cloudflare Edge 就被擋掉。
2. `requireAdminAuth` 加上 `Cf-Access-Jwt-Assertion` JWT 驗簽（以 Access 的 JWKS 公鑰驗證）。
3. Bot 改用 Access Service Token（`CF-Access-Client-Id` / `CF-Access-Client-Secret`），或保留 Bearer Token 走不受 Access 保護的 `/api/agent/*`。

現行的 Bearer Token + middleware 設計不會阻礙這條升級路線。

---

## 七、本機開發的其他選項（備忘）

- **直連遠端 D1**：`@nuxthub/core` 支援 `d1-http` driver，設定 `NUXT_HUB_CLOUDFLARE_ACCOUNT_ID`、`NUXT_HUB_CLOUDFLARE_DATABASE_ID`、`NUXT_HUB_CLOUDFLARE_API_TOKEN` 並把 `hub.db.driver` 設為 `d1-http` 後，`pnpm dev` 可直接讀寫線上 D1。缺點是有網路延遲，且容易誤改正式資料；若要用，建議另開一個 dev 專用 D1。
- **模擬 Workers Runtime**：`pnpm build:cf` 後以 `wrangler dev` 在本機跑模擬的 Workers + 本機模擬 D1／R2，用於排查只在 Cloudflare 上出現的問題。
