// Builds the ADU cost calculator pages: calculator/index.html (hub) and calculator/<city>.html, plus data/models.json
// and the sitemap entries. Run AFTER build_city_data.py.
// Usage (from the repo root): node site-build/build_calculator.mjs
// Re-running gives the same output (apart from the sitemap lastmod date).
import fs from 'fs'; import path from 'path'; import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const BASE='https://sbui79.github.io/adu-models/';
const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const TODAY=process.env.BUILD_DATE||localDate(); // local date, not UTC
const core=require(path.join(ROOT,'calculator/calc-core.js'));
const data=JSON.parse(fs.readFileSync(path.join(ROOT,'data/cities.json'),'utf8'));
const PTAG=fs.readFileSync(path.join(ROOT,'site-build/ptag.html'),'utf8');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const usd=core.usd, K=v=>usd(core.roundK(v));

// ---- models: read from the generated model pages (name, size, id) ----
const models=[];
for(const f of fs.readdirSync(path.join(ROOT,'models')).filter(f=>f.endsWith('-sq-ft-adu.html'))){
  const t=fs.readFileSync(path.join(ROOT,'models',f),'utf8');
  const h=/<h1>The ([^:<]+): a (\d+) sq ft backyard ADU<\/h1>/.exec(t); const id=/index\.html#(m\d+)"/.exec(t);
  if(!h||!id) throw new Error('cannot read model page '+f);
  const name=h[1].trim(), sqft=+h[2];
  const key=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const checklist=f.replace(/-sq-ft-adu\.html$/,'-sq-ft-adu-furnishing-checklist.pdf');
  if(!fs.existsSync(path.join(ROOT,'downloads',checklist))) throw new Error('missing checklist '+checklist);
  models.push({id:id[1],key,name,sqft,url:'models/'+f,checklist});
}
models.sort((a,b)=>+a.id.slice(1)-+b.id.slice(1));
fs.writeFileSync(path.join(ROOT,'data/models.json'),JSON.stringify(models,null,1)+'\n');

const DISCLAIMER='Planning estimate, not a quote. Building an ADU needs permit drawings from a licensed professional. Check with your city before you plan. Ranges, not promises.';
const AI_LINE='All model pictures and plans on this site are AI-generated concept images and concept plans for design inspiration, not for construction.';
const slimCity=c=>({city:c.city,slug:c.slug,county:c.county,cost_per_sqft:c.cost_per_sqft,design_pct:c.design_pct,city_fees_pct:c.city_fees_pct,rent:c.rent,fees:c.fees});
const embed=(defaultCity)=>JSON.stringify({dataAsOf:data.data_as_of,defaultCity:defaultCity||null,cities:data.cities.map(slimCity),models:models.map(m=>({key:m.key,name:m.name,sqft:m.sqft,url:m.url,checklist:m.checklist}))}).replace(/</g,'\\u003c');

const head=(o)=>`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<!-- send only the site address as referrer: calculator addresses hold the visitor's choices, and pages linked from here report the referrer to Pinterest and GoatCounter -->
<meta name="referrer" content="strict-origin">
<meta name="p:domain_verify" content="556be4e3145e0a1281252e42b33db627"/><meta name='impact-site-verification' value='a941e5ab-d446-4764-b1ca-0a5f19848af3'>
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><link rel="canonical" href="${o.canon}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${o.canon}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="stylesheet" href="calc.css">
<script type="application/ld+json">${JSON.stringify(o.ld)}</script>
</head><body>
<header class="bar"><a class="brand" href="../">ADU and Interior Designs</a><nav aria-label="Site"><a href="../#browse">12 models</a><a href="../compare.html">Compare</a><a href="./">Cost calculator</a><a href="../quiz.html">Quiz</a><a href="../guides/">Shopping guides</a><a href="../ideas/">Layout ideas</a><a href="../renovation-ideas/">Renovation ideas</a></nav></header>`;

function staticTable(c){
  const rows=models.map(m=>{const r=core.estimate(c,m.sqft,'any',20);
    return `<tr><td><a href="../${m.url}">${esc(m.name)}</a></td><td class="num">${m.sqft}</td><td class="num">${K(r.cost.low)} to ${K(r.cost.high)}</td><td class="num">${r.payback.yearsBestRounded} to ${r.payback.yearsWorstRounded}</td></tr>`;}).join('');
  return `<section id="modelstable"><h2>All 12 models in ${esc(c.city)} at a glance</h2><div class="tablewrap"><table><thead><tr><th>Model</th><th class="num">Sq ft</th><th class="num">Build cost range</th><th class="num">Payback, years (20% allowance)</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="mut small">Same math as the calculator above, full finish range, with a 20% allowance for vacancy and costs (a common planning assumption, not data). Planning estimates, not quotes. Rent ${usd(c.rent.low)} a month (HUD FY2026 Fair Market Rent for a 1-bedroom, conservative, includes utilities).</p></section>`;
}

