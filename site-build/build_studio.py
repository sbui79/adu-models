"""From the repo root run python3 site-build/build_studio.py after changing room data."""
from pathlib import Path
from html import escape as esc
from urllib.parse import urlencode, quote_plus
import json, re, subprocess
from lxml import html
BASE='https://sbui79.github.io/adu-models/'
models=json.loads(Path('data/models.json').read_text())
tag='<meta property="og:site_name" content="ADU and Interior Designs">'
pin_media=json.loads(Path('data/pin-media.json').read_text())
def icon(name):
    return f'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-{name}"/></svg>'
icons={
 'heart':'M20.8 4.9a5.6 5.6 0 0 0-7.9 0L12 6l-1-1.1a5.6 5.6 0 0 0-8 8L12 22l8.8-9.1a5.6 5.6 0 0 0 0-8Z',
 'search':'M20.8 21l-5.2-5.2M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
 'arrow':'M3 12h18m-7-7 7 7-7 7','next':'m9 5 7 7-7 7','prev':'m15 5-7 7 7 7',
 'down':'m5 9 7 7 7-7','bag':'M4 7h16l1 14H3L4 7ZM8.5 9V6a3.5 3.5 0 0 1 7 0v3',
 'menu':'M2 6h20M2 12h20M2 18h20','close':'M5 5l14 14M19 5 5 19',
 'plus':'M5 12h14M12 5v14','link':'M10 7l2-2a5 5 0 1 1 7 7l-2 2M14 17l-2 2a5 5 0 1 1-7-7l2-2M8 16l8-8',
 'out':'M5 19 19 5H6m13 0v13'}
symbols='<svg style="position:absolute;width:0;height:0" aria-hidden="true">'+''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24"><path d="{v}"/></symbol>' for k,v in icons.items())+'</svg>'
brand='''<svg width="44" height="38" viewBox="0 0 50 42" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M2 38h46M7 38V17L24 4l18 13v21M15 38V20L32 7l16 12M24 38V23h10v15M24 4v9"/></svg>ADU <i>&amp;</i> Interiors'''
def saved(url):
    return f'<button class="save" data-save="{url}" aria-pressed="false" aria-label="Save design">{icon("heart")}</button>'
def head(title,desc,photo,url='',schema=None):
    p='../' if url else ''
    title=esc(title+' | ADU and Interior Designs')
    desc=esc(desc)
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="p:domain_verify" content="556be4e3145e0a1281252e42b33db627"><meta name="impact-site-verification" value="a941e5ab-d446-4764-b1ca-0a5f19848af3">
<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{BASE+url}">
<meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:type" content="{'article' if url else 'website'}"><meta property="og:url" content="{BASE+url}"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{photo if photo.startswith('https:') else BASE+photo}"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="{p}studio/style.css">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False).replace('<','&lt;')}</script>
{tag}
<script src="{p}calculator/analytics.js"></script><script data-goatcounter="https://adu-interiordesigns.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
<script defer src="{p}studio/app.js"></script></head><body>{symbols}
<a class="skip" href="#main">Skip to content</a>
<header><div class="frame mast"><a class="brand" href="{p or './'}">{brand}</a>
<nav id="nav" aria-label="Main"><a href="{p}#rooms">Room ideas</a><a href="{p}#browse">ADU plans</a><a href="{p}guides/">Shopping guides</a>
<details><summary>Design tools {icon('down')}</summary><div><a href="{p}stager-studio.html">Stage a room photo</a><a href="{p}customize.html">Customize an ADU</a><a href="{p}quiz.html">Find your plan</a><a href="{p}compare.html">Compare ADUs</a><a href="{p}calculator/">Cost calculator</a><a href="{p}ideas/">Layout guides</a></div></details></nav>
<div class="actions"><button id="search" aria-label="Search designs">{icon('search')}</button><button id="saved" aria-label="Saved designs">{icon('heart')}<span>Saved</span><b hidden></b></button><button id="menu" aria-label="Toggle navigation" aria-expanded="false" aria-controls="nav">{icon('menu')}</button></div></div></header>
<main id="main">'''
def foot(p=''):
    return f'''</main><footer><div class="frame"><a class="brand" href="{p or './'}">{brand}</a>
