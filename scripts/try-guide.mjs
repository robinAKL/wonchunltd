// 直接呼叫 api/guide.js 測試一次（會用到 Claude API 額度）。用法：node scripts/try-guide.mjs "想煮火鍋，60 元內，不吃牛"
import handler from "../api/guide.js";
const text = process.argv[2] || "想煮火鍋，60 元內，不吃牛";
const t0 = Date.now();
const res = { status(c) { this.code = c; return this; }, json(o) { console.log(this.code, ((Date.now() - t0) / 1000).toFixed(1) + "s"); console.log(JSON.stringify(o, null, 1)); } };
await handler({ method: "POST", headers: {}, socket: {}, body: JSON.stringify({ text, mode: process.argv[3] || "guide" }) }, res);