function controls(c){
  const cityStep=c?'':`<div class="step"><span class="lab" id="city-lab">1. Pick a city</span><div class="opts" role="radiogroup" aria-labelledby="city-lab" id="city-group">${data.cities.map(x=>`<button type="button" class="opt" role="radio" aria-checked="false" data-v="${x.slug}">${esc(x.city)}</button>`).join('')}</div></div>`;
  return `<div class="panel controls">${cityStep}
<div class="step"><label class="lab" for="model">${c?'1':'2'}. Pick a model, or enter your own size</label><select id="model"><option value="">Choose a model</option></select>
<div id="customwrap" hidden><label class="lab" for="custom">Square feet (${core.MIN_SQFT} to ${core.MAX_SQFT.toLocaleString("en-US")})</label><input id="custom" type="number" inputmode="numeric" min="${core.MIN_SQFT}" max="${core.MAX_SQFT}" step="10" placeholder="for example 600"><p id="customerr" class="small mut" hidden>Enter a whole number between ${core.MIN_SQFT} and ${core.MAX_SQFT.toLocaleString("en-US")} sq ft.</p></div></div>
<div class="step"><span class="lab" id="finish-lab">${c?'2':'3'}. Finish level (optional; our assumption, not data)</span><div class="opts" role="radiogroup" aria-labelledby="finish-lab" id="finish-group">
<button type="button" class="opt" role="radio" aria-checked="true" data-v="any">Not sure (full range)</button><button type="button" class="opt" role="radio" aria-checked="false" data-v="basic">Basic</button><button type="button" class="opt" role="radio" aria-checked="false" data-v="standard">Standard</button><button type="button" class="opt" role="radio" aria-checked="false" data-v="higher">Higher-end</button></div>
<p class="small mut">Our own assumption, not data: we split the sourced cost range into thirds (lower, middle, upper). Rent does not change with size or finish.</p></div>
<div class="step"><label class="lab" for="expense">Allowance for vacancy and costs (a common planning assumption, not data)</label><select id="expense"><option value="0">None: show rent before costs</option><option value="10">10% of rent</option><option value="20" selected>20% of rent</option><option value="30">30% of rent</option></select></div></div>`;
}

function ctas(){
  return `<div id="ctas" class="ctas" hidden><h2>Next steps</h2>
<div class="btns"><button type="button" class="btn" id="btn-print">Print or save this estimate</button><a class="btn ghost" id="cta-model" href="#" hidden>See the plan</a><a class="btn ghost" id="cta-checklist" href="#" hidden>Free printable furnishing checklist (PDF)</a></div>
<div class="btns"><button type="button" class="btn ghost" id="btn-kit">Planning Kit (coming later): tap if you'd want one</button><button type="button" class="btn ghost" id="btn-builder">Builder intros: not offered yet. Tap if you'd want one</button></div>
<p id="kit-thanks" class="thanks" hidden>Your click is counted only. Nothing else was sent or collected.</p>
<p id="builder-thanks" class="thanks" hidden>Your click is counted only. Nothing else was sent or collected.</p>
<p class="small mut">These two buttons only count a click. They do not take payment, send a form or store your details.</p></div>`;
}

function footer(){
  return `<footer><p>${esc(AI_LINE)}</p><p><b>Affiliate disclosure:</b> As an Amazon Associate I earn from qualifying purchases. Some links on other pages of this site are affiliate links. This calculator has none.</p><p class="nav">ADU and Interior Designs · <a href="../about.html">About</a> · <a href="../contact.html">Contact</a> · <a href="../privacy.html">Privacy</a></p></footer>`;
}

