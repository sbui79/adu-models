// Builds one static, crawlable page per ADU model + sitemap + robots + 404 + hub data.
// Usage: node build_models.mjs <site-dir>   (site-dir = checkout of sbui79/adu-models)
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import {execSync,execFileSync} from 'child_process'; import {NAV} from './nav.mjs';
const SITE=path.resolve(process.argv[2]||'../adu-models');
const BASE='https://sbui79.github.io/adu-models/';
const TODAY=(d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)(new Date());
const src=fs.readFileSync(path.join(SITE,'customize.html'),'utf8').split('\n');
const s0=src.findIndex(l=>l.startsWith('const $=id=>document.getElementById'));
const s1=src.findIndex(l=>l.startsWith('/* ---------- item pictures'));
const stub=new Proxy(function(){},{get:()=>stub,apply:()=>stub,set:()=>true});
const ctx={document:stub,window:stub,console,location:{hash:''}}; vm.createContext(ctx);
// product-links.js (made by apply_product_links.py) holds checked Amazon product URLs by item key; the page script and this build both read it.
const PL=path.join(SITE,'product-links.js'); if(fs.existsSync(PL)) vm.runInContext(fs.readFileSync(PL,'utf8'),ctx);
const h0=src.findIndex(l=>l.startsWith('const HOT={')); const h1=src.findIndex((l,i)=>i>h0&&l==='};');
vm.runInContext(src.slice(h0,h1+1).join('\n')+';globalThis.__hot=HOT;',ctx);
const e0=src.findIndex(l=>l.startsWith('const EXTERIOR=')), e1=src.findIndex(l=>l.startsWith('const IMGVIEWS'));
vm.runInContext(src.slice(s0,s1).join('\n')+'\n'+src.slice(e0,e1).join('\n')+`\n;globalThis.__o={MODELS,PLANS,LOOKS,BUDGET,ROOMN,PLACE,ROOMNOTE,STORES,storeKeys,AMZ_TAG,PIC,blueprint,ftin,EXTERIOR,st,currentItems,tokens,ITEMS,fill};`,ctx);
const O=ctx.__o; const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const usd=v=>'$'+Math.round(v).toLocaleString('en-US');
const slug=m=>`${m.n.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${m.sqft}-sq-ft-adu`;
const urlOf=m=>`models/${slug(m)}.html`;
const dimsOf=f=>{try{const o=execSync(`sips -g pixelWidth -g pixelHeight "${f}"`).toString();return [+/pixelWidth: (\d+)/.exec(o)[1],+/pixelHeight: (\d+)/.exec(o)[1]];}catch(e){return [600,400];}};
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
  const desc=`The ${m.n} is a ${m.sqft} sq ft, ${m.dim.replace(/'/g,'′')} one-bedroom backyard ADU concept with floor plan, room pictures and a room-by-room furnishing list. Concept images.`.replace(/′/g,"'");
  const canon=BASE+urlOf(m);
  const [ew,eh]=wh('ext');
  const rooms=m.rooms.map(([n,w,d])=>`<tr><td>${esc(n)}</td><td>${O.ftin(w)} × ${O.ftin(d)}</td><td class="num">${Math.round(w*d)}</td></tr>`).join('');
  const HC={};
  const gallery=m.pics.map(p=>{const [w,h]=wh(p);const spots=((ctx.__hot||{})[m.id]||{})[p]||[];
    const btns=spots.map(([k,x,y])=>{const i=items.find(r=>r.k===k);if(!i)return '';
      HC[k]={n:i.name,m:[i.size,i.fin].filter(Boolean).join(' · '),p:usd(i.low)+' to '+usd(i.high)+' est.',pl:O.PLACE[k]||'',l:O.storeKeys(i.stores).map(s=>[O.STORES[s][0],O.STORES[s][1](encodeURIComponent(i.q),i.k),s==='a'?'sponsored noopener':'noopener',s==='a'?'amz':''])};
      return `<button class="hot" type="button" data-k="${esc(k)}" style="left:${x}%;top:${y}%" aria-label="Show matching products for the ${esc(i.name.toLowerCase())}"><span>+</span></button>`;}).join('');
    const cap=w<500?`max-width:${w*2}px;`:'';
    const alt=`${O.PIC[p]} of the ${m.n} backyard ADU, concept image`;
    const im=`<img src="../${img(p)}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt)}">`;
    // The picture is a button (tap to enlarge); the + markers sit on top of it in .hotlayer and keep working in the enlarged view.
    return `<figure><div class="hotwrap" style="${cap}"><button class="enl" type="button" aria-label="Enlarge picture: ${esc(O.PIC[p])}">${im}</button>${btns?`<div class="hotlayer">${btns}</div>`:''}</div><figcaption>${esc(O.PIC[p])} · tap the picture to enlarge${btns?', tap a + to shop it':''}</figcaption></figure>`;}).join('');
  const hotJs=Object.keys(HC).length?`<div class="hotcard" id="hotcard" hidden role="dialog" aria-label="Matching products"></div><script>
const HC=${JSON.stringify(HC).replace(/</g,'\\u003c')},card=document.getElementById('hotcard');let open=null,tm=null,pin=false;
function e(t,x,c){const n=document.createElement(t);if(x)n.textContent=x;if(c)n.className=c;return n}
function hide(f){clearTimeout(tm);if(pin&&!f)return;card.hidden=true;open=null;pin=false;document.querySelectorAll('.hot.on').forEach(b=>b.classList.remove('on'))}
function show(b,p){clearTimeout(tm);const d=HC[b.dataset.k];if(!d)return;if(open!==b){open=b;pin=false;card.textContent='';const x=e('button','×','hc-x');x.type='button';x.setAttribute('aria-label','Close');x.onclick=()=>hide(true);const h=e('div',null,'hc-head');const t=e('div',null,'hc-t');t.append(e('b',d.n),e('span',d.m,'mut'),e('span',d.p,'hc-price'));h.append(t,x);card.append(h);if(d.pl)card.append(e('p',d.pl,'hc-place'));card.append(e('div','Shop this kind of item','hc-lab'));const l=e('div',null,'ln');d.l.forEach(a=>{const n=e('a',a[0],a[3]||'');n.href=a[1];n.target='_blank';n.rel=a[2];l.append(n)});const sl=e('a','See it in the list','hc-see');sl.href='#it-'+b.dataset.k;sl.onclick=ev=>{ev.preventDefault();hide(true);window.closeLb&&window.closeLb(true);window.openItem&&window.openItem(b.dataset.k)};card.append(l,sl,e('p','As an Amazon Associate I earn from qualifying purchases. Links show similar items.','hc-note'));card.hidden=false;document.querySelectorAll('.hot').forEach(y=>y.classList.toggle('on',y===b))}
if(p)pin=true;const r=b.getBoundingClientRect(),w=Math.min(320,innerWidth-16);card.style.width=w+'px';card.style.left=Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8))+'px';let top=r.bottom+10;if(top+card.offsetHeight>innerHeight-8)top=Math.max(8,r.top-card.offsetHeight-10);card.style.top=top+'px'}
const later=()=>{clearTimeout(tm);tm=setTimeout(()=>hide(false),260)};
window.bindHot=b=>{b.onmouseenter=()=>show(b);b.onfocus=()=>show(b);b.onmouseleave=later;b.onblur=later;b.onclick=ev=>{ev.stopPropagation();(open===b&&pin)?hide(true):show(b,true)}};window.hideHot=hide;
document.querySelectorAll('.hot').forEach(window.bindHot);
card.onmouseenter=()=>clearTimeout(tm);card.onmouseleave=later;
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hide(true)});document.addEventListener('click',ev=>{if(!card.hidden&&!card.contains(ev.target)&&!ev.target.closest('.hot'))hide(true)});addEventListener('scroll',()=>hide(true),{passive:true});
</script>`:'';
  const [pw,ph]=wh('plan');
  const bp=O.blueprint(m);
  const byRoom={}; items.forEach(i=>(byRoom[i.room]=byRoom[i.room]||[]).push(i));
  const shop=ROOM_ORDER.filter(r=>byRoom[r]).map(r=>{
    const note=O.ROOMNOTE[r]?O.ROOMNOTE[r](m,tk):'';
    const rows=byRoom[r].map(i=>{
      const links=O.storeKeys(i.stores).map(s=>{const [nm,f]=O.STORES[s];const u=f(encodeURIComponent(i.q),i.k);return `<a${s==='a'?' class="amz"':''} href="${esc(u)}" rel="${s==='a'?'sponsored ':''}noopener" target="_blank">${nm}</a>`;}).join('');
      return `<li id="it-${esc(i.k)}"><div class="it"><b>${esc(i.name)}</b><span class="mut">${esc(i.size)}${i.fin?' · '+esc(i.fin):''}</span><span class="pl">${esc(O.PLACE[i.k]||'')}</span></div><div class="pr">${usd(i.low)}–${usd(i.high)}</div><div class="ln">${links}</div></li>`;}).join('');
    const rlo=byRoom[r].reduce((a,i)=>a+i.low,0), rhi=byRoom[r].reduce((a,i)=>a+i.high,0);
    return `<details class="room" id="room-${r}"><summary><h3>${esc(O.ROOMN[r]||r)}</h3><span class="mut small">${byRoom[r].length} items · ${usd(rlo)}–${usd(rhi)}</span></summary>${note?`<p class="mut">${esc(note)}</p>`:''}<ul class="items">${rows}</ul></details>`;}).join('');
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
  const ideaHtml=IDEAS.map(([h,d,qq])=>{const e=encodeURIComponent(qq);return `<div class="idea"><b>${esc(h)}</b><span class="mut">${esc(d)}</span><span class="ln">${O.storeKeys('a').map(s=>`<a class="amz" href="${esc(O.STORES[s][1](e,null))}" rel="sponsored noopener" target="_blank">${O.STORES[s][0]}</a>`).join('')}</span></div>`;}).join('');
  // Top 5 to buy first: edit TOP5 to change the strip (keys come from ITEMS in customize.html).
  const TOP5=[['mattress','Order first: it has to arrive and air out before the first night.'],['bed','Sets the bedroom layout; check the frame against the bedroom size above.'],['sofa','The biggest living room piece. Tape out its footprint before you order.'],['fridge','Large appliances often have the longest delivery wait and set the kitchen layout.'],['rug','Anchors the living room; choose it before the small decor.']];
  const top5=TOP5.map(([k,why])=>items.find(r=>r.k===k)?[items.find(r=>r.k===k),why]:null).filter(Boolean).map(([i,why],n)=>{
    const amz=O.storeKeys(i.stores).includes('a')?`<a class="amz" href="${esc(O.STORES.a[1](encodeURIComponent(i.q),i.k))}" rel="sponsored noopener" target="_blank" aria-label="Amazon: ${esc(i.name)}">Amazon</a>`:'';
    return `<li><span class="t5n" aria-hidden="true">${n+1}</span><div class="it"><b>${esc(i.name)}</b><span class="mut">${esc(i.size)}${i.fin?' · '+esc(i.fin):''}</span><span class="pl">${esc(why)}</span></div><div class="pr">${usd(i.low)}–${usd(i.high)}</div><div class="ln">${amz}<a class="seelist" href="#it-${esc(i.k)}" data-open="${esc(i.k)}">See it in the list</a></div></li>`;}).join('');
  const LB=`<script>
(function(){
var lb=document.createElement('div');lb.id='lb';lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Enlarged picture');
lb.innerHTML='<button type="button" class="lb-x" aria-label="Close enlarged picture">Close \u00d7</button><div class="lb-body"></div><p class="lb-cap"></p>';document.body.appendChild(lb);
var from=null,body=lb.querySelector('.lb-body'),cap=lb.querySelector('.lb-cap'),x=lb.querySelector('.lb-x');
function openLb(btn){from=btn;var wrap=btn.closest('.hotwrap'),fig=btn.closest('figure'),c=document.createElement('div');c.className='hotwrap lbwrap';
var im=btn.querySelector('img').cloneNode();im.removeAttribute('loading');c.appendChild(im);
var layer=wrap.querySelector('.hotlayer');if(layer){var l2=layer.cloneNode(true);c.appendChild(l2);if(window.bindHot)l2.querySelectorAll('.hot').forEach(window.bindHot)}
body.textContent='';body.appendChild(c);cap.textContent=fig.querySelector('figcaption').textContent.split(' \u00b7 ')[0]+(layer?' \u00b7 tap a + to shop it':'');
lb.hidden=false;document.documentElement.classList.add('lb-open');x.focus()}
window.closeLb=function(quiet){if(lb.hidden)return;if(window.hideHot)window.hideHot(true);lb.hidden=true;document.documentElement.classList.remove('lb-open');body.textContent='';if(!quiet&&from)from.focus()};
document.querySelectorAll('.enl').forEach(function(b){b.addEventListener('click',function(){openLb(b)})});
x.addEventListener('click',function(){window.closeLb()});
lb.addEventListener('click',function(e){if(e.target===lb||e.target===body)window.closeLb()});
document.addEventListener('keydown',function(e){if(lb.hidden)return;var card=document.getElementById('hotcard');
 if(e.key==='Escape'&&(!card||card.hidden)){window.closeLb();return}
 if(e.key==='Tab'){var f=[].slice.call(lb.querySelectorAll('button')).concat(card&&!card.hidden?[].slice.call(card.querySelectorAll('a,button')):[]);if(!f.length)return;var i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus()}}});
window.openItem=function(k){var li=document.getElementById('it-'+k);if(!li)return;var d=li.closest('details');if(d)d.open=true;li.scrollIntoView({block:'center'});var a=li.querySelector('a');if(a)a.focus({preventScroll:true})};
document.querySelectorAll('[data-open]').forEach(function(a){if(a.tagName==='A')a.addEventListener('click',function(e){e.preventDefault();window.openItem(a.dataset.open)})});
var fa=document.getElementById('fold-all');if(fa)fa.addEventListener('click',function(){var o=fa.dataset.open!=='1';document.querySelectorAll('details.room').forEach(function(d){d.open=o});fa.dataset.open=o?'1':'0';fa.textContent=o?'Close all rooms':'Open all rooms'});
if(location.hash.indexOf('#it-')===0)window.openItem(location.hash.slice(4));else if(location.hash.indexOf('#room-')===0){var r=document.getElementById(location.hash.slice(1));if(r)r.open=true}
})();
</script>`;
  const faq=[
    [`How big is the ${m.n} ADU?`,`It is ${m.sqft} square feet on a ${m.dim} footprint, with one bedroom and one bathroom. Room sizes: ${m.rooms.map(([n,w,d])=>`${n} ${O.ftin(w)} × ${O.ftin(d)}`).join(', ')}.`],
    [`How much does it cost to furnish the ${m.n}?`,`The balanced furnishing list on this page adds up to roughly ${usd(lo)} to ${usd(hi)} (about ${usd(mid)} at the midpoint) for ${items.length} pieces across the home. Prices are estimates and vary by product and retailer.`],
    [`Can I build a home from this plan?`,`No. It is a concept plan for design inspiration and furniture planning, not a construction or permit document. Permit drawings need a licensed professional, and rules for backyard ADUs vary by city and county.`],
    [`Are the pictures real photos?`,`No. The exterior and room pictures are concept images and the plan is drawn in code from the model's footprint.`],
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
</head><body>
${NAV('../',null)}
<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">ADU and Interior Designs</a> › <span>${esc(m.n)} ${m.sqft} sq ft</span></nav>
<section class="hero">
  <img class="heroimg" src="../${img('ext')}" width="${ew}" height="${eh}" alt="Exterior of the ${esc(m.n)} backyard ADU, ${esc(ext)}. Concept image." fetchpriority="high">
  <div class="herotxt">
    <p class="eyebrow">${esc(m.tag)}</p>
    <h1>The ${esc(m.n)}: a ${m.sqft} sq ft backyard ADU</h1>
    <p class="chips"><span>${m.sqft} sq ft</span><span>${esc(m.dim)}</span><span>1 bed</span><span>1 bath</span><span>${esc(L.n)} look</span></p>
    <p class="lead">${esc(m.d)}</p>
    <p class="mut small disc1">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links; Home Depot buttons are plain search links.</p>
    <p class="cta"><a class="btn" href="../customize.html#${m.id}">Customize and shop this home</a><a class="btn ghost" href="#furnish">See the furnishing list</a><a class="btn ghost" data-adu-event="cta_calc_click" href="../calculator/?model=${m.n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}">Bay Area build cost estimate</a></p>
    <p class="mut small">Estimated to furnish: about ${usd(lo)}–${usd(hi)} for the standard list below (the same list is used for every model; a smaller home may need fewer pieces).</p>
  </div>
</section>
<section id="rooms"><h2>Room pictures</h2><div class="gal">${gallery}</div><p class="mut small">Concept images, not photos of a built home.</p></section>
<section id="top5" class="top5"><h2>Top 5 to buy first</h2><p class="mut">The five pieces that shape the home and are worth ordering early. The full list is further down.</p><ol class="t5">${top5}</ol><p class="mut small">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links and open a search for this kind of item in the finish shown, not one exact product. Prices are estimates.</p></section>
<section id="plan"><h2>Floor plan and room sizes</h2>
  <div class="planrow">
  <figure class="planfig"><div class="hotwrap"><button class="enl" type="button" aria-label="Enlarge the floor plan"><img src="../${img('plan')}" width="${pw}" height="${ph}" loading="lazy" alt="Floor plan of the ${esc(m.n)} model, ${esc(m.dim)}, dimensioned concept plan drawn from the model data"></button></div><figcaption>Concept floor plan · tap to enlarge</figcaption></figure>
  <div class="tbl"><table><thead><tr><th>Room</th><th>Size</th><th class="num">Sq ft</th></tr></thead><tbody>${rooms}</tbody></table></div></div>
  <details class="bpd"><summary>Show the large dimensioned plan drawing</summary><div class="bp">${bp}</div></details>
  <p class="mut small">Concept plan for design inspiration and furniture planning, not for construction. Permit drawings need a licensed professional.</p>
</section>
<section id="furnish"><h2>Furnish the ${esc(m.n)}, room by room</h2>
  <p><a class="btn" href="../downloads/${slug(m)}-furnishing-checklist.pdf">Download the free printable checklist (PDF)</a></p>
  <p class="lead">${items.length} pieces in the ${esc(L.n.toLowerCase())} look, roughly ${usd(lo)}–${usd(hi)} in total. Want a different style, a tighter budget or a kids' corner? <a href="../customize.html#${m.id}">Customize this list</a>.</p>
  <p class="foldbar"><button type="button" class="btn ghost" id="fold-all" data-open="0">Open all rooms</button></p>
  ${shop}
  <p class="mut small"><b>Affiliate disclosure:</b> As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links; Home Depot buttons are plain searches. Prices and sizes are estimates and vary by product.</p>
</section>
<section id="ideas"><h2>Shop by idea</h2><p class="lead">Beyond the room lists, these searches collect finishing touches for a ${m.sqft} sq ft home.</p><div class="ideas">${ideaHtml}</div></section>
<section id="faq"><h2>Questions</h2>${faq.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
<section id="more"><h2>More backyard ADU models</h2><div class="mcs">${others}</div></section>
</main>
<footer><p>ADU and Interior Designs · concept images and plans for design inspiration · <a href="../about.html">About</a> · <a href="../contact.html">Contact</a> · <a href="../privacy.html">Privacy</a></p><p class="small">As an Amazon Associate I earn from qualifying purchases. Pictures are concept images; plans are not for construction.</p></footer>
${LB}${hotJs}<script src="../calculator/analytics.js"></script><script data-goatcounter="https://adu-interiordesigns.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script><script src="../studio/share.js" defer></script></body></html>`;
  fs.writeFileSync(path.join(SITE,urlOf(m)),html);
  pages.push({id:m.id,n:m.n,sqft:m.sqft,dim:m.dim,url:urlOf(m),lo,hi});
}
fs.writeFileSync(path.join(SITE,'models/_pages.json'),JSON.stringify(pages,null,1));
const EX=(await import('./extras.mjs')).buildExtras({O,SITE,BASE,esc,usd,pages,urlOf,slug,dimsOf,TODAY,ITEMS:O.ITEMS,fill:O.fill});
const PDFS=Object.fromEntries(EX.pdfs.map(p=>[p.id,p.file]));
// sitemap + robots + 404
const urls=[BASE,BASE+"design-studio/",...fs.readdirSync(path.join(SITE,"design-studio")).filter(f=>f.endsWith(".html")&&f!=="index.html").map(f=>BASE+"design-studio/"+f),BASE+"tag-your-room.html",BASE+"customize.html",...fs.readdirSync(path.join(SITE,"looks")).filter(f=>f.endsWith(".html")).map(f=>BASE+"looks/"+f),...pages.map(p=>BASE+p.url),BASE+'ideas/',...fs.readdirSync(path.join(SITE,'ideas')).filter(f=>f.endsWith('.html')&&f!=='index.html').map(f=>BASE+'ideas/'+f),...EX.urls,...(fs.existsSync(path.join(SITE,'data/calculator_urls.json'))?JSON.parse(fs.readFileSync(path.join(SITE,'data/calculator_urls.json'),'utf8')):[]),...(fs.existsSync(path.join(SITE,'renovation-ideas'))?[BASE+'renovation-ideas/',...fs.readdirSync(path.join(SITE,'renovation-ideas')).filter(f=>f.endsWith('.html')&&f!=='index.html').sort().map(f=>BASE+'renovation-ideas/'+f)]:[]),BASE+'about.html',BASE+'contact.html',BASE+'privacy.html'];
fs.writeFileSync(path.join(SITE,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(SITE,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
console.log('built',pages.length,'pages;',urls.length,'sitemap urls');
// Last step: put back the shopping blocks, Save links and visit counting that the pages above are written without. A failure stops the build.
execFileSync('python3',['-I',path.join(path.dirname(new URL(import.meta.url).pathname),'growth_patch.py'),'--root',SITE],{stdio:'inherit'});
