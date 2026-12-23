// Build public/catalog.js and api/_catalog.json from the storefront crawl (public data only).
// Usage: node scripts/build-catalog.mjs <catalog_raw.json>
import fs from "node:fs";
const raw = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const cats = Object.entries(raw.categories).map(([path, name]) => ({ path, name }));
const products = raw.products
  .filter(p => p.price > 0 && p.name)
  .map(p => ({
    id: p.id,
    n: p.name.replace(/\s+/g, " ").trim(),
    p: p.price,
    w: p.was || 0,
    d: p.disc || "",
    i: p.img ? "assets/p/" + p.img : "",
    c: [...new Set(p.cats)],
    s: p.tags.includes("特價") || !!p.was,
    t: p.tags.filter(t => t !== "特價" && !/折扣$/.test(t)),
  }))
  .sort((a, b) => +a.id - +b.id);
const out = { updated: "2026-12-23", categories: cats, products };
fs.writeFileSync("public/catalog.js", "window.WonChunCatalog=" + JSON.stringify(out) + ";\n");
fs.writeFileSync("api/_catalog.json", JSON.stringify(out));
console.log("products", products.length, "specials", products.filter(p => p.s).length, "bytes", JSON.stringify(out).length);
