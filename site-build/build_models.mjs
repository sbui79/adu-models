// Builds one static, crawlable page per ADU model + sitemap + robots + 404 + hub data.
// Usage: node build_models.mjs <site-dir>   (site-dir = checkout of sbui79/adu-models)
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import {execSync} from 'child_process';
const SITE=path.resolve(process.argv[2]||'../adu-models');
const BASE='https://sbui79.github.io/adu-models/';
const TODAY=(d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)(new Date());
const src=fs.readFileSync(path.join(SITE,'index.html'),'utf8').split('\n');
const s0=src.findIndex(l=>l.startsWith('const $=id=>document.getElementById'));
const s1=src.findIndex(l=>l.startsWith('/* ---------- item pictures'));
const stub=new Proxy(function(){},{get:()=>stub,apply:()=>stub,set:()=>true});
const ctx={document:stub,window:stub,console,location:{hash:''}}; vm.createContext(ctx);
const h0=src.findIndex(l=>l.startsWith('const HOT={')); const h1=src.findIndex((l,i)=>i>h0&&l==='};');
vm.runInContext(src.slice(h0,h1+1).join('\n')+';globalThis.__hot=HOT;',ctx);
const e0=src.findIndex(l=>l.startsWith('const EXTERIOR=')), e1=src.findIndex(l=>l.startsWith('const IMGVIEWS'));
vm.runInContext(src.slice(s0,s1).join('\n')+'\n'+src.slice(e0,e1).join('\n')+`\n;globalThis.__o={MODELS,PLANS,LOOKS,BUDGET,ROOMN,PLACE,ROOMNOTE,STORES,PIC,blueprint,ftin,EXTERIOR,st,currentItems,tokens,ITEMS,fill};`,ctx);
const O=ctx.__o; const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const usd=v=>'$'+Math.round(v).toLocaleString('en-US');
const slug=m=>`${m.n.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${m.sqft}-sq-ft-adu`;
const urlOf=m=>`models/${slug(m)}.html`;
const dimsOf=f=>{try{const o=execSync(`sips -g pixelWidth -g pixelHeight "${f}"`).toString();return [+/pixelWidth: (\d+)/.exec(o)[1],+/pixelHeight: (\d+)/.exec(o)[1]];}catch(e){return [600,400];}};
const PTAG=fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname),'ptag.html'),'utf8');
const ROOM_ORDER=['Living','Kitchen','Bedroom','Bath','Play','Entry','Outdoor','Extras'];
fs.mkdirSync(path.join(SITE,'models'),{recursive:true});
const pages=[];
for(const m of O.MODELS){
  O.st.m=m.id; O.st.look=null; O.st.budget='balanced'; O.st.needs=new Set(); O.st.removed=new Set(); O.st.added=[];
  const items=O.currentItems(), tk=O.tokens(), L=O.LOOKS[m.look];
  const lo=items.reduce((a,i)=>a+i.low,0), hi=items.reduce((a,i)=>a+i.high,0), mid=Math.round((lo+hi)/2/10)*10;
  const img=k=>`img/${m.id}-${k}.jpg`; const wh=k=>dimsOf(path.join(SITE,img(k)));
  const ext=O.EXTERIOR[m.id];
  const title=`${m.n} ADU: ${m.sqft} Sq Ft Backyard Home Plan and Furnishing List`;
  const desc=`The ${m.n} is a ${m.sqft} sq ft, ${m.dim.replace(/'/g,'′')} one-bedroom backyard ADU concept with floor plan, room pictures and a room-by-room furnishing list. AI-generated concept images.`.replace(/′/g,"'");
  const canon=BASE+urlOf(m);
  const [ew,eh]=wh('ext');
  const rooms=m.rooms.map(([n,w,d])=>`<tr><td>${esc(n)}</td><td>${O.ftin(w)} × ${O.ftin(d)}</td><td class="num">${Math.round(w*d)}</td></tr>`).join('');
  const HC={};
  const gallery=m.pics.map(p=>{const [w,h]=wh(p);const spots=((ctx.__hot||{})[m.id]||{})[p]||[];
    const btns=spots.map(([k,x,y])=>{const i=items.find(r=>r.k===k);if(!i)return '';
      HC[k]={n:i.name,m:[i.size,i.fin].filter(Boolean).join(' · '),p:usd(i.low)+' to '+usd(i.high)+' est.',pl:O.PLACE[k]||'',l:[...i.stores].map(s=>[O.STORES[s][0],O.STORES[s][1](encodeURIComponent(i.q)),s==='a'?'sponsored noopener':'noopener'])};
      return `<button class="hot" type="button" data-k="${esc(k)}" style="left:${x}%;top:${y}%" aria-label="Show matching products for the ${esc(i.name.toLowerCase())}"><span>+</span></button>`;}).join('');
    const cap=w<500?`max-width:${w*2}px;`:'';
    const im=`<img src="../${img(p)}" width="${w}" height="${h}" loading="lazy" alt="${esc(O.PIC[p])} of the ${esc(m.n)} backyard ADU, AI-generated concept image"${btns?'':(cap?` style="${cap}"`:'')}>`;
    return `<figure>${btns?`<div class="hotwrap" style="${cap}">${im}<div class="hotlayer">${btns}</div></div>`:im}<figcaption>${esc(O.PIC[p])}${btns?' · tap or hover a + to shop it':''}</figcaption></figure>`;}).join('');
  const hotJs=Object.keys(HC).length?`<div class="hotcard" id="hotcard" hidden role="dialog" aria-label="Matching products"></div><script>
const HC=${JSON.stringify(HC).replace(/</g,'\\u003c')},card=document.getElementById('hotcard');let open=null,tm=null,pin=false;
function e(t,x,c){const n=document.createElement(t);if(x)n.textContent=x;if(c)n.className=c;return n}
function hide(f){clearTimeout(tm);if(pin&&!f)return;card.hidden=true;open=null;pin=false;document.querySelectorAll('.hot.on').forEach(b=>b.classList.remove('on'))}
function show(b,p){clearTimeout(tm);const d=HC[b.dataset.k];if(!d)return;if(open!==b){open=b;pin=false;card.textContent='';const x=e('button','×','hc-x');x.type='button';x.setAttribute('aria-label','Close');x.onclick=()=>hide(true);const h=e('div',null,'hc-head');const t=e('div',null,'hc-t');t.append(e('b',d.n),e('span',d.m,'mut'),e('span',d.p,'hc-price'));h.append(t,x);card.append(h);if(d.pl)card.append(e('p',d.pl,'hc-place'));card.append(e('div','Shop this kind of item','hc-lab'));const l=e('div',null,'ln');d.l.forEach(a=>{const n=e('a',a[0]);n.href=a[1];n.target='_blank';n.rel=a[2];l.append(n)});const sl=e('a','See it in the list','hc-see');sl.href='#furnish';sl.onclick=()=>hide(true);card.append(l,sl,e('p','Amazon buttons are affiliate links; I earn from qualifying purchases. Pictures show the kind of item, not an exact product.','hc-note'));card.hidden=false;document.querySelectorAll('.hot').forEach(y=>y.classList.toggle('on',y===b))}
if(p)pin=true;const r=b.getBoundingClientRect(),w=Math.min(320,innerWidth-16);card.style.width=w+'px';card.style.left=Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8))+'px';let top=r.bottom+10;if(top+card.offsetHeight>innerHeight-8)top=Math.max(8,r.top-card.offsetHeight-10);card.style.top=top+'px'}
const later=()=>{clearTimeout(tm);tm=setTimeout(()=>hide(false),260)};
document.querySelectorAll('.hot').forEach(b=>{b.onmouseenter=()=>show(b);b.onfocus=()=>show(b);b.onmouseleave=later;b.onblur=later;b.onclick=ev=>{ev.stopPropagation();(open===b&&pin)?hide(true):show(b,true)}});
card.onmouseenter=()=>clearTimeout(tm);card.onmouseleave=later;
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hide(true)});document.addEventListener('click',ev=>{if(!card.hidden&&!card.contains(ev.target)&&!ev.target.closest('.hot'))hide(true)});addEventListener('scroll',()=>hide(true),{passive:true});
</script>`:'';
  const [pw,ph]=wh('plan');
  const bp=O.blueprint(m);
  const byRoom={}; items.forEach(i=>(byRoom[i.room]=byRoom[i.room]||[]).push(i));
  const shop=ROOM_ORDER.filter(r=>byRoom[r]).map(r=>{
    const note=O.ROOMNOTE[r]?O.ROOMNOTE[r](m,tk):'';
    const rows=byRoom[r].map(i=>{
      const links=[...i.stores].map(s=>{const [nm,f]=O.STORES[s];const u=f(encodeURIComponent(i.q));return `<a href="${esc(u)}" rel="${s==='a'?'sponsored ':''}noopener" target="_blank">${nm}</a>`;}).join('');
      return `<li><div class="it"><b>${esc(i.name)}</b><span class="mut">${esc(i.size)}${i.fin?' · '+esc(i.fin):''}</span><span class="pl">${esc(O.PLACE[i.k]||'')}</span></div><div class="pr">${usd(i.low)}–${usd(i.high)}</div><div class="ln">${links}</div></li>`;}).join('');
    return `<section class="room"><h3>${esc(O.ROOMN[r]||r)}</h3>${note?`<p class="mut">${esc(note)}</p>`:''}<ul class="items">${rows}</ul></section>`;}).join('');
  const IDEAS=[
    ['Small-space storage','storage ideas for a small guest house','small space storage solutions apartment'],
    ['Cozy and warm','cozy living room decor','cozy living room decor throw blanket pillows'],
    ['Guest-ready bedroom','guest bedroom essentials','guest bedroom essentials bedding set'],
    ['Smart home basics','smart home starter kit','smart home starter kit'],
    ['Move-in kitchen starter','kitchen starter set','kitchen essentials starter set new home'],
    ['Patio and garden','small patio decor','small patio furniture and decor'],
    ['Safety and peace of mind','home safety essentials','home safety kit smoke detector fire extinguisher'],
    ['Housewarming gifts','housewarming gift ideas','housewarming gifts for new home'],
  ];
  const ideaHtml=IDEAS.map(([h,d,qq])=>{const e=encodeURIComponent(qq);return `<div class="idea"><b>${esc(h)}</b><span class="mut">${esc(d)}</span><span class="ln"><a href="https://www.amazon.com/s?k=${e}&tag=homedesign0bc-20" rel="sponsored noopener" target="_blank">Amazon</a><a href="https://www.wayfair.com/keyword.php?keyword=${e}" rel="noopener" target="_blank">Wayfair</a><a href="https://www.target.com/s?searchTerm=${e}" rel="noopener" target="_blank">Target</a></span></div>`;}).join('');
  const faq=[
    [`How big is the ${m.n} ADU?`,`It is ${m.sqft} square feet on a ${m.dim} footprint, with one bedroom and one bathroom. Room sizes: ${m.rooms.map(([n,w,d])=>`${n} ${O.ftin(w)} × ${O.ftin(d)}`).join(', ')}.`],
    [`How much does it cost to furnish the ${m.n}?`,`The balanced furnishing list on this page adds up to roughly ${usd(lo)} to ${usd(hi)} (about ${usd(mid)} at the midpoint) for ${items.length} pieces across the home. Prices are estimates and vary by product and retailer.`],
    [`Can I build a home from this plan?`,`No. It is a concept plan for design inspiration and furniture planning, not a construction or permit document. Permit drawings need a licensed professional, and rules for backyard ADUs vary by city and county.`],
    [`Are the pictures real photos?`,`No. The exterior and room pictures are AI-generated concept images and the plan is drawn in code from the model's footprint.`],
    [`Can I change the style or budget?`,`Yes. Open the interactive page to pick a different interior look, budget and household needs, and the furnishing list rewrites itself.`]
  ];
  const others=O.MODELS.filter(x=>x.id!==m.id).map(x=>{const [w,h]=dimsOf(path.join(SITE,`img/${x.id}-ext.jpg`));return `<a class="mc" href="${path.basename(urlOf(x))}"><img src="../img/${x.id}-ext.jpg" width="${w}" height="${h}" loading="lazy" alt="${esc(x.n)} backyard ADU exterior, concept image"><b>${esc(x.n)}</b><span class="mut">${x.sqft} sq ft · ${esc(x.dim)}</span></a>`;}).join('');
  const ld=[{"@context":"https://schema.org","@type":"WebPage","name":title,"description":desc,"url":canon,"primaryImageOfPage":{"@type":"ImageObject","url":BASE+img('ext'),"width":ew,"height":eh},"isPartOf":{"@type":"WebSite","name":"ADU and Interior Designs","url":BASE}},
    {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"ADU and Interior Designs","item":BASE},{"@type":"ListItem","position":2,"name":`${m.n} ${m.sqft} sq ft`,"item":canon}]},
    {"@context":"https://schema.org","@type":"FAQPage","mainEntity":faq.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}];
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="p:domain_verify" content="556be4e3145e0a1281252e42b33db627"/><meta name='impact-site-verification' value='a941e5ab-d446-4764-b1ca-0a5f19848af3'>
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canon}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${BASE+img('ext')}"><meta property="og:url" content="${canon}">
<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="stylesheet" href="../model.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${PTAG}</head><body>
<header class="bar"><a class="brand" href="../">ADU and Interior Designs</a><nav aria-label="Site"><a href="../#browse">12 models</a><a href="../compare.html">Compare</a><a href="../calculator/">Cost calculator</a><a href="../quiz.html">Quiz</a><a href="../guides/">Shopping guides</a><a href="../ideas/">Layout ideas</a><a href="../renovation-ideas/">Renovation ideas</a></nav></header>
<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">ADU and Interior Designs</a> › <span>${esc(m.n)} ${m.sqft} sq ft</span></nav>
<section class="hero">
  <img class="heroimg" src="../${img('ext')}" width="${ew}" height="${eh}" alt="Exterior of the ${esc(m.n)} backyard ADU, ${esc(ext)}. AI-generated concept image." fetchpriority="high">
  <div class="herotxt">
    <p class="eyebrow">${esc(m.tag)}</p>
    <h1>The ${esc(m.n)}: a ${m.sqft} sq ft backyard ADU</h1>
    <p class="chips"><span>${m.sqft} sq ft</span><span>${esc(m.dim)}</span><span>1 bed</span><span>1 bath</span><span>${esc(L.n)} look</span></p>
    <p class="lead">${esc(m.d)}</p>
    <p class="mut small disc1">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links; Wayfair, Target and Home Depot buttons are plain search links.</p>
    <p class="cta"><a class="btn" href="../index.html#${m.id}">Customize and shop this home</a><a class="btn ghost" href="#furnish">See the furnishing list</a><a class="btn ghost" data-adu-event="cta_calc_click" href="../calculator/?model=${m.n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}">Bay Area build cost estimate</a></p>
    <p class="mut small">Estimated to furnish: about ${usd(lo)}–${usd(hi)} for the standard list below (the same list is used for every model; a smaller home may need fewer pieces).</p>
  </div>
