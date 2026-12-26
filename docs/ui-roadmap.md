# UI 開發原則與待辦筆記（UI Roadmap）

> **定位說明**：本文件記錄本專案的 UI 一致性開發原則、元件收斂策略，以及目前版面與功能修整期間先暫存的介面優化與整體動畫想法，供後續逐頁調整與重構時對照。

---

## 一、核心設計與元件收斂原則

### 1. 重用靠「元件」與「設計 Token」，不靠複製貼上

- **維持自研 `editorial` 設計系統**：不引入大型外部 UI 庫（如 Nuxt UI），避免為了客製外觀而與預設主題對抗；持續以 `app/assets/css/main.css` 的 CSS 變數（`--ink-*`、`--accent`、`--rule*`、`--bg-elevated`、`--radius-control`、`--radius-card`）為唯一視覺基準。
- **跨頁重複即收斂**：同一種互動元件一旦在多處出現（或包含 `aria-pressed`、`disabled`、`loading`、焦點層級等狀態與無障礙邏輯），就抽成單一來源（輕量 `Ui*` 元件或 `main.css` 的 `@layer components`），不要在各頁的 `<style scoped>` 或 inline `style=""` 各自複製一份。
- **避免命名與數值飄移**：修頁面時優先沿用既有 class 與變數，不再新增同義別名（例如已存在的 `.input-editorial`／`.editorial-input` 雙別名），圓角統一使用 `--radius-control`／`--radius-card`，不混寫 `rounded-[2px]`、`rounded-[1px]`、`rounded-sm`。

### 2. 避免過早抽象：採「先定案、再收斂」的漸進節奏

- **前台展示頁（專屬版面多）**：先專心將單頁視覺與操作細節修到滿意，不在收尾前大面積重構全站；待視覺定案後再統一收斂。
- **後台編輯頁（`app/pages/upload/*`，5 頁結構高度重複）**：若只是零星修 bug 就直接改；若規劃全面翻修這 5 頁的排版與按鈕體驗，則**先抽共用元件再動工**，避免逐頁修正長出 5 種不同寫法。
- **漸進式替換**：基礎元件建立後，從新頁面或正在修改的頁面開始採用，不必一次強迫改寫全站所有既有 `<button>`。

### 3. 互動與無障礙基線（參考 `UiSegmentedControl.vue`）

- 清楚的鍵盤 `:focus-visible` 外框（相連元件需提升 `z-index` 避免焦點框被相鄰邊框遮擋）。
- Hover 效果限定在 `@media (hover: hover) and (pointer: fine)`，避免觸控裝置殘留 hover 態。
- 觸控裝置（`@media (pointer: coarse)`）互動熱區維持至少 `44px`。
- 動態過場與微縮按壓回饋一律尊重 `prefers-reduced-motion`。

---

## 二、UI 元件與 Token 收斂待辦（待頁面穩定或翻修編輯頁時執行）

### 1. Tailwind Token 接線

- **關聯檔案**：`tailwind.config.ts`、`app/assets/css/main.css`
- **目標**：將 `--ink-*`、`--accent*`、`--rule*`、`--bg-elevated`、`--band-*`、`--radius-control`、`--radius-card` 註冊至 `tailwind.config.ts`，讓頁面可以直接寫語意化 class（如 `text-ink-secondary`、`border-rule`、`rounded-control`），逐步減少手寫 inline `style="..."` 與 `rounded-[var(...)]`。

### 2. 高頻基礎元件清單（`app/components/Ui*.vue`）

- **已建立**：
  - `UiSegmentedControl.vue`：相連細框選項切換群組（已用於首頁與曲庫頁；後續可評估是否讓播放頁的同款切換也對齊）。
- **待收斂候選**（可善用專案已安裝的 `class-variance-authority` 與 `app/utils/index.ts` 的 `cn()`）：
  - `UiButton.vue`：整併 `.btn-editorial`、`.btn-editorial-primary`、`.btn-editorial-accent`、淺藍 `soft`（`--accent-soft`）與危險按鈕，支援 `to` 轉 `NuxtLink`，統一高度與 `disabled`／`loading` 狀態。
  - `UiSectionCard.vue`：整併 `.surface-card` 與編輯頁重複手寫的區塊卡片外框、內距與標題列。
  - `UiPageHeader.vue`：統一編輯頁上方的「返回連結＋英文小標＋主標題＋右側操作按鈕區」。
  - `UiField.vue`：統一表單的 label、`.editorial-input` 與錯誤／提示文字。

### 3. 大檔拆解與清理（長期維護）

- 待前台與編輯頁功能完全穩定後，可將較大型頁面（如 `app/pages/player/[id].vue`、`app/pages/upload/lyrics/new.vue`）依功能區塊拆出子元件，並整併 `main.css` 中殘留的重複別名（如 `.input-editorial`／`.editorial-input`）。

---

## 三、整體動畫與過場

### 1. 首頁焦點曲目：點擊鏡面封面先還原再跳轉

- **關聯檔案**：`app/pages/index.vue`、`app/assets/css/main.css`
- **想法**：使用者點擊首頁焦點曲目的《藍色時期》鏡面封面（`.lenticular-box`）時，先播放「鏡面條紋平滑合回完整原圖」的收束動畫，再銜接跳轉至 `/player/[id]` 播放頁。
- **延伸考量**：
  - 屆時可評估搭配 View Transitions API，讓還原後的封面自然過場銜接到播放頁的影片／封面區域。
  - 需尊重 `prefers-reduced-motion: reduce`（啟用減少動態時直接跳轉，不延遲導覽），並留意延遲時間需夠短以免影響操作俐落感。

---

## 四、品牌識別、個人足跡與 SEO 規劃

### 1. 全站頁尾（Footer / Colophon）

- **關聯檔案**：`app/app.vue`（預計新增共用 `AppFooter.vue`）
- **想法**：以獨立刊物／實體場刊版權頁的克制風格，在全站最底端補上細線收束的頁尾，留下站主署名與個人存在感。
- **待討論內容**：
  - 署名形式（英文名／ID／筆名）與一句話網站定位。
  - 是否放入外部個人連結（GitHub / Threads / IG 等）或獨立的「關於音帖（`/about`）」頁面入口。
  - 是否補上簡短的版權與歌詞／影片來源註記。

### 2. 首頁 Hero 標語與標題層級（已初版上線，可持續微調）

- **關聯檔案**：`app/pages/index.vue`、`app/composables/usePageSeo.ts`、`nuxt.config.ts`
- **已完成**：站名改為 `Live & Loop`、首頁加入刊頭列（`<h1>` 標語「走過的現場，反覆聽著的歌」＋右側 `by Hsiehmin` 與場次／曲數統計），焦點曲目歌名改為 `<h2>` 並同步更新全站 `SITE_NAME` 與 JSON-LD 作者資訊。

### 3. SEO 基礎設施與個人記憶延伸（後續評估）

- **SEO 補齊**：全站動態 `useSeoMeta`（`description`、`og:*`、封面分享圖）、`robots.txt` 排除 `/upload`、動態 `sitemap.xml`、JSON-LD（`WebSite` / `MusicRecording` / `MusicEvent`）。
- **個人記憶延伸想法**：演出場刊的散場手記與曲序眉批、單曲播放頁自動串連「曾在哪場演出現場聽過」的紀念足跡、以及私心收錄曲的簡短聽歌筆記。
