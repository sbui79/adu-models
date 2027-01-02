"""Puts the shared header and footer (shell.py) and the clean page design (clean.css) on every page. Always the last build step; safe to re-run. Standard library only.
  python3 site-build/clean_patch.py [--root FOLDER]
The home page and looks/ are made by build_studio.py; here they get the current header and footer, and the looks their show-one-group buttons, so the two tools never undo each other.
Every script and style address gets a version (shell.stamp), so an update reaches visitors at once.
Page addresses, titles, canonicals and structured data are not touched."""
import glob, html, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import shell, room_tags
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if "--root" in sys.argv: ROOT = os.path.abspath(sys.argv[sys.argv.index("--root") + 1])
os.chdir(ROOT)
def read(p): return open(p, encoding="utf8").read()
def one(t, a, b): assert t.count(a) == 1, (t.count(a), a[:70]); return t.replace(a, b)
def cut(t, pat): m = re.search(pat, t, re.S); assert m, pat; return t.replace(m[0], "", 1), m[0]

DISC = "As an Amazon Associate I earn from qualifying purchases."
KINDS = {"models": "model", "ideas": "idea", "guides": "guide", "renovation-ideas": "reno", "calculator": "calc", "looks": "studio", "design-studio": "studio"}
ROOTKIND = {"index.html": "studio", "customize.html": "cz", "stager-studio.html": "stager", "compare.html": "compare", "quiz.html": "quiz", "tag-your-room.html": "tag"}
def kind(p):
    if p == "ideas/compact-coffee-station.html": return "coffee"
    return KINDS[p.split("/")[0]] if "/" in p else ROOTKIND.get(p, "text")
def frame(p, t):
    d = shell.base(p); k = kind(p)
    # stylesheets: the shared header first, clean.css last so it wins over the older ones
    t = re.sub(r'<link rel="stylesheet" href="[^"]*\b(?:clean|shell)\.css(?:\?v=\w+)?">\n?', "", t)
    css = f'{shell.css(p)}<link rel="stylesheet" href="{d}clean.css">'
    t = t.replace("</head>", css + "</head>", 1) if "</head>" in t else t.replace("</style>\n", "</style>\n" + css + "\n", 1); assert css in t, p
    # page type on <body>, so clean.css can adjust one kind of page
    if "<body" in t: t = re.sub(r"<body[^>]*>", f'<body class="pg-{k}">', t, count=1)
    else: t = one(t, css + "\n", f'{css}\n<body class="pg-{k}">')
    # header
    if "<!--shell:top-->" not in t:
        t = re.sub(r'<a class="skip".*?</a>\s*', "", t, flags=re.S)
        if k == "stager": t = one(t, "<header>", '<header class="bar"></header>\n<header class="sthead">')
        t, n = re.subn(r'<header class="(?:bar|top wrap)">.*?</header>', "<!--shell:top--><!--/shell:top-->", t, count=1, flags=re.S); assert n == 1, p
    t = re.sub(r"<main(?![^>]*\bid=)", '<main id="main"', t, count=1); assert 'id="main"' in t, p
    # footer
    if "<!--shell:end-->" not in t:
        if "<footer" not in t: t = t.replace("</main>", "</main>\n<footer></footer>", 1)
        t, n = re.subn(r"<footer\b.*?</footer>", "<!--shell:end--><!--/shell:end-->", t, count=1, flags=re.S); assert n == 1, p
    t = shell.refresh(p, t)
    # scripts
    t = re.sub(r'<script (?:defer )?src="[^"]*\b(?:clean|studio/app)\.js(?:\?v=\w+)?"></script>', "", t)
    return one(t, "<!--/shell:end-->", f'<!--/shell:end-->{shell.js(p)}<script src="{d}clean.js"></script>')

