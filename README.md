# 旺群購物｜智能導購 Demo（網頁版）

InnoPro 為旺群購物（WonChun Trading Limited）製作的智能導購示意網站。外觀沿用旺群官網，商品、價格、圖片取自官網公開頁面（2026-12-23，848 款）。

- **全部可以點**：商品分類（43 個）、分類頁（排序、只看特價、載入更多）、商品頁、購物車、結帳（示意）、訂單、會員中心、頁尾說明頁，全部在站內，不會跳到旺群正式網站。
- **智能搜尋**：俗稱、簡體、英文都對得到旺群的品名（餃子／饺子／dumpling → 水餃）。打一整句需求時，由 Claude 從 848 款商品裡推薦。
- **幫我挑**：打一句話（「三個人吃火鍋，80 元內，不吃牛」），Claude 配好一組，每樣說明理由，可以換一款、移除、加回、追問（「換成不辣的」）。下拉選單則用本地規則從這波特價配。
- **以圖找商品**（搜尋框的照相機）：上傳或拍下團購海報、廣告截圖、商品照片（最多 3 張，瀏覽器先縮圖），Claude 找出裡面的商品。圖片只轉給 Claude 辨識，本站不保存。群裡複製的廣告文字直接貼進搜尋框也可以。
- **本週團購組合**（「秒殺團購」頁最上面）：整組配好，可以換一款、直接加入購物車。
- **分享這一組**：產生文字和連結（`?s=商品編號.數量_…&source=wechat`），貼到微信、LINE、Facebook，點開就是同一組。
- **不下單、不付款**：結帳只在瀏覽器留一筆示意訂單。事件紀錄只存在這個瀏覽器（頁尾「提案檢視：事件紀錄」）。

## 檔案

| 路徑 | 內容 |
|---|---|
| `public/` | 網站（純靜態 HTML/CSS/JS） |
| `public/catalog.js` | 全站商品目錄（公開資料：品名、價格、分類、圖片檔名） |
| `public/assets/p/` | 商品圖片（400px） |
| `public/search.js` | 本地搜尋：同義詞、簡轉繁、英文 |
| `public/specials.js` | 特價配組規則（沒有 Claude 時用） |
| `api/guide.js` | Vercel serverless function：呼叫 Claude，回傳商品 id |
| `api/_catalog.json` | 同一份目錄，給 function 放進 prompt |
| `scripts/` | 本地預覽、更新目錄的腳本 |

## 部署到 Vercel

1. Vercel → **Add New… → Project** → 匯入 GitHub `robinAKL/wonchunltd`。
2. Framework Preset 選 **Other**，其餘不用改（`vercel.json` 已設定輸出目錄 `public`、function 逾時 60 秒）。
3. **Settings → Environment Variables** 加上：
   - `ANTHROPIC_API_KEY`：Claude Console（https://platform.claude.com）→ API Keys → Create Key 建立的 key（Production 和 Preview 都勾）。key 不分模型，同一把 key 可以用 Sonnet、Opus 等所有模型。
   - （選填）`CLAUDE_MODEL`：預設 `claude-sonnet-5-6`。想換模型只改這個變數再 Redeploy，不用改程式。
4. 重新部署（Deployments → Redeploy）。打開網址，「幫我挑」右上角顯示 **Claude 智能導購** 就是連上了；顯示「本地規則模式」表示沒有讀到 key，網站照樣能用，只是改用本地規則。

> 網址是公開的，任何人都能使用小幫手，會用到 API 額度。function 有每個 IP 10 分鐘 30 次的基本限制；建議在 Claude Console 為這把 key 設定每月花費上限。
> 每次提問約 4.8 萬 input tokens（整份目錄，啟用 prompt caching，5 分鐘內重複使用只算快取價）。用 Claude Sonnet 5.6 約 US$0.02／次；閒置 5 分鐘後第一問約 US$0.13。

## 本地預覽

```bash
npm install
ant auth login        # 或設定 ANTHROPIC_API_KEY；ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm run dev           # http://127.0.0.1:8791
npm test              # 特價規則、配送規則、目錄與搜尋
```

`node scripts/try-guide.mjs "想做台式早餐"` 可以直接測一次小幫手（會用到額度）。

## 更新商品與價格

```bash
# 1 先存一份官網首頁（分類清單從這裡讀）
curl -s https://www.wonchunltd.co.nz/store/wonchun/ -o home.html
# 2 逐一抓分類頁（每頁間隔 1.5 秒）
python -I scripts/crawl-storefront.py home.html catalog_raw.json
# 3 下載新圖片到 public/assets/p/（已存在的會跳過；之後可用任何工具縮到 400px）
python -I scripts/download-images.py catalog_raw.json public/assets/p
# 4 產生 public/catalog.js 和 api/_catalog.json
node scripts/build-catalog.mjs catalog_raw.json
```

這個 repo 是公開的：只放官網公開資料。ERP 的成本、庫存、顧客資料與任何金鑰都不要放進來。
