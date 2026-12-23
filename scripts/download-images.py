import json, os, sys, time, urllib.request
d = json.load(open(sys.argv[1], encoding="utf-8"))
out = sys.argv[2]
ok = fail = skip = 0
for p in d["products"]:
    f = p["img"]
    if not f or "/" in f or ".." in f:
        continue
    dst = os.path.join(out, f)
    if os.path.exists(dst) and os.path.getsize(dst) > 0:
        skip += 1; continue
    url = "https://www.wonchunltd.co.nz/images/website_thumbnail/1/" + f
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (InnoPro demo catalogue)"}), timeout=60).read()
        if data[:3] in (b"\xff\xd8\xff",) or data[:8] == b"\x89PNG\r\n\x1a\n" or data[:4] == b"RIFF" or data[:6] in (b"GIF87a", b"GIF89a"):
            open(dst, "wb").write(data); ok += 1
        else:
            fail += 1; print("not an image", f, flush=True)
    except Exception as e:
        fail += 1; print("FAIL", f, e, flush=True)
    time.sleep(0.15)
print("ok", ok, "skip", skip, "fail", fail)
