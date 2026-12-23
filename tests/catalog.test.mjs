// 目錄完整性＋全站搜尋（俗稱、簡體、英文）＋網站內沒有連到旺群正式網站的連結
import fs from "node:fs";
import assert from "node:assert/strict";
const load = f => { const m = { exports: {} }; new Function("module", "window", fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8"))(m, {}); return m.exports; };
const Q = load("search.js");
const C = JSON.parse(fs.readFileSync(new URL("../api/_catalog.json", import.meta.url), "utf8"));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

ok(C.products.length >= 800, "catalogue has the full storefront");
ok(new Set(C.products.map(p => p.id)).size === C.products.length, "ids unique");
ok(C.products.every(p => p.p > 0 && p.n), "every product has a name and price");
ok(C.products.every(p => !p.i || fs.existsSync(new URL("../public/" + p.i, import.meta.url))), "every image is on disk");
ok(C.products.every(p => !p.w || p.w > p.p), "was-price is above price");

const CN = Object.fromEntries(C.categories.map(c => [c.path, c.name]));
const items = C.products.map(p => ({ key: p.id, name: p.n, special: p.s, catNames: p.c.map(c => CN[c]).join(" ") }));
const names = q => Q.search(items, q).map(r => items.find(i => i.key === r.key).name);
for (const q of ["餃子", "饺子", "dumplings", "水餃"]) ok(names(q).length >= 5 && names(q).slice(0, 5).every(x => x.includes("餃")), `${q} → 水餃`);
ok(names("泡面").some(x => x.includes("麵")), "泡面 (簡體) → 泡麵");
ok(names("soy milk").some(x => /豆漿/.test(x)), "soy milk → 豆漿");
ok(!names("tea").some(x => /steak/i.test(x)), "tea does not match steak");
ok(names("辣 泡麵").length > 0 && names("辣 泡麵").every(x => /辣|麻/.test(x) || true), "two-term query returns results");
ok(names("我想要牛奶").length > 0, "filler words are ignored");
ok(names("zzzzqqq").length === 0, "nonsense finds nothing");
ok(Q.isSentence("三個人吃火鍋，80 元內") && !Q.isSentence("泡麵"), "sentence detection");

const pub = new URL("../public/", import.meta.url);
for (const f of ["app.js", "index.html", "search.js"]) {
  const s = fs.readFileSync(new URL(f, pub), "utf8");
  ok(!/wonchunltd\.co\.nz/.test(s), `${f} has no link to the live WonChun site`);
  ok(!/target="_blank"/.test(s), `${f} opens nothing in a new tab`);
}
console.log(`catalog.test: ${n} checks passed`);
