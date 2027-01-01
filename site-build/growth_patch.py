#!/usr/bin/env python3
"""Traffic and shopping patch for the built pages. Safe to re-run: each added block sits between <!--g:name--> markers and is replaced, not stacked.
Run from anywhere:  python3 -I site-build/growth_patch.py [--root SITE_DIR] [--date YYYY-MM-DD]
site-build/build_models.mjs runs it as its last step. Run it by hand after a renovation rebuild, because that writes pages without these blocks.
Needs macOS `sips` for the small look thumbnails (only made when missing). Standard library only, no network."""
import glob, html, json, os, re, subprocess, sys
from urllib.parse import quote
ROOT = os.path.abspath(sys.argv[sys.argv.index("--root") + 1]) if "--root" in sys.argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SITE = "https://sbui79.github.io/adu-models/"; BRAND = "ADU and Interior Designs"; TAG = "homedesign0bc-20"
E = lambda s: html.escape(s, quote=True)
read = lambda p: open(p, encoding="utf-8").read()
before = {}  # page text before this run, so the final count lists only real changes
PINS = json.load(open("data/pin-media.json"))  # tall 2:3 pin pictures already published in sbui79/adu-pins; Save links offer these instead of square pictures
def write(p, t):
    old = read(p) if os.path.exists(p) else None
    before.setdefault(p, old)
    if old != t:
        open(p, "w", encoding="utf-8").write(t)
def block(name, inner): return f"<!--g:{name}-->{inner}<!--/g:{name}-->"
def strip(t, name): return re.sub(rf"<!--g:{name}-->.*?<!--/g:{name}-->", "", t, flags=re.S)
def one(t, old, new):
    assert t.count(old) == 1, (t.count(old), old[:90]); return t.replace(old, new)
def amazon(q): return f"https://www.amazon.com/s?k={quote(q)}&amp;tag={TAG}"
def save(page, media, desc):
    u = "https://www.pinterest.com/pin/create/button/?url=" + quote(SITE + page, safe="") \
        + "&media=" + quote(media if media.startswith("http") else SITE + media, safe="") + "&description=" + quote(desc[:480], safe="")
    return f'<a class="pinsave" data-adu-event="save_click" href="{E(u)}" target="_blank" rel="noopener nofollow" aria-label="Save to Pinterest: {E(desc.split(".")[0][:90])} (opens in new tab)">Save to Pinterest</a>'

# ---------- renovation looks: caption, item count, thumbnail ----------
LOOKS = {}
def looks(slug):
    if slug not in LOOKS:
        t, d = read(f"renovation-ideas/{slug}.html"), {}
        for m in re.finditer(r'<section class="idea-block" id="idea-(\d+)">(.*?)</section>', t, re.S):
            b = m[2]; cap = html.unescape(re.search(r'<h2>(?:<span class="num">[^<]*</span>)?(.*?)</h2>', b, re.S)[1]).strip()
            img = re.search(r'<img src="(img/[^"?]+)', b)[1]; n = re.search(r'Shop this look · (\d+) items', b)
            d[int(m[1])] = dict(cap=cap, img="renovation-ideas/" + img, n=int(n[1]) if n else 0)
        LOOKS[slug] = d
    return LOOKS[slug]
def thumb(slug, k):
    src = looks(slug)[k]["img"]; out = f"renovation-ideas/img/thumbs/{slug}-{os.path.basename(src)}"
    if not os.path.exists(out):
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(["sips", "-Z", "480", "-s", "formatOptions", "68", src, "--out", out], check=True, capture_output=True)
    return out