function pageHtml(c){
  const city=c?c.city:null;
  const title=c?`ADU Cost Calculator ${city}: Build Cost, Rent and Payback`:'Bay Area ADU Cost Calculator: Build Cost, Rent and Payback';
  const desc=c?`Free ADU cost calculator for ${city}: pick one of 12 backyard ADU models, then see a build cost range, a conservative HUD-based rent range and payback. Planning estimate, not a quote.`
    :`Free ADU cost calculator for San Jose, Oakland, Fremont, Sunnyvale and San Francisco: pick one of 12 backyard ADU models and see a build cost range, rent range and payback. Planning estimate, not a quote.`;
  const canon=BASE+'calculator/'+(c?c.slug+'.html':'');
  const ld=[{"@context":"https://schema.org","@type":"WebApplication","name":title,"description":desc,"url":canon,"applicationCategory":"FinanceApplication","operatingSystem":"Any","browserRequirements":"Requires JavaScript","isAccessibleForFree":true,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"isPartOf":{"@type":"WebSite","name":"ADU and Interior Designs","url":BASE}},
    {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"ADU and Interior Designs","item":BASE},{"@type":"ListItem","position":2,"name":"Cost calculator","item":BASE+'calculator/'},...(c?[{"@type":"ListItem","position":3,"name":city,"item":canon}]:[])]}];
  const h1=c?`ADU cost calculator for ${esc(city)}`:'Bay Area ADU cost calculator';
  const lead=c?`Pick a backyard ADU model and see what it might cost to build in ${esc(city)}, what it might rent for, and how long payback might take. Every number links to its source. Outside the Bay Area? These costs are among the highest in the US and will not match your area.`
    :'Pick a city and one of the 12 backyard ADU models. See a build cost range, a conservative rent range and a simple payback. Every number links to its source. Outside the Bay Area? These costs are among the highest in the US and will not match your area.';
  const others=data.cities.filter(x=>!c||x.slug!==c.slug).map(x=>`<li><a href="${x.slug}.html">ADU cost calculator ${esc(x.city)}</a></li>`).join('');
  const about=c?`<section id="about"><h2>About the ${esc(city)} numbers</h2><ul class="src">
<li><b>Cost:</b> ${c.cost_per_sqft.scope==='regional_reference'?`we could not find an official ${esc(city)} cost per square foot, so this page uses the nearest official Bay Area figure (not specific to ${esc(city)}). `:'a county-level guide, not specific to this city. '}<a href="${c.cost_per_sqft.source_url}" rel="noopener noreferrer">${esc(c.cost_per_sqft.source_name)}</a>, checked ${c.cost_per_sqft.checked_on}.</li>
<li><b>Rent:</b> <a href="${c.rent.source_url}" rel="noopener noreferrer">HUD FY2026 Fair Market Rents</a> for ${esc(c.rent.area)} (${esc(c.rent.counties)}), checked ${c.rent.checked_on}. ${esc(c.rent.conservative_note)}</li>
<li><b>City ADU rules:</b> ${/^https?:/.test(c.adu_page_url)?`<a href="${c.adu_page_url}" rel="noopener noreferrer">${esc(city)} ADU page</a>`:'no page found'}${/^https?:/.test(c.pre_approved_plans_url)?` · <a href="${c.pre_approved_plans_url}" rel="noopener noreferrer">pre-approved plans</a>`:''}. ${esc(c.adu_page_status)}.</li>
<li><b>Fees we could not confirm:</b> ${c.fees.filter(f=>/^unknown/i.test(f.amount_or_rule)).map(f=>esc(f.name)).join(', ')||'none'}. These are not in the numbers above. Ask your city and school district.</li>
<li><b>Note:</b> ${esc(c.notes)}</li></ul></section>`:'';
  return `${head({title,desc,canon,ld})}
<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">ADU and Interior Designs</a> › ${c?`<a href="./">Cost calculator</a> › <span>${esc(city)}</span>`:'<span>Cost calculator</span>'}</nav>
<h1>${h1}</h1>
<p class="lead">${lead}</p>
${controls(c)}
<section class="panel" id="resultwrap" aria-labelledby="result-h"><h2 id="result-h" class="noprint">Your estimate</h2><p id="live" class="sr-only" role="status" aria-live="polite"></p><div id="result"><p class="empty">Pick ${c?'a model':'a city and a model'} to see the numbers.</p></div></section>
<noscript><p class="disclaimer">This calculator needs JavaScript.${c?' The table further down shows the same ranges without it.':' Open a city page (links below) for a table of ranges that works without it.'}</p></noscript>
${ctas()}
${about}
${c?staticTable(c):''}
<section id="more"><h2>${c?'Other cities':'Cities'}</h2><ul class="cities">${others}</ul></section>
<p class="small mut">${esc(DISCLAIMER)} ${esc(AI_LINE)}</p>
</main>
${footer()}
<script type="application/json" id="adu-data">${embed(c&&c.slug)}</script>
<script src="calc-core.js"></script><script src="analytics.js"></script><script data-goatcounter="https://adu-interiordesigns.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script><script src="calc.js"></script>
</body></html>
`;
}

fs.mkdirSync(path.join(ROOT,'calculator'),{recursive:true});
const urls=[BASE+'calculator/'];
fs.writeFileSync(path.join(ROOT,'calculator/index.html'),pageHtml(null));
for(const c of data.cities){fs.writeFileSync(path.join(ROOT,`calculator/${c.slug}.html`),pageHtml(c)); urls.push(BASE+`calculator/${c.slug}.html`);}
// sitemap: add the calculator URLs once (idempotent)
const sm=path.join(ROOT,'sitemap.xml'); let x=fs.readFileSync(sm,'utf8'); let added=0;
for(const u of urls){ x=x.replace(new RegExp(`<url><loc>${u.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}</loc>.*?</url>\n?`),''); } // drop old entries so lastmod is refreshed
for(const u of urls){ x=x.replace('</urlset>',`<url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>\n</urlset>`); added++; }
fs.writeFileSync(sm,x);
fs.writeFileSync(path.join(ROOT,'data/calculator_urls.json'),JSON.stringify(urls,null,1)+'\n');
console.log('built',urls.length,'calculator pages;',models.length,'models; sitemap urls added:',added);