def model(t):
    # first screen: picture, name, size, one button; the description, price and disclosure follow
    h = re.search(r'<div class="herotxt">.*?</div>\s*</section>', t, re.S)[0]; n = h
    n = re.sub(r'\s*<p class="small"><a href="\.\./(?:index|customize)\.html#m\d+">Change the style or budget of this list</a></p>', "", n) # the same link is in the list section
    n, cta = cut(n, r'\s*<p class="cta">.*?</p>'); n, chips = cut(n, r'\s*<p class="chips">.*?</p>'); n = one(n, "</h1>", "</h1>" + chips + cta)
    n, disc = cut(n, r'\s*<p class="mut small disc1">.*?</p>'); i = n.rindex("</div>"); n = n[:i].rstrip() + disc + "\n  " + n[i:]
    t = one(t, h, n)
    t, plan = cut(t, r'<section id="plan">.*?</section>\n?'); t = one(t, '<section id="rooms">', plan + '<section id="rooms">')
    # one hint above the pictures instead of the same hint under each, with the disclosure for people who land here
    t = t.replace(" · tap the picture to enlarge, tap a + to shop it", "")
    t = re.sub(r'<h2>Room pictures</h2>(?:<p class="mut">.*?</p>)?(?:<p class="mut small disc1">.*?</p>)?', f'<h2>Room pictures</h2><p class="mut">Tap a + to shop that piece, or the picture to enlarge it.</p><p class="mut small disc1">{DISC}</p>', t, count=1, flags=re.S)
    # the two extra product groups become two more folded rows in the room list
    m = re.search(r'<!--g:small--><section id="small"><h2>(.*?)</h2>(.*?)</section><!--/g:small-->', t, re.S)
    if m: t = one(t, m[0], ""); t = add(t, f'<!--g:small--><details class="room" id="small"><summary><h3>Small finishing pieces</h3></summary>{m[2]}</details><!--/g:small-->')
    m = re.search(r'<section id="ideas"><h2>(.*?)</h2>(.*?)</section>\n?', t, re.S)
    if m: t = one(t, m[0], ""); t = add(t, f'<details class="room" id="ideas"><summary><h3>More ideas by category</h3></summary>{m[2]}</details>')
    t = re.sub(r'(<section id="furnish"><h2>[^<]*</h2>)(?:<p class="mut small disc1">.*?</p>)?', rf'\1<p class="mut small disc1">{DISC}</p>', t, count=1)
    t = t.replace('<p><a class="btn" href="../downloads/', '<p><a class="btn ghost" href="../downloads/')
    # small copies for the "more models" cards (the full files are up to 650 KB each)
    i = t.index('<section id="more">'); return t[:i] + re.sub(r'src="\.\./img/(m\d+-ext\.jpg)"', r'src="../img/thumbs/\1"', t[i:])
def add(t, block): # after the last room in the list, before the price note; small pieces always come before "Shop by idea"
    i = t.index('<section id="furnish">'); idea = t.find('<details class="room" id="ideas">', i)
    j = idea if 'id="small"' in block and idea > 0 else t.index('<p class="mut small"><b>Affiliate disclosure:</b>', i)
    return t[:j].rstrip() + "\n  " + block + "\n  " + t[j:]

def reno(t):
    t = t.replace("Concept image by our team, for inspiration", "Concept image, not a photo of a real home").replace("Concept images by our team for design inspiration", "Concept images, not photos of real homes, for design inspiration")
    t = t.replace("Our team made these pictures; they are not photos of real homes, and the items in them are not specific products.", "These are concept pictures, not photos of real homes, and the items in them are not specific products.")
    t = t.replace('<p class="hint">Tap or hover a numbered marker to shop it</p>', f'<p class="hint">Tap a number to shop that piece. {DISC}</p>')
    # cards use the small pictures that already exist for each page
    def small(m):
        th = f"img/thumbs/{m[2]}-{m[3]}.jpg"; return f'{m[1]}{th}"' if os.path.exists("renovation-ideas/" + th) else m[0]
    return re.sub(r'(<a class="(?:mc|mc other|pnl|pnl next)" href="[^"]*"><img src=")img/([\w-]+)/(\d+)\.jpg[^"]*"', small, t)

PAGES = sorted(p for p in glob.glob("*.html") + glob.glob("*/*.html") if not p.startswith(("site-build/", "google")))
if __name__ == "__main__":
    n = 0
    for p in PAGES:
        o = t = read(p); k = kind(p); t = shell.refresh(p, t) if k == "studio" else frame(p, t)
        if k == "model": t = room_tags.model(model(t))
        if p.startswith("looks/"): t = room_tags.look(t)
        if k == "reno": t = reno(t)
        t = shell.stamp(p, t)
        if t != o: open(p, "w", encoding="utf8").write(t); n += 1
    print("shared design:", n, "of", len(PAGES), "pages changed")