def room_cards(title, intro, refs):
    """refs: ("reno", slug, look) or ("model", file, picture, alt, label)"""
    c = ""
    for r in refs:
        if r[0] == "reno":
            l = looks(r[1])[r[2]]; cap = l["cap"].rstrip(".")
            c += f'<a class="roomcard" href="../renovation-ideas/{r[1]}.html#idea-{r[2]}"><img src="../{thumb(r[1], r[2])}" alt="" width="480" height="360" loading="lazy"><b>{E(cap)}</b><span>Shop this look · {l["n"]} items</span></a>'
        else:
            c += f'<a class="roomcard" href="../models/{r[1]}#rooms"><img src="../img/{r[2]}.jpg" alt="" width="480" height="360" loading="lazy"><b>{E(r[3])}</b><span>{E(r[4])}</span></a>'
    return f'<section class="rooms3"><h2>{title}</h2><p class="mut small">{intro}</p><div class="roomcards">{c}</div></section>'
AI_NOTE = "AI-generated concept images, not photos of real homes. Tap a picture to see every piece in it."

# ---------- layout idea pages ----------
R = lambda s, n: ("reno", s, n)
IDEAS = {  # slug: (room looks, small add-on pieces as (name, search), related ideas)
"bed-in-a-10x10-bedroom": ([R("guest-and-multifunction-rooms",4), R("primary-bedroom-staging",1), R("guest-and-multifunction-rooms",3)],
  [("Under-bed storage bins","under bed storage bins with lids"),("Queen sheet set","queen sheet set cotton"),("Blackout curtains, 84 in","blackout curtains 84 inch 2 panels")], ["closet-hanging-heights","curtain-rod-height","what-a-swing-door-costs"]),
"sofa-and-tv-in-a-12x14-living-room": ([R("small-living-spaces",5), R("small-living-spaces",2), R("living-room-staging",3)],
  [("Throw pillow covers, set of 4","throw pillow covers 18x18 set of 4"),("Knit throw blanket","knit throw blanket for couch"),("Cord cover for a wall TV","tv cord cover wall")], ["rug-size-for-a-12x14-living-room","layers-of-light","gallery-wall-spacing"]),
"single-wall-kitchen-with-island": ([R("kitchen-remodels",1), R("budget-kitchen-refresh",4), R("kitchen-remodels",5)],
  [("Island pendant lights, pair","kitchen island pendant lights set of 2"),("Anti-fatigue kitchen mat","anti fatigue kitchen mat"),("Under-cabinet lights","under cabinet lighting plug in")], ["pantry-shelf-heights","dining-nook-for-four","compact-coffee-station"]),
"what-a-swing-door-costs": ([R("closets-and-dressing-rooms",1), R("laundry-and-utility-rooms",1), R("closets-and-dressing-rooms",3)],
  [("Hinge-pin door stops","hinge pin door stop"),("Over-door shoe organizer","over the door shoe organizer"),("Soft-close kit for barn doors","barn door soft close kit")], ["laundry-nook-clearances","closet-hanging-heights","bed-in-a-10x10-bedroom"]),
"work-from-home-nook-4x5": ([R("home-offices-and-libraries",2), R("home-offices-and-libraries",3), R("guest-and-multifunction-rooms",2)],
  [("Cable management box","cable management box"),("Monitor stand with storage","monitor stand riser with storage"),("Chair mat","desk chair mat hard floor")], ["desk-nook-layout","layers-of-light","bed-in-a-10x10-bedroom"]),
"porch-seating-for-two": ([R("exterior-and-curb-appeal",5), R("front-porch-and-entry",2), R("front-porch-and-entry",6)],
  [("Outdoor side table","small outdoor side table"),("Solar lanterns","outdoor solar lanterns"),("Outdoor rug, 4 x 6","outdoor rug 4x6")], ["entry-drop-zone","layers-of-light","dining-nook-for-four"]),
"kids-corner-in-the-living-room": ([R("playrooms-and-activity-rooms",1), R("playrooms-and-activity-rooms",2), R("playrooms-and-activity-rooms",4)],
  [("Toy storage bins","toy storage bins fabric cubes"),("Furniture anchor straps","furniture anti tip straps"),("Washable play rug","washable kids play rug")], ["kids-coat-and-shoe-zone","sofa-and-tv-in-a-12x14-living-room","rug-size-for-a-12x14-living-room"]),
"rug-size-for-a-12x14-living-room": ([R("small-living-spaces",3), R("living-room-staging",1), R("staging-details-and-styling",2)],
  [("Rug corner grippers","rug corner grippers"),("Throw pillow covers, set of 4","throw pillow covers 18x18 set of 4"),("Floor lamp","floor lamp living room")], ["sofa-and-tv-in-a-12x14-living-room","layers-of-light","curtain-rod-height"]),
"curtain-rod-height": ([R("primary-bedroom-staging",2), R("living-room-staging",1), R("design-styles-and-color-palettes",5)],
  [("Curtain tiebacks","curtain tiebacks holdbacks"),("Curtain rod brackets","curtain rod brackets extra long"),("Handheld fabric steamer","handheld garment steamer")], ["gallery-wall-spacing","layers-of-light","bed-in-a-10x10-bedroom"]),
"gallery-wall-spacing": ([R("architectural-details-and-lighting",1), R("design-styles-and-color-palettes",1), R("staging-details-and-styling",2)],
  [("Picture ledge shelves","picture ledge shelf set"),("Damage-free hanging strips","picture hanging strips damage free"),("Botanical art prints","botanical wall art prints set")], ["layers-of-light","sofa-and-tv-in-a-12x14-living-room","curtain-rod-height"]),
"layers-of-light": ([R("small-living-spaces",1), R("primary-bedroom-staging",4), R("architectural-details-and-lighting",5)],
  [("Plug-in dimmer for lamps","plug in lamp dimmer"),("LED strip lights, warm white","led strip lights warm white"),("Smart plugs","smart plug")], ["curtain-rod-height","gallery-wall-spacing","sofa-and-tv-in-a-12x14-living-room"]),
"dining-nook-for-four": ([R("dining-and-breakfast-nooks",5), R("dining-and-breakfast-nooks",4), R("dining-and-breakfast-nooks",6)],
  [("Chair cushions, set of 4","dining chair cushions set of 4"),("Placemats","placemats set of 4"),("Table runner","table runner linen")], ["single-wall-kitchen-with-island","layers-of-light","rug-size-for-a-12x14-living-room"]),
"desk-nook-layout": ([R("home-offices-and-libraries",1), R("home-offices-and-libraries",5), R("home-offices-and-libraries",4)],
  [("Desk drawer organizer","desk drawer organizer trays"),("Cork board","cork board for home office"),("File cabinet under desk","under desk file cabinet")], ["work-from-home-nook-4x5","layers-of-light","closet-hanging-heights"]),
"closet-hanging-heights": ([R("closets-and-dressing-rooms",3), R("closets-and-dressing-rooms",4), R("closets-and-dressing-rooms",6)],
  [("Closet lights, motion sensor","motion sensor closet light rechargeable"),("Shelf dividers","closet shelf dividers"),("Shoe rack","stackable shoe rack closet")], ["entry-drop-zone","pantry-shelf-heights","bed-in-a-10x10-bedroom"]),
"entry-drop-zone": ([R("mudrooms-and-drop-zones",3), R("mudrooms-and-drop-zones",5), R("mudrooms-and-drop-zones",6)],
  [("Door mat","indoor door mat washable"),("Key and mail holder","key and mail holder for wall"),("Umbrella stand","umbrella stand entryway")], ["kids-coat-and-shoe-zone","closet-hanging-heights","laundry-nook-clearances"]),
"pantry-shelf-heights": ([R("pantry-and-kitchen-storage",3), R("pantry-and-kitchen-storage",4), R("coffee-station",4)],
  [("Pantry canisters with labels","pantry canisters airtight set with labels"),("Can rack organizer","can rack organizer pantry"),("Label maker","label maker")], ["single-wall-kitchen-with-island","closet-hanging-heights","compact-coffee-station"]),
"kids-coat-and-shoe-zone": ([R("mudrooms-and-drop-zones",1), R("mudrooms-and-drop-zones",3), R("mudrooms-and-drop-zones",6)],
  [("Storage baskets for cubbies","storage baskets for cubbies"),("Name labels for hooks","kids name labels hooks"),("Washable entry rug","washable entryway rug")], ["entry-drop-zone","kids-corner-in-the-living-room","laundry-nook-clearances"]),
"laundry-nook-clearances": ([R("laundry-and-utility-rooms",1), R("laundry-and-utility-rooms",4), R("laundry-and-utility-rooms",3)],
  [("Anti-vibration pads","washing machine anti vibration pads"),("Wall-mounted drying rack","wall mounted drying rack laundry"),("Slim rolling laundry cart","slim rolling laundry cart")], ["what-a-swing-door-costs","entry-drop-zone","closet-hanging-heights"]),
}
def nav(active): # same header as every other page, taken from a guide page so it can never drift
    h = re.search(r'<header class="bar">.*?</header>', read("guides/index.html"), re.S)[0].replace(' aria-current="page"', "")
    return one(h, f'href="../{active}/"', f'href="../{active}/" aria-current="page"')
