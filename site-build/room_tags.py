"""Describes the markers on the room looks and the plan pages as Pixel Layers documents (format: pixel-layers/core.js) and adds the buttons that show one group at a time.
Called by clean_patch.py, the last build step. The markers on the page are the source: nothing here adds, moves or renames one, and no software finds pieces in a picture."""
import html, json, os, re
GROUPS = [("furniture", "Furniture"), ("lighting", "Lighting"), ("textiles", "Textiles"), ("decor", "Decor"), ("appliances", "Appliances")]
# The looks sort their pieces into these lists (build_studio.py); the buttons use the same sorting, with shorter names.
LISTS = {"Furniture & fixtures": "furniture", "Lighting": "lighting", "Textiles": "textiles", "Decor & plants": "decor", "Appliances & tech": "appliances"}
# The plan pages use item keys from customize.html. A key that is missing here stops the build, so a new marker cannot end up in the wrong group unnoticed.
KEYS = {"furniture": "sofa coffee console chair shelf stools bed nightstands dresser vanity bench bistro desk deskchair sidetable ottoman wallshelf medcab closetorg kcart barcart",
        "lighting": "floorlamp lamps pendants sconce olights desklamp string pathlights", "textiles": "rug bedding curtains towels bathmat pillows throws pillowsbed sheets showercurtain outrug doormat",
        "decor": "plant lart bart mirror vmirror planters baskets candles wallclock boards hooks housenum cookware canisters dishes bathset hamper",
        "appliances": "tv speakers fridge range micro hood dishwasher kettle toaster espresso mixer wd coffeemaker airfryer lock doorbell thermostat soundbar winefridge"}
GROUP = {k: g for g, ks in KEYS.items() for k in ks.split()}
def document(name, w, h, items):  # items: (id, label, x, y, group)
    return {"format": "pixel-layers/document", "formatVersion": "0.2", "photo": {"width": w, "height": h, "name": name}, "engine": {"version": "0.2"}, "reviews": [],
            "layers": [{"id": g, "title": t, "kind": "recorded", "status": "ok", "source": {"plugin": "page-markers", "models": [], "settings": {}},
                        "items": [{"id": i, "label": l, "score": None, "scoreType": None, "region": None, "attributes": {"at": [round(x / 100, 4), round(y / 100, 4)]}} for i, l, x, y, k in items if k == g]}
                       for g, t in GROUPS if any(k == g for *_, k in items)]}
def size(f):
    """Width and height of a JPEG or a plain lossy WebP, from the file itself."""
    b = open(f, "rb").read(); i = 2
    if b[:4] == b"RIFF": assert b[12:16] == b"VP8 ", f; return tuple(int.from_bytes(b[k:k + 2], "little") & 0x3fff for k in (26, 28))
    while b[i + 1] not in (0xc0, 0xc1, 0xc2): i += 2 + int.from_bytes(b[i + 2:i + 4], "big")
    return int.from_bytes(b[i + 7:i + 9], "big"), int.from_bytes(b[i + 5:i + 7], "big")
def block(docs, first, p, names={}):
    n = {g: sum(len(l["items"]) for d in docs for l in d["layers"] if l["id"] == g) for g, _ in GROUPS}
    b = "".join(f'<button type="button" aria-pressed="{"true" if g == "all" else "false"}" data-layer="{g}">{html.escape(names.get(g, t))}</button>' for g, t in [("all", first)] + [x for x in GROUPS if n[x[0]]])
    data = json.dumps(docs, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return (f'<!--pl:tags--><div class="pl-bar"><div role="group" aria-label="Show on the picture">{b}</div><a class="pl-mark" href="{p}tag-your-room.html#pixel-layers">Powered by Pixel Layers</a></div>'
            f'<script type="application/json" class="pl-doc">{data}</script><!--/pl:tags-->')
def strip(t):
    t = re.sub(r"<!--pl:tags-->.*?<!--/pl:tags-->\n?", "", t, flags=re.S)
    return re.sub(r'<link rel="stylesheet" href="[^"]*pixel-layers/pixel-layers\.css[^"]*">|<script defer src="[^"]*pixel-layers/groups\.js[^"]*"></script>', "", t)
def assets(t, p):
    t, n = re.subn(r'(<link rel="stylesheet" href="[^"]*studio/shell\.css)', lambda m: f'<link rel="stylesheet" href="{p}pixel-layers/pixel-layers.css">' + m[1], t, count=1); assert n == 1
    return t.replace("</body>", f'<script defer src="{p}pixel-layers/groups.js"></script></body>', 1)
def look(t):
    t = strip(t); dots = re.findall(r'<button class="dot" data-number="(\d+)" data-item="([^"]*)"[^>]*style="--x:([\d.]+)%;--y:([\d.]+)%"', t); group = {}
    for name, rows in re.findall(r'<details name="category"><summary>([^<(]+) \(\d+\)(.*?)</details>', t, re.S):
        for n in re.findall(r'class="item" data-number="(\d+)"', rows): group[n] = LISTS[html.unescape(name)]
    assert dots and {d[0] for d in dots} == set(group), "a look has a marker without a list"
    photo = re.search(r'<div class="scene"><img [^>]*src="\.\./([^"?]+)', t)[1]
    doc = document(os.path.splitext(os.path.basename(photo))[0], *size(photo), [(n, html.unescape(l), float(x), float(y), group[n]) for n, l, x, y in dots])
    a = '<div class="line hint">'; assert t.count(a) == 1
    t = t.replace(a, block([doc], "Main pieces", "../", {v: k for k, v in LISTS.items()}) + "\n" + a)
    b = '</details></section></div><a class="more"'; assert t.count(b) == 1
    return assets(t.replace(b, '</details><!--pl:tags--><a class="more" href="../tag-your-room.html">Tag a photo of your own room</a><!--/pl:tags--></section></div><a class="more"'), "../")
def model(t):
    t = strip(t); docs = []
    for name, w, h, rest in re.findall(r'<div class="hotwrap"[^>]*><button class="enl"[^>]*><img src="\.\./img/([\w-]+)\.jpg" width="(\d+)" height="(\d+)"[^>]*></button>(.*?)</figure>', t, re.S):
        items = [(k, html.unescape(l)[:1].upper() + html.unescape(l)[1:], float(x), float(y), GROUP[k]) for k, x, y, l in re.findall(r'<button class="hot" type="button" data-k="(\w+)" style="left:([\d.]+)%;top:([\d.]+)%" aria-label="Show matching products for the ([^"]*)"', rest)]
        if items: docs.append(document(name, int(w), int(h), items))
    a = '<div class="gal">'; assert docs and t.count(a) == 1
    return assets(t.replace(a, block(docs, "All pieces", "../") + a), "../")
