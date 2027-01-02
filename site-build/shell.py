"""The shared top and bottom of every page: header, menu, search, Saved, footer. Edit them here and nowhere else.
Used by build_studio.py (home page and looks/) and clean_patch.py (every page). The look is in studio/shell.css, the behaviour in studio/app.js."""
import hashlib, os, re
icons={
 'heart':'M20.8 4.9a5.6 5.6 0 0 0-7.9 0L12 6l-1-1.1a5.6 5.6 0 0 0-8 8L12 22l8.8-9.1a5.6 5.6 0 0 0 0-8Z',
 'search':'M20.8 21l-5.2-5.2M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
 'arrow':'M3 12h18m-7-7 7 7-7 7','next':'m9 5 7 7-7 7','prev':'m15 5-7 7 7 7',
 'down':'m5 9 7 7 7-7','bag':'M4 7h16l1 14H3L4 7ZM8.5 9V6a3.5 3.5 0 0 1 7 0v3',
 'menu':'M2 6h20M2 12h20M2 18h20','close':'M5 5l14 14M19 5 5 19',
 'plus':'M5 12h14M12 5v14','link':'M10 7l2-2a5 5 0 1 1 7 7l-2 2M14 17l-2 2a5 5 0 1 1-7-7l2-2M8 16l8-8',
 'out':'M5 19 19 5H6m13 0v13'}
def icon(name):
    return f'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-{name}"/></svg>'
symbols='<svg style="position:absolute;width:0;height:0" aria-hidden="true">'+''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24"><path d="{v}"/></symbol>' for k,v in icons.items())+'</svg>'
brand='''<svg width="44" height="38" viewBox="0 0 50 42" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M2 38h46M7 38V17L24 4l18 13v21M15 38V20L32 7l16 12M24 38V23h10v15M24 4v9"/></svg>ADU <i>&amp;</i> Interiors'''
MENU=[('Room ideas','#rooms'),('ADU plans','#browse'),('Design Studio','design-studio/'),('Shopping guides','guides/')]
TOOLS=[('Tag your room','tag-your-room.html'),('Stage a room photo','stager-studio.html'),('Customize an ADU','customize.html'),('Find your plan','quiz.html'),('Compare ADUs','compare.html'),('Cost calculator','calculator/'),('Layout guides','ideas/')]
FOOT=[('About','about.html'),('Contact','contact.html'),('Privacy','privacy.html'),('All room ideas','renovation-ideas/'),('Shopping guides','guides/')]
def base(page):
    """Path from a page back to the site root. The 404 page is shown at any address, so it uses full paths."""
    return '' if page=='index.html' else '/adu-models/' if page=='404.html' else '../'*page.count('/') or './'
def css(page): return f'<link rel="stylesheet" href="{base(page)}studio/shell.css">'
def js(page): return f'<script defer src="{base(page)}studio/app.js"></script>'
def header(page):
    p=base(page); links=lambda rows:''.join(f'<a href="{p}{u}">{n}</a>' for n,u in rows)
    return f'''<!--shell:top-->{symbols}
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="frame mast"><a class="brand" href="{p or './'}">{brand}</a>
<nav id="nav" aria-label="Main">{links(MENU)}
<details><summary>More tools {icon('down')}</summary><div>{links(TOOLS)}</div></details></nav>
<div class="actions"><button type="button" id="search" aria-label="Search designs">{icon('search')}</button><button type="button" id="saved" aria-label="Saved designs">{icon('heart')}<span>Saved</span><b hidden></b></button><button type="button" id="menu" aria-label="Toggle navigation" aria-expanded="false" aria-controls="nav">{icon('menu')}</button></div></div></header><!--/shell:top-->'''
def footer(page):
    p=base(page)
    return f'''<!--shell:end--><footer class="site-foot"><div class="frame"><a class="brand" href="{p or './'}">{brand}</a>
<div>{''.join(f'<a href="{p}{u}">{n}</a>' for n,u in FOOT)}</div>
<p>As an Amazon Associate I earn from qualifying purchases. The rooms are design concepts. Amazon searches show similar pieces. Plans are for inspiration only and require professional review before construction.</p></div></footer>
<dialog id="library" aria-labelledby="panel-title"><div class="line"><h2 id="panel-title">Search designs</h2><button type="button" aria-label="Close" class="close">{icon("close")}</button></div><input type="search" aria-label="Search designs and guides" placeholder="Try kitchen, sofa, 480 sq ft…"><p id="library-status" role="status"></p><div id="results"></div></dialog>
<div role="status" id="toast" hidden></div><!--/shell:end-->'''
def stamp(page,t,root='.'):
    """Add ?v=<hash of the file> to our own script and style addresses, so a visitor never gets an old file after an update. The address changes only when the file does."""
    def one(m):
        path=m[2][len('/adu-models/'):] if m[2].startswith('/adu-models/') else os.path.normpath(os.path.join(os.path.dirname(page),m[2]))
        with open(os.path.join(root,path),'rb') as f: return f'{m[1]}{m[2]}?v={hashlib.sha256(f.read()).hexdigest()[:8]}"'
    return re.sub(r'(<(?:link rel="stylesheet" href|script (?:defer )?src)=")((?!https?:|//)[^"?]+\.(?:css|js))(?:\?v=\w+)?"',one,t)
def refresh(page,t):
    """Put the current header and footer into a page that already has them."""
    for name,new in (('top',header(page)),('end',footer(page))):
        t,n=re.subn(rf'<!--shell:{name}-->.*?<!--/shell:{name}-->',lambda m:new,t,flags=re.S); assert n==1,(page,name,n)
    return t