</section>
<section id="rooms"><h2>Room pictures</h2><div class="gal">${gallery}</div><p class="mut small">AI-generated concept images, not photos of a built home.</p></section>
<section id="plan"><h2>Floor plan and room sizes</h2>
  <div class="planrow">
  <div class="tbl"><table><thead><tr><th>Room</th><th>Size</th><th class="num">Sq ft</th></tr></thead><tbody>${rooms}</tbody></table></div></div>
  <h3>Dimensioned concept plan</h3><div class="bp">${bp}</div>
  <p class="mut small">Concept plan for design inspiration and furniture planning, not for construction. Permit drawings need a licensed professional.</p>
</section>
<section id="furnish"><h2>Furnish the ${esc(m.n)}, room by room</h2>
  <p><a class="btn" href="../downloads/${slug(m)}-furnishing-checklist.pdf">Download the free printable checklist (PDF)</a></p>
  <p class="lead">${items.length} pieces in the ${esc(L.n.toLowerCase())} look, roughly ${usd(lo)}–${usd(hi)} in total. Want a different style, a tighter budget or a kids' corner? <a href="../index.html#${m.id}">Customize this list</a>.</p>
  ${shop}
  <p class="mut small"><b>Affiliate disclosure:</b> As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links; Wayfair, Target and Home Depot buttons are plain searches. Prices and sizes are estimates and vary by product.</p>
