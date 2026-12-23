"""Crawl WonChun's public storefront category pages into a product catalogue (public data only).
Usage: python -I crawl.py home.html out.json"""
import html, json, re, sys, time, urllib.request

sys.stdout.reconfigure(encoding="utf-8")
BASE = "https://www.wonchunltd.co.nz/store/wonchun/product-list/"
home = open(sys.argv[1], encoding="utf-8").read()

cats = {}
for u, t in re.findall(r'<a[^>]+href="https://www\.wonchunltd\.co\.nz/store/wonchun/product-list/([\d/]+)"[^>]*>(.*?)</a>', home, re.S):
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
    if t and u not in cats:
        cats[u] = t


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def money(s):
    m = re.search(r"NZ\$\s*([\d,]+\.\d{2})", s)
    return round(float(m.group(1).replace(",", "")) * 100) if m else None


products = {}
for path, name in cats.items():
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Mozilla/5.0 (InnoPro demo catalogue)"})
    try:
        page = urllib.request.urlopen(req, timeout=90).read().decode("utf-8", "replace")
    except Exception as e:  # keep going on one bad category
        print("FAIL", path, e, flush=True)
        continue
    n = 0
    for card in page.split('class="product home-product-box"')[1:]:
        m = re.search(r"product-details/(\d+)", card)
        if not m:
            continue
        pid = m.group(1)
        img = re.search(r'longDesc="([^"]+)"', card)
        title = re.search(r'class="home-product-title">(.*?)</span>', card, re.S)
        prices = re.findall(r'<span class="home-special-price( cross)?">(.*?)</span>', card, re.S)
        now = [money(p) for c, p in prices if not c and money(p)]
        was = [money(p) for c, p in prices if c and money(p)]
        promo = re.search(r'<div class="promotion">(.*?)</div>\s*</div>', card, re.S)
        disc = re.search(r'class="discount"[^>]*>(.*?)</', card, re.S)
        tags = [clean(t) for t in re.findall(r'<span class="[^"]*">(.*?)</span>', promo.group(1), re.S)] if promo else []
        p = products.setdefault(pid, {"id": pid, "name": clean(title.group(1)) if title else "",
                                      "price": now[0] if now else None, "was": was[0] if was else 0,
                                      "img": img.group(1).rsplit("/", 1)[-1] if img else "",
                                      "disc": clean(disc.group(1)) if disc else "", "tags": [], "cats": []})
        p["cats"].append(path)
        p["tags"] = sorted(set(p["tags"]) | {t for t in tags if t})
        n += 1
    print(f"{path:8} {name:16} {n:4} cards | total {len(products)}", flush=True)
    time.sleep(1.5)

json.dump({"categories": cats, "products": list(products.values())}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
print("saved", len(products), "products")