FOOT = re.search(r"<footer>.*?</footer>", read("guides/index.html"), re.S)[0]
PTAG = re.search(r"<!-- Pinterest Tag -->.*?<!-- end Pinterest Tag -->", read("guides/index.html"), re.S)[0]
VERIFY = re.search(r'<meta name="p:domain_verify"[^>]*>', read("guides/index.html"))[0]
def head(path, title, desc, img, kind="article", crumbs=()):
    url = SITE + path
    ld = [{"@context":"https://schema.org","@type":"WebPage","name":title,"description":desc,"url":url,"isPartOf":{"@type":"WebSite","name":BRAND,"url":SITE}},
          {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i,"name":n,"item":SITE+u} for i,(n,u) in enumerate(crumbs,1)]}]
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
{VERIFY}
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{url}">
<meta property="og:type" content="{kind}"><meta property="og:site_name" content="{BRAND}"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{E(img)}"><meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="stylesheet" href="../model.css"><link rel="stylesheet" href="../growth.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{PTAG}
"""
g1 = lambda p, t: re.search(p, t, re.S)[1]
def idea_page(slug):
    p = f"ideas/{slug}.html"; t = read(p); rel = f"ideas/{slug}.html"
    title = html.unescape(g1(r"<title>(.*?)</title>", t)); desc = html.unescape(g1(r'<meta name="description" content="(.*?)"', t)); img = html.unescape(g1(r'og:image" content="(.*?)"', t))
    h1 = html.unescape(g1(r"<h1>(.*?)</h1>", t)); lead = html.unescape(g1(r'<p class="lead">(.*?)</p>', t))
    svg = g1(r'<div class="dia">\s*(<svg.*?</svg>)', t); rules = g1(r"<h2>Rules of thumb</h2>(<ul>.*?</ul>)", t)
    if "growth.css" in t: pieces = re.findall(r'<li data-core><div class="it"><b>(.*?)</b></div><div class="ln"><a class="amz" href="(.*?)"', t)
    else: pieces = [(n, u.replace("&amp;", "&").replace("&", "&amp;")) for n, u in re.findall(r'<div><span>(.*?)</span><span><a class="amz" href="(.*?)"', t)]
    assert pieces and all(f"tag={TAG}" in u for _, u in pieces), slug
    rooms, extra, rel_ideas = IDEAS[slug]
    li = lambda n, u, core: f'<li{" data-core" if core else ""}><div class="it"><b>{n}</b></div><div class="ln"><a class="amz" href="{u}" rel="sponsored noopener" target="_blank" aria-label="{n} on Amazon (opens in new tab)">Shop on Amazon</a></div></li>'
    items = "".join(li(n, u, 1) for n, u in pieces); more = "".join(li(E(n), amazon(q), 0) for n, q in extra)
    names = {s: html.unescape(g1(r"<h1[^>]*>(.*?)</h1>", read(f"ideas/{s}.html"))).rstrip(".") for s in rel_ideas}
    links = "".join(f'<a class="idea" href="{s}.html"><b>{E(n)}</b></a>' for s, n in names.items())
    body = f"""</head><body>{nav("ideas")}<main><nav class="crumbs" aria-label="Breadcrumb"><a href="../">{BRAND}</a> › <a href="./">Layout ideas</a> › <span>{E(h1)}</span></nav>