</section>
<section id="ideas"><h2>Shop by idea</h2><p class="lead">Beyond the room lists, these searches collect finishing touches for a ${m.sqft} sq ft home.</p><div class="ideas">${ideaHtml}</div></section>
<section id="faq"><h2>Questions</h2>${faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
<section id="more"><h2>More backyard ADU models</h2><div class="mcs">${others}</div></section>
</main>
<footer><p>ADU and Interior Designs · concept images and plans for design inspiration · <a href="../about.html">About</a> · <a href="../contact.html">Contact</a> · <a href="../privacy.html">Privacy</a></p><p class="small">As an Amazon Associate I earn from qualifying purchases. Pictures are AI-generated concept images; plans are not for construction.</p></footer>
${hotJs}<script src="../calculator/analytics.js"></script><script data-goatcounter="https://adu-interiordesigns.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script></body></html>`;
  fs.writeFileSync(path.join(SITE,urlOf(m)),html);
  pages.push({id:m.id,n:m.n,sqft:m.sqft,dim:m.dim,url:urlOf(m),lo,hi});
}
fs.writeFileSync(path.join(SITE,'models/_pages.json'),JSON.stringify(pages,null,1));
const EX=(await import('./extras.mjs')).buildExtras({O,SITE,BASE,esc,usd,PTAG,pages,urlOf,slug,dimsOf,TODAY,ITEMS:O.ITEMS,fill:O.fill});
const PDFS=Object.fromEntries(EX.pdfs.map(p=>[p.id,p.file]));
// sitemap + robots + 404
const urls=[BASE,...pages.map(p=>BASE+p.url),BASE+'ideas/',...fs.readdirSync(path.join(SITE,'ideas')).filter(f=>f.endsWith('.html')&&f!=='index.html').map(f=>BASE+'ideas/'+f),...EX.urls,...(fs.existsSync(path.join(SITE,'data/calculator_urls.json'))?JSON.parse(fs.readFileSync(path.join(SITE,'data/calculator_urls.json'),'utf8')):[]),...(fs.existsSync(path.join(SITE,'renovation-ideas'))?[BASE+'renovation-ideas/',...fs.readdirSync(path.join(SITE,'renovation-ideas')).filter(f=>f.endsWith('.html')&&f!=='index.html').sort().map(f=>BASE+'renovation-ideas/'+f)]:[]),BASE+'about.html',BASE+'contact.html',BASE+'privacy.html'];
fs.writeFileSync(path.join(SITE,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(SITE,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
console.log('built',pages.length,'pages;',urls.length,'sitemap urls');