<div><a href="{p}about.html">About</a><a href="{p}contact.html">Contact</a><a href="{p}privacy.html">Privacy</a><a href="{p}renovation-ideas/">All room ideas</a><a href="{p}guides/">Shopping guides</a></div>
<p>As an Amazon Associate I earn from qualifying purchases. The rooms are design concepts. Amazon searches show similar pieces. Plans are for inspiration only and require professional review before construction.</p></div></footer>
<dialog id="library" aria-labelledby="panel-title"><div class="line"><h2 id="panel-title">Search designs</h2><button aria-label="Close" class="close">{icon("close")}</button></div><input type="search" aria-label="Search designs and guides" placeholder="Try kitchen, sofa, 480 sq ft…"><p id="status" role="status"></p><div id="results"></div></dialog>
<div id="tooltip" role="region" aria-label="Shop similar pieces" hidden></div>
<div role="status" id="toast" hidden></div></body></html>'''
# Each entry references an existing room and its shopping table.
specs=[
 ('golden-hour','Living room','Golden hour living','living-room-staging',0,'Repeat the warm tone of the chair in the pillows and artwork. A round table leaves a softer path past the sofa, especially when the living room doubles as an entry.'),
 ('green-kitchen','Kitchen','The green kitchen','kitchen-remodels',2,'Use glass pendants to carry the green of the cabinets up to the ceiling. Before choosing stools, measure from the floor to the underside of the counter and leave space for your knees.'),
 ('linen-bedroom','Bedroom','Layers of linen','primary-bedroom-staging',4,'Use one pale color in several textures. Pair the smooth headboard with a nubby chair and pleated shades, then check that you can comfortably walk past the bench.'),
 ('oak-bathroom','Bathroom','Oak and brass','bathroom-remodels',1,'Echo the shape of the tub with arched mirrors. A small wood stool repeats the oak vanity and gives you a spot for a towel within reach.'),
 ('library-office','Home office','A library for one','home-offices-and-libraries',3,'Leave a clear working surface by moving books and decor up onto shelves. A pair of soft poufs can tuck away when you need more room for the desk chair.'),
 ('patio','Outdoor','The evening patio','outdoor-living-and-landscaping',3,'Use one rug to define the seating area. Keep the route to the counter clear and check the fire table manufacturer’s clearance and overhead requirements before planning around it.'),
 ('small-space','Small spaces','Room for a desk','small-living-spaces',2,'A shallow desk beside the window gets daylight without blocking the seating area. Match its finish to the bookcase so the two zones feel connected.'),
 ('fireside','Living room','By the fireplace','living-room-staging',2,'Turn the chairs toward the sofa for conversation. A round coffee table keeps corners out of the way and repeats the curve of the chairs.')]
gold=[
 ('Ivory linen sofa',49,69,'Low arms · three seats','cream linen three seater low arm sofa'),
 ('Paper globe pendant',63,18,'Warm white · round shade','round rice paper pendant light shade ivory'),
 ('Walnut coffee table',62,82,'Round pedestal base','round walnut wood drum pedestal coffee table'),
 ('Leather lounge chair',88,70,'Cognac · oak frame','mid century caramel leather lounge accent chair wood frame'),
 ('Rust velvet pillows',67,61,'Square cushion covers','rust brown velvet throw pillow covers'),
 ('Earth-tone wall art',53,37,'Wide landscape format','neutral abstract framed wall art terracotta beige horizontal'),
 ('Potted olive tree',78,39,'Airy branches · tall planter','tall faux olive tree indoor planter'),
 ('Ceramic vase',56,72,'Matte stoneware','round rustic beige stoneware vase'),
 ('Woven rug',44,91,'Ivory · textured weave','ivory textured woven area rug'),
 ('Knit throw',38,72,'Cream · fringed edge','cream fringe knit throw blanket'),
 ('Striped cushion',46,61,'Natural linen · dark stripes','striped neutral linen throw pillow cover'),
 ('Rustic planter',78,70,'Weathered ceramic finish','large aged stone ceramic planter indoor olive tree')]
def readroom(entry):
    slug,room,name,key,n,tip=entry
    if not n:
        img='studio/golden-hour.webp'
        alt='Cream sofa, paper globe light and a round walnut coffee table in a sunlit living room'
        items=[(a,x,y,d,'https://www.amazon.com/s?k='+quote_plus(q)+'&tag=interior-designs-20') for a,x,y,d,q in gold]
    else:
        block=html.parse('renovation-ideas/'+key+'.html',html.HTMLParser(encoding='utf-8')).getroot().get_element_by_id('idea-'+str(n))
        photo=block.xpath('.//img')[0]
        img='renovation-ideas/'+photo.get('src').split('?')[0]
        alt=photo.get('alt')
        items=[]
        for b in block.xpath('.//button[@data-k]'):
            x,y=re.findall(r'[\d.]+',b.get('style'))
            cells=block.xpath('.//tr[@id="i'+b.get('data-k')+'"]/td')
            items.append((cells[1].text_content(),x,y,cells[2].text_content(),cells[-1].xpath('.//a')[0].get('href')))
    assert items and all('tag=interior-designs-20' in x[-1] for x in items)
    return dict(slug=slug,room=room,name=name,key=key,tip=tip,img=img,alt=alt,items=items,url='looks/'+slug+'.html',thumb='studio/'+slug+'-sm.webp',pin=BASE+'studio/golden-pin.jpg' if n==0 else pin_media.get(f'{key}#{n}',BASE+img))
looks=list(map(readroom,specs))
for l in looks:
    subprocess.run(['convert',l['img'],'-resize','600x480^','-gravity','center','-extent','600x480','-quality','82',l['thumb']],check=True)
def dots(l,ids):
    s=''
    for j in ids:
        name,x,y,detail,link=l['items'][j-1]
        s+=f'''<button class="dot" data-number="{j}" data-item="{esc(name)}" data-size="{esc(detail)}" data-url="{esc(link)}" style="--x:{x}%;--y:{y}%" aria-label="Shop similar items for {esc(name)}" aria-expanded="false">{icon('plus')}</button>'''
    return s
def tile(l,p=''):
    return f'''<article class="tile"><a href="{p+l['url']}"><div><img src="{p+l['thumb']}" loading="lazy" width="600" height="480" alt="{esc(l['alt'])}"></div><h3>{l['room']}{icon('out')}</h3></a>{saved(l['url'])}</article>'''
def listSchema(items):
    return {'@context':'https://schema.org','@type':'ItemList','itemListElement':[dict(type='ListItem',position=i,name=l['name'],url=BASE+l['url']) for i,l in enumerate(items,1)]}
schema=listSchema(looks+models)
for a in schema['itemListElement']: a['@type']=a.pop('type')
home=head('Small-space interiors and backyard ADU plans','Explore furnished rooms, shop similar pieces and compare 12 backyard ADU plans from 420 to 650 sq ft.',looks[0]['img'],schema=schema)
home+='''
<script>
function plannerRedirect(){
 if(/^#(m(?:[1-9]|1[0-2])|models|custom|shop|blueprint|room-[a-z]+)$/i.test(location.hash))
  location.replace('customize.html'+location.search+location.hash)
}
plannerRedirect()
addEventListener('hashchange',plannerRedirect)
</script>
<section id="featured-room" class="cover" aria-label="Featured rooms" aria-roledescription="carousel">'''
for i,l in enumerate(looks[:3]):
    load='fetchpriority="high"' if i==0 else 'loading="lazy"'
    points=[[2,1,3,4,7],[2,3,4,5],[1,2,7,8]][i]
    home+=f'''<div class="slide s{i}" {'hidden' if i else ''} data-title="{l['name']}" data-href="{l['url']}"><div class="scene"><img {load} src="{l['img']}" alt="{esc(l['alt'])}" data-pin-url="{BASE+l['url']}" data-pin-media="{l['pin']}">{dots(l,points)}</div></div>'''
home+=f'''<div class="frame cover-content"><div class="copy"><p class="eyeline">ADU &amp; interior design</p>
<h1>Small spaces,<br><em>big style.</em></h1><p class="intro">Explore furnished backyard homes and find pieces to recreate your favorite rooms.</p>
<div class="links"><a class="pill" id="shopRoom" href="{looks[0]['url']}">{icon('bag')}Explore this room</a><a class="text-link" href="#browse">Explore ADU plans {icon('arrow')}</a></div></div>
<div class="controls"><div id="count">01 <span></span> 03</div><div class="arrows"><a id="caption" aria-live="polite" href="{looks[0]['url']}">{looks[0]['name']}</a><button id="prev" aria-label="Previous room">{icon('prev')}</button><button id="next" aria-label="Next room">{icon('next')}</button></div></div></div></section>
<section class="frame block" id="rooms"><div class="line"><h2>Explore by room</h2><a class="more" href="renovation-ideas/">View all rooms {icon('arrow')}</a></div>
<div class="tiles">{''.join(tile(l) for l in looks[7:]+looks[1:6])}</div>
<p class="fine">Room concepts with links to similar pieces. As an Amazon Associate I earn from qualifying purchases.</p></section>
<section id="browse"><div class="frame block"><div class="line"><h2>Backyard ADU plans</h2><a class="more" href="compare.html">Compare plans {icon('arrow')}</a></div>
<p>Explore 12 one-bedroom accessory dwelling units with floor plans and room-by-room furnishing lists.</p>
<div class="filters" aria-label="Filter by area"><button aria-pressed="true" data-size="all">All plans</button><button aria-pressed="false" data-size="small">Under 500 sq ft</button><button aria-pressed="false" data-size="medium">500–599 sq ft</button><button aria-pressed="false" data-size="large">600+ sq ft</button></div><div class="plans">'''
for m in models:
    size='small' if m['sqft']<500 else 'large' if m['sqft']>=600 else 'medium'
    home+=f'''<article class="tile" data-area="{size}"><a href="{m['url']}"><div><img loading="lazy" src="img/{m['id']}-ext.jpg" alt="{m['name']} backyard home"></div><h3>{m['name']}{icon('out')}</h3><span>{m['sqft']} sq ft · 1 bed · 1 bath</span></a>{saved(m['url'])}</article>'''
home+=f'''</div><div class="endlinks"><a href="quiz.html" class="pill dark">Find your plan {icon('arrow')}</a><a class="more" href="customize.html">Customize a furnishing list {icon('arrow')}</a></div></div></section>
<section class="block frame" id="explore"><h2>Plan your space</h2><div class="tools" id="services">'''
for url,name,desc,id in [('stager-studio.html','Stage a room photo','Try a furniture arrangement in your own photo.','stager'),('calculator/','Estimate ADU costs','Explore a project budget for five Bay Area cities.','cost'),('ideas/','Get the layout right','Check rug sizes, desk clearances and more.','layout')]:
    home+=f'<a href="{url}" id="{id}"><h3>{name}{icon("arrow")}</h3>{desc}</a>'
Path('index.html').write_text(home+'</div></section>'+foot())
catalog=[]
def add(name,url,img,kind,keywords=''):
    catalog.append([name,url,img,kind,keywords])
for l in looks:
    url,name,room,photo,pin,items=[l[k] for k in ['url','name','room','img','pin','items']]
    title=f'{name} · {room} design'
    add(title,url,l['thumb'],'Room design',' '.join(x[0] for x in items))
    desc=f"{l['tip']} Find {len(items)} similar pieces for this {room.lower()}."
    schema={'@context':'https://schema.org','@type':'WebPage','name':title,'url':BASE+url,'description':desc,'primaryImageOfPage':{'@type':'ImageObject','url':BASE+photo,'caption':l['alt'],'creditText':'ADU and Interior Designs · Concept image'}}
    dest=BASE+url+'?utm_source=pinterest&utm_medium=social&utm_campaign=rooms&utm_content='+l['slug']
    href='https://www.pinterest.com/pin/create/button/?'+urlencode(dict(url=dest,media=pin,description=title+'. '+l['tip']+' Concept image. Includes affiliate links.'))
    page=head(title,desc,pin,url,schema)+f'''
<div class="frame look"><div class="crumb"><a href="../#rooms">Room ideas</a>{icon('next')}<a href="../renovation-ideas/{l['key']}.html">{room}</a></div>
<div class="line"><h1>{name}</h1>
<div class="share">{saved(url)}<button class="copy-link" aria-label="Copy room link">{icon('link')}</button><a class="pin" href="{esc(href)}" data-adu-event="save_click" rel="noopener" target="_blank">Save to Pinterest</a></div></div>
<div class="spread"><div class="feature"><div class="scene"><img fetchpriority="high" src="../{photo}" data-pin-url="{esc(dest)}" data-pin-media="{pin}" alt="{esc(l['alt'])}">{dots(l,range(1,len(items)+1))}</div>
<div class="line hint"><p class="fine">Tap a + or open a category to see more.</p><button id="markers">Hide markers</button></div></div>
<section class="pieces"><h2>Design notes</h2><p class="tip">{l['tip']}</p><details class="collection"><summary>View {len(items)} pieces {icon('down')}</summary>'''
    groups={}
    for j,(a,x,y,d,u) in enumerate(items,1):
        category='Furniture & fixtures'
        for pattern,label in [('lamp|light|sconce|pendant|lantern|chandelier','Lighting'),('rug|pillow|cushion|throw|curtain','Textiles'),('vase|tree|planter|art|flower|tray|canvas|print|pampas','Decor & plants'),('speaker|monitor|tv|grill|hob|toaster','Appliances & tech')]:
            if re.search(pattern,a,re.I):
                category=label
                break
        groups.setdefault(category,[]).append((j,a,x,y,d,u))
    for category,rows in groups.items():
        page+=f'<details name="category"><summary>{esc(category)} ({len(rows)}) {icon("down")}</summary>'
        for j,a,x,y,d,u in rows:
            page+=f'''<a class="item" data-number="{j}" href="{esc(u)}" rel="sponsored noopener" target="_blank">
<span class="swatch" style="--image:url('../{photo}');--x:{x}%;--y:{y}%"></span><span><b>{esc(a)}</b><small>{esc(d)}</small><strong>Find on Amazon {icon('out')}</strong></span></a>'''
        page+='</details>'
    page+=f'''</details><p class="fine">Links open Amazon searches for similar pieces. As an Amazon Associate I earn from qualifying purchases.</p></section></div><a class="more" href="../renovation-ideas/{l['key']}.html">More {room.lower()} ideas {icon('arrow')}</a>
<section class="block"><h2>Explore more rooms</h2><div class="tiles">{''.join(tile(k,'../') for k in [r for r in looks if r!=l][:6])}</div></section></div>'''
    Path(url).write_text(page+foot('../'))
for m in models:
    add(m['name']+' ADU',m['url'],'img/'+m['id']+'-ext.jpg',str(m['sqft'])+' sq ft · Floor plan')
for folder in ['renovation-ideas','guides']:
    for f in sorted(Path(folder).glob('*.html')):
        if f.stem=='index': continue
        root=html.parse(str(f),html.HTMLParser(encoding='utf-8'))
        reno=folder=='renovation-ideas'
        add(root.xpath('//h1')[0].text_content(),str(f),'renovation-ideas/img/'+f.stem+'/01.jpg' if reno else '','Room collection' if reno else 'Guide')
for name,u in [('Compare ADU plans','compare.html'),('Estimate building costs','calculator/'),('Layout ideas','ideas/'),('Find an ADU plan','quiz.html'),('Stage a room photo','stager-studio.html'),('Customize an ADU','customize.html')]:
    add(name,u,'','Design tool')
Path('studio/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=1))
