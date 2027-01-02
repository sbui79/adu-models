"""Build the Design Studio pages from the site's shared navigation and room photography."""
import json,sys,hashlib
from pathlib import Path
from html import escape
sys.path.insert(0,str(Path(__file__).resolve().parent))
import shell
root=Path(__file__).resolve().parents[1]
base='https://sbui79.github.io/adu-models/'
tools=[
 ('style-quiz','Style quiz','Find your style','Choose your favorite rooms and finishes for a personal palette and a matching design.','../studio/golden-hour.webp','Quiz'),
 ('budget','Room budget','Plan a room budget','Pick a room and a spending limit. Swap pieces and adjust your plan as you go.','../studio/linen-bedroom-sm.webp','Budget'),
 ('planner','Furniture planner','Arrange your furniture','Draw a room to scale, move furniture and spot pieces that won’t fit.','../studio/small-space-sm.webp','Layout'),
 ('mood-board','Mood board','Make a mood board','Combine room photos, furniture and color swatches into a board you can save or share.','../studio/green-kitchen-sm.webp','Board'),
 ('calculators','Size calculators','Check your measurements','Size a rug, hang curtains, test a dining table and more with eight quick calculators.','../studio/fireside-sm.webp','Sizes')]
def entries():
    return [[name,'design-studio/'+slug+'.html',pic[3:],'Design Studio',desc] for slug,name,_,desc,pic,_ in tools]+[['Design Studio','design-studio/','studio/library-office-sm.webp','Free design tools','style quiz furniture budget mood board calculators planner']]
def pages():
    folder=root/'design-studio'
    folder.mkdir(exist_ok=True)
    def asset(name):
        version=hashlib.sha256((folder/name).read_bytes()).hexdigest()[:10]
        return f'{name}?v={version}'
    for slug,name,h1,desc,pic,label in [('index','Design Studio','Design Studio','Find your style, lay out your furniture and see how far your budget can go. Five free tools, no sign-up.','../renovation-ideas/img/home-offices-and-libraries/03.jpg','')]+tools:
        hub=slug=='index'
        path='design-studio/'+slug+'.html'
        canonical=base+('design-studio/' if hub else path)
        title=escape(name+' | ADU & Interiors')
        image=base+pic[3:]
        schema={'@context':'https://schema.org','@type':'CollectionPage' if hub else 'WebApplication','name':name,'description':desc,'url':canonical,'image':image}
        if not hub:schema.update(applicationCategory='DesignApplication',operatingSystem='Any',offers={'@type':'Offer','price':'0','priceCurrency':'USD'})
        s=f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}"><meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{image}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>
{shell.css(path)}<link rel="stylesheet" href="{asset('tools.css')}">{shell.js(path)}
</head><body>{shell.header(path)}
<main id="main" class="ds">'''
        if hub:
            s+=f'''<section class="welcome"><div><div class="eyebrow">Your room, your way</div><h1>Design <em>Studio</em></h1><p>{desc}</p>
<a class="primary" href="style-quiz.html">Find my style {shell.icon('arrow')}</a></div>
<div class="photo"><img src="{pic}" alt="A sunlit desk and shelves in pale oak" fetchpriority="high"><span class="sample"> <i></i><i></i><i></i><i></i><i></i></span></div></section>
<section class="browse"><h2>Start with a project</h2><div class="projects">'''
            for key,tool,title,info,src,short in tools[1:]:
                s+=f'<a href="{key}.html"><div><img src="{src}" alt=""></div><h3>{tool}{shell.icon("out")}</h3><p>{info}</p></a>'
            s+='''</div></section><section class="other"><h2>More planning tools</h2><div class="buttons"><a href="../stager-studio.html">Stage a room photo ↗</a><a href="../quiz.html">Find an ADU plan ↗</a><a href="../customize.html">Customize an ADU ↗</a><a href="../calculator/">Estimate building costs ↗</a></div></section>'''
        else:
            tabs=''.join(f'<a href="{k}.html"'+(' aria-current="page"' if k==slug else '')+f'>{n}</a>' for k,n,*_ in tools)
            s+=f'''<div class="rail"><a href="./">{shell.icon("prev")} Design Studio</a><nav aria-label="Design Studio tools">{tabs}</nav></div>
<h1>{h1}</h1><div id="workspace" data-tool="{slug}"><p>{desc}</p><noscript>Please enable JavaScript to use this tool.</noscript></div>
<p id="message" role="status" hidden></p>
<script src="{asset('core.js')}" defer></script><script src="{asset('shared.js')}" defer></script><script src="{asset(slug+'.js')}" defer></script>'''
        (root/path).write_text(s+'</main>'+shell.footer(path)+'</body></html>\n')
if __name__=='__main__':pages()