<h1>{E(h1)}</h1><p class="lead">{E(lead)}</p>
<div class="ideatop"><figure class="diafig"><div class="dia">{svg}</div><figcaption>Concept diagram, drawn to scale</figcaption>{save(rel, img, title + ". " + desc + " Concept diagram of common rules of thumb, not for construction.")}</figure>
<section id="shop" class="ideashop"><h2>Shop this layout</h2><p class="mut small disc1">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links that open a search for that kind of item.</p><ul class="items compact">{items}</ul></section></div>
<section id="rules"><h2>Rules of thumb</h2>{rules}</section>
{room_cards("See it in a finished room", AI_NOTE, rooms)}
<section id="extras"><h2>Small pieces that finish it</h2><ul class="items compact two">{more}</ul></section>
<section id="related"><h2>More layout ideas</h2><div class="ideas">{links}</div></section>
<p class="mut small">Concept diagram of common rules of thumb for design inspiration, not for construction. Check your local rules and a licensed professional for permits and code. Sizes and prices vary by product.</p>
</main>{FOOT}<a class="stickyshop" href="#shop">Shop this layout · {len(pieces)} pieces</a></body></html>
"""
    write(p, head(rel, title, desc, img, crumbs=((BRAND,""),("Layout ideas","ideas/"),(h1,rel))) + body)

def idea_index():
    p = "ideas/index.html"; t = read(p); rows = re.findall(r'<h2>((?:ADU layout|Home decor|Storage) ideas)</h2>(.*?)(?=<h2>|<p class="(?:small|mut small)">|</main>)', t, re.S); out = ""
    assert len(rows) == 3
    for h, b in rows:
        c = ""
        for s, n in re.findall(r'href="([\w-]+)\.html"[^>]*>(?:<img[^>]*>)?(?:<b>)?([^<]+)</', b):
            if s not in IDEAS: continue   # the coffee page is added to Storage below
            r = IDEAS[s][0][0]; c += f'<a class="roomcard" href="{s}.html"><img src="../{thumb(r[1], r[2])}" alt="" width="480" height="360" loading="lazy"><b>{n}</b></a>'
        if h.startswith("Storage"): r = ("coffee-station", 3); c += f'<a class="roomcard" href="compact-coffee-station.html"><img src="../{thumb(*r)}" alt="" width="480" height="360" loading="lazy"><b>A small-space coffee station</b></a>'
        out += f"<h2>{h}</h2><div class=\"roomcards\">{c}</div>"
    title = "Small space layout ideas with sizes: rugs, sofas, kitchens, storage"
    desc = "Nineteen small-space layout ideas with measurements: bed placement, sofa and TV spacing, kitchen aisles, rug sizes, curtain height and storage."
    body = f"""</head><body>{nav("ideas")}<main><nav class="crumbs" aria-label="Breadcrumb"><a href="../">{BRAND}</a> › <span>Layout ideas</span></nav><h1>Home decor and layout ideas</h1><p class="lead">One idea at a time, drawn to scale with common rules of thumb: layouts, rugs, curtains, lighting, storage and more for small homes and ADUs.</p>
{out}
<p class="mut small">Diagrams are concepts for design inspiration, not for construction. Pictures are AI-generated concept images. As an Amazon Associate I earn from qualifying purchases.</p></main>{FOOT}</body></html>
"""
    write(p, head("ideas/", title, desc, SITE + "renovation-ideas/img/small-living-spaces/02.jpg", "website", ((BRAND,""),("Layout ideas","ideas/"))) + body)

def social(path, t):
    """og:site_name everywhere (Pinterest article Rich Pins), plus the stylesheet for the new blocks."""
    t = strip(t, "meta")
    add = f'<meta property="og:site_name" content="{BRAND}">' if 'og:site_name' not in t else ""
    return one(t, '<meta property="og:title"', block("meta", add) + '<meta property="og:title"') if add else t
def css(t, depth="../"):
    return t if "growth.css" in t else one(t, '<link rel="stylesheet" href="../model.css">', '<link rel="stylesheet" href="../model.css"><link rel="stylesheet" href="../growth.css">')

# ---------- guides ----------
M = lambda f, pic, name, label: ("model", f, pic, name, label)
GUIDES = {
"living-room-shopping-list": [R("small-living-spaces",5), R("small-living-spaces",2), M("cottage-600-sq-ft-adu.html","m2-living","Cottage living room, 600 sq ft","See the plan and shop it")],
"kitchen-shopping-list": [R("budget-kitchen-refresh",1), R("coffee-station",3), R("pantry-and-kitchen-storage",3)],
"bedroom-shopping-list": [R("guest-and-multifunction-rooms",3), R("primary-bedroom-staging",1), R("primary-bedroom-staging",2)],
"bathroom-shopping-list": [R("small-bathrooms-and-powder-rooms",1), R("small-bathrooms-and-powder-rooms",3), R("small-bathrooms-and-powder-rooms",4)],
"entry-and-laundry-shopping-list": [R("mudrooms-and-drop-zones",3), R("laundry-and-utility-rooms",1), R("laundry-and-utility-rooms",4)],
"patio-and-porch-shopping-list": [R("exterior-and-curb-appeal",5), R("front-porch-and-entry",2), R("outdoor-living-and-landscaping",6)],
"housewarming-gifts-for-a-new-guest-house": [R("coffee-station",3), R("home-bar",1), R("front-porch-and-entry",2)],
"how-to-furnish-a-small-adu": [M("modern-studio-480-sq-ft-adu.html","m1-living","Modern Studio living room, 480 sq ft","See the plan and shop it"), R("small-living-spaces",1), R("guest-and-multifunction-rooms",3)],
"adu-furniture-ideas": [R("small-living-spaces",6), R("small-living-spaces",4), R("guest-and-multifunction-rooms",4)],
"backyard-guest-house-ideas-on-a-budget": [M("cottage-600-sq-ft-adu.html","m2-living","Cottage living room, 600 sq ft","See the plan and shop it"), R("budget-kitchen-refresh",2), R("guest-and-multifunction-rooms",3)],
"400-sq-ft-tiny-house-furniture-layout": [M("tiny-house-420-sq-ft-adu.html","m12-living","Tiny House living room, 420 sq ft","See the plan and shop it"), M("tiny-house-420-sq-ft-adu.html","m12-bedroom","Tiny House bedroom, 420 sq ft","See the plan and shop it"), R("small-living-spaces",1)],
"adu-vs-tiny-house": [M("tiny-house-420-sq-ft-adu.html","m12-ext","The Tiny House, 420 sq ft","See the plan"), M("cottage-600-sq-ft-adu.html","m2-ext","The Cottage, 600 sq ft","See the plan"), M("l-shaped-560-sq-ft-adu.html","m3-ext","The L-Shaped, 560 sq ft","See the plan")],
}
def guide(slug):
    p = f"guides/{slug}.html"; t = css(strip(read(p), "rooms")); t = social(p, t)
    i = t.index("</h1>"); j = min(k for k in (t.find("<h2", i), t.find("<h3", i)) if k > 0)
    title = "See the two home types" if slug == "adu-vs-tiny-house" else "See these pieces in a room"
    write(p, t[:j] + block("rooms", room_cards(title, AI_NOTE, GUIDES[slug])) + t[j:])
def guide_index():
    p = "guides/index.html"; t = social(p, css(read(p)))
    for s, refs in GUIDES.items():
        r = refs[0]; src = thumb(r[1], r[2]) if r[0] == "reno" else f"img/{r[2]}.jpg"
        t = t.replace(f'<a class="idea" href="{s}.html"><b>', f'<a class="idea pic" href="{s}.html"><img src="../{src}" alt="" width="480" height="360" loading="lazy"><b>')
    write(p, t)

DISC = block("disc", '<p class="mut small disc1">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links.</p>')
def after_heading(t, pat):
    """Disclosure directly under the heading the shop bar lands on, above the first button."""
    t, n = re.subn(pat, lambda m: m[1] + DISC, strip(t, "disc"), count=1); assert n == 1, pat
    return t
# phones: a picture without + markers (the floor plan) opens wider than the screen, to drag around
LB_OLD = r"""body.textContent='';body.appendChild(c);cap.textContent=fig.querySelector('figcaption').textContent.split(' · ')[0]+(layer?' · tap a + to shop it':'');
lb.hidden=false;"""
LB_NEW = r"""body.textContent='';body.classList.toggle('pan',!layer);c.classList.toggle('pan',!layer);body.appendChild(c);cap.textContent=fig.querySelector('figcaption').textContent.split(' · ')[0]+(layer?' · tap a + to shop it':matchMedia('(max-width:640px)').matches?' · drag to see the whole '+(fig.classList.contains('planfig')?'plan':'picture'):'');
lb.hidden=false;body.scrollTop=body.scrollLeft=0;"""

# ---------- model pages ----------
SMALL = ["throws","hooks","bathmat","canisters","towels","baskets","hangers","doormat"]
def model(p):
    t = read(p); slug = os.path.basename(p); rel = "models/" + slug
    for b in ("small","sticky"): t = strip(t, b)
    t = re.sub(r'<a class="pinsave".*?</a>', "", t, flags=re.S); t = social(p, css(t))
    name = g1(r"<h1>The (.*?): a", t); size = g1(r'<p class="chips"><span>(\d+ sq ft)</span>', t)
    mid = g1(r'class="heroimg" src="\.\./img/(m\d+)-ext\.jpg"', t); calc = re.search(r'<a class="btn ghost" data-adu-event="cta_calc_click".*?</a>', t)[0]
    t = re.sub(r'<p class="cta">.*?</p>', f'<p class="cta"><a class="btn" href="#top5">Shop this home\'s furniture</a><a class="btn ghost" href="#plan">See the floor plan</a>{calc}</p>\n    <p class="small"><a href="../index.html#{mid}">Change the style or budget of this list</a></p>'
               if f'href="../index.html#{mid}">Change the style' not in t else lambda m: m[0], t, count=1, flags=re.S)
    # floor plan before the shopping strip: visitors from floor plan pins see the plan, then what to buy for it
    plan = re.search(r'<section id="plan">.*?</section>\n?', t, re.S)[0]; t = t.replace(plan, ""); t = one(t, '<section id="top5"', plan + '<section id="top5"')
    t = re.sub(r'(<figure class="planfig">(?:(?!</figure>).)*?<img [^>]*?) loading="lazy"', r"\1", t, count=1, flags=re.S)
    t = after_heading(t, r'(<section id="top5"[^>]*><h2>[^<]*</h2>)')
    t = t.replace("As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links and open a search for this kind of item in the finish shown, not one exact product. Prices are estimates.",
                  "Amazon buttons open a search for this kind of item in the finish shown, not one exact product. Prices are estimates.")
    if LB_NEW not in t: t = one(t, LB_OLD, LB_NEW)
    # save links: one per room picture and one for the plan
    def fig(m):
        f = m[0]; im = re.search(r'src="\.\./(img/[^"]+)"', f)[1]; label = re.sub(r" · .*", "", re.sub("<[^>]+>", "", re.search(r"<figcaption>(.*?)</figcaption>", f, re.S)[1]))
        what = f"{name} ADU floor plan, {size}, with room sizes. Concept plan, not for construction." if "-plan" in im else f"{label} of the {name}, a {size} backyard ADU concept. AI-generated image with a furnishing list and sizes."
        return f.replace("</figure>", save(rel + ("#plan" if "-plan" in im else ""), PINS.get(os.path.basename(im)[:-4], im), what) + "</figure>")
    t = re.sub(r'<figure(?: class="planfig")?><div class="hotwrap".*?</figure>', fig, t, flags=re.S)
    li = ""
    for k in SMALL:
        m = re.search(rf'<li id="it-{k}"><div class="it"><b>(.*?)</b><span class="mut">(.*?)</span>.*?(<a class="amz".*?</a>)', t, re.S)
        li += f'<li><div class="it"><b>{m[1]}</b><span class="mut">{m[2]}</span></div><div class="ln">{m[3].replace(">Amazon</a>", f""" aria-label="{m[1]} on Amazon (opens in new tab)">Shop on Amazon</a>""")}</div></li>'
    small = f'<section id="small"><h2>Small finishing pieces</h2><p class="mut">Easy first buys in this home\'s colors. Amazon buttons are affiliate links and open a search for that kind of item.</p><ul class="items compact two">{li}</ul></section>'
    t = one(t, '<section id="furnish"', block("small", small) + '<section id="furnish"')
    t = one(t, "</main>", "</main>" + block("sticky", '<a class="stickyshop" href="#top5">Shop this home: start with 5</a>'))
    write(p, t)

# ---------- renovation pages ----------
def reno(slug):
    p = f"renovation-ideas/{slug}.html"; t = strip(read(p), "save"); t = social(p, t)
    t = t if "growth.css" in t else one(t, '<link rel="stylesheet" href="reno.css">', '<link rel="stylesheet" href="reno.css"><link rel="stylesheet" href="../growth.css">')
    t = after_heading(t, r'(<section id="shop"><h2>[^<]*</h2>)')
    for k, l in looks(slug).items():
        # the small jump pictures used to load the full-size files
        th = thumb(slug, k); t = re.sub(rf'(<a href="#idea-{k}"><img src=")[^"]+(")', rf'\g<1>{th.replace("renovation-ideas/", "")}\g<2>', t, count=1)
        s = save(f"renovation-ideas/{slug}.html", PINS.get(f"{slug}#{k}", l["img"]), l["cap"].rstrip(".") + ". AI-generated concept image with every piece itemized.")
        t = re.sub(rf'(<p class="lookcta"><a class="shoplook" href="#look-{k}">.*?</a>)', lambda m: m[1] + block("save", s), t, count=1, flags=re.S)
    write(p, t)

# ---------- measurement: if pages are added here, privacy.html must name them ----------
GC = '<script src="{d}calculator/analytics.js"></script><script data-goatcounter="https://adu-interiordesigns.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>'
def analytics():
    fs = ["index.html","compare.html","quiz.html"] + [f for d in ("guides","ideas","renovation-ideas") for f in sorted(glob.glob(d + "/*.html"))]
    for p in fs:
        t = read(p)
        if "goatcounter.com/count" not in t:
            i = t.rindex("</body>"); write(p, t[:i] + GC.format(d="../" if "/" in p else "") + t[i:])

if __name__ == "__main__":
    for s in IDEAS: idea_page(s)
    idea_index()
    for s in GUIDES: guide(s)
    guide_index()
    for p in sorted(glob.glob("models/*.html")): model(p)
    for p in sorted(glob.glob("renovation-ideas/*.html")):
        if not p.endswith("index.html"): reno(os.path.basename(p)[:-5])
    for p in ("index.html","compare.html","quiz.html","renovation-ideas/index.html"): write(p, social(p, read(p)))
    for p in ("index.html","ideas/compact-coffee-station.html"):  # affiliate links that were missing rel="sponsored"
        write(p, re.sub(r'(<a (?![^>]*rel=)[^>]*href="https://www\.amazon\.com/[^"]*"[^>]*)>', r'\1 rel="sponsored noopener" target="_blank">', read(p)))
    analytics()
    if "--date" in sys.argv:
        d, t = sys.argv[sys.argv.index("--date") + 1], read("sitemap.xml"); assert re.fullmatch(r"\d{4}-\d\d-\d\d", d)
        write("sitemap.xml", re.sub(r"(<loc>[^<]*/(?:models|ideas|guides|renovation-ideas)/[^<]*</loc><lastmod>)[^<]+", rf"\g<1>{d}", t))
    print(sum(read(p) != t for p, t in before.items()), "files changed")
