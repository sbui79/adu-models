// Extra pages: compare, quiz, shopping guides (rooms + gifts), printable checklists (PDF). Called from build_models.mjs.
import fs from 'fs'; import path from 'path'; import {execSync} from 'child_process';
export function buildExtras(c){
  const {O,SITE,BASE,esc,usd,PTAG,pages,urlOf,slug,dimsOf,TODAY,ITEMS,fill}=c;
  const urls=[]; const CH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const w=(rel,html)=>{const f=path.join(SITE,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,html);urls.push(BASE+rel);};
  const NAV=p=>`<header class="bar"><a class="brand" href="${p}">ADU and Interior Designs</a><nav aria-label="Site"><a href="${p}#browse">12 models</a><a href="${p}compare.html">Compare</a><a href="${p}calculator/">Cost calculator</a><a href="${p}quiz.html">Quiz</a><a href="${p}guides/">Shopping guides</a><a href="${p}ideas/">Layout ideas</a><a href="${p}renovation-ideas/">Renovation ideas</a></nav></header>`;
  const FOOT=p=>`<footer><p>ADU and Interior Designs · concept images and plans for design inspiration · <a href="${p}about.html">About</a> · <a href="${p}contact.html">Contact</a> · <a href="${p}privacy.html">Privacy</a></p><p class="small">As an Amazon Associate I earn from qualifying purchases. Pictures are AI-generated concept images; plans are not for construction.</p></footer>`;
  const shell=({title,desc,rel,depth,body,ld,og})=>{const p='../'.repeat(depth);const canon=BASE+rel;
    return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="p:domain_verify" content="556be4e3145e0a1281252e42b33db627"/><meta name='impact-site-verification' value='a941e5ab-d446-4764-b1ca-0a5f19848af3'>
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canon}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${BASE}${og||'img/m1-ext.jpg'}"><meta property="og:url" content="${canon}">
<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="stylesheet" href="${p}model.css">${ld?`<script type="application/ld+json">${JSON.stringify(ld)}</script>`:''}
${PTAG}</head><body>${NAV(p)}<main>${(depth===1&&rel!=='guides/')?body.replace(/(<p class="lead">[\s\S]*?<\/p>)/,'$1<p class="mut small disc1">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links; Wayfair, Target and Home Depot buttons are plain search links.</p>'):body}</main>${FOOT(p)}</body></html>`;};
  const crumbs=(p,label)=>`<nav class="crumbs" aria-label="Breadcrumb"><a href="${p}">ADU and Interior Designs</a> › <span>${esc(label)}</span></nav>`;
  const links=(stores,q)=>[...stores].map(s=>{const [nm,f]=O.STORES[s];return `<a href="${esc(f(encodeURIComponent(q)))}" rel="${s==='a'?'sponsored ':''}noopener" target="_blank">${nm}</a>`;}).join('');
  const DISC='<p class="mut small"><b>Affiliate disclosure:</b> As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links; Wayfair, Target and Home Depot buttons are plain search links. Prices and sizes are estimates and vary by product.</p>';
  // standard (balanced) tokens from the Modern Studio look
  const base=O.MODELS[0]; O.st.m=base.id; O.st.look=null; O.st.budget='balanced'; O.st.needs=new Set(); O.st.removed=new Set(); O.st.added=[];
  const tk=O.tokens();
  const row=i=>`<li><div class="it"><b>${esc(i.name)}</b><span class="mut">${esc(i.size)}${i.fin?' · '+esc(i.fin):''}</span><span class="pl">${esc(O.PLACE[i.k]||'')}</span></div><div class="pr">${usd(i.low)}–${usd(i.high)}</div><div class="ln">${links(i.stores,i.q)}</div></li>`;
  const mk=r=>({k:r[0],cat:r[1],room:r[2],name:r[3],size:fill(r[4],tk).replace(/^(\d+) inch/,'$1 in'),low:Math.round(r[5]/10)*10,high:Math.round(r[6]/10)*10,stores:r[7],fin:fill(r[8],tk).replace(/^./,x=>x.toUpperCase()),q:fill(r[9],tk),tier:r[10],need:r[11]||''});
  const all=ITEMS.map(mk);
  // ---------- shopping guides by room ----------
  const NEEDN={office:'If you work from home',pets:'If you have pets',kids:'If you have kids',rental:'If you rent it out',aging:'If you want it easy for older guests',entertain:'If you like to host'};
  const ROOMS=[
   ['Living','living-room-shopping-list','Living room','Small-space living room shopping list','One seating group, one rug and good lighting do most of the work in a small living room. This list is sized for a 12 to 16 ft wide room.'],
   ['Kitchen','kitchen-shopping-list','Kitchen','Small kitchen shopping list','A compact kitchen needs appliances that fit 24 to 30 inch openings, plus a short list of tools you really use.'],
   ['Bedroom','bedroom-shopping-list','Bedroom','Guest bedroom shopping list','A queen bed, two lamps and good bedding make a guest bedroom feel like a hotel room. Closet organizers double the storage.'],
   ['Bath','bathroom-shopping-list','Bathroom','Small bathroom shopping list','In a small bathroom, wall storage and a 30 to 36 inch vanity beat floor clutter.'],
   ['Entry','entry-and-laundry-shopping-list','Entry and laundry','Entry, laundry and safety shopping list','The entry takes the daily wear. A bench, hooks and a smart lock help, and every home needs smoke and CO alarms.'],
   ['Outdoor','patio-and-porch-shopping-list','Patio and porch','Patio and porch shopping list','A bistro set, planters and warm lighting turn a small slab into another room.']];
  const guideCards=[];
  for(const [rk,sl,short,h1,intro] of ROOMS){
    const its=all.filter(i=>i.room===rk); const base_=its.filter(i=>!i.need);
    const sec=(h,arr)=>arr.length?`<h3>${h}</h3><ul class="items">${arr.map(row).join('')}</ul>`:'';
    const needs=Object.keys(NEEDN).map(n=>sec(NEEDN[n],its.filter(i=>i.need===n))).join('');
    const rel=`guides/${sl}.html`; const lo=base_.filter(i=>i.tier<=1).reduce((a,i)=>a+i.low,0), hi=base_.filter(i=>i.tier<=1).reduce((a,i)=>a+i.high,0);
    const title=`${h1}: ${base_.length} Pieces With Sizes and Placement`;
    const desc=`${intro} ${base_.length} pieces with sizes, estimated prices and where each one goes.`.slice(0,300);
    const body=`${crumbs('../',short+' guide')}<h1>${esc(h1)}</h1><p class="lead">${esc(intro)}</p>
<p class="chips"><span>${base_.length} pieces</span><span>about ${usd(lo)}–${usd(hi)} for the core list</span></p>
${sec('The essentials',base_.filter(i=>i.tier===0))}${sec('Worth adding',base_.filter(i=>i.tier===1))}${sec('Finishing touches',base_.filter(i=>i.tier===2))}${needs}
${DISC}<p>Want this list sized to a specific home? <a href="../#browse">Pick one of the 12 backyard ADU models</a> or <a href="../quiz.html">take the 1-minute quiz</a>.</p>`;
    w(rel,shell({title,desc,rel,depth:1,body,ld:[{"@context":"https://schema.org","@type":"ItemList","name":h1,"itemListElement":base_.map((i,n)=>({"@type":"ListItem","position":n+1,"name":i.name}))}]}));
    guideCards.push({rel:sl+'.html',h1,short,n:base_.length});
  }
  // ---------- gift guide ----------
  const GIFTKEYS=['throws','pillows','candles','baskets','boards','knives','platters','cocktail','bathset','doormat','planters','string','smartbulbs','soundmachine','wallclock','towels','glasses','canisters','pathlights','hooks','bathmat','lamps','plant','cookware','kettle'];
  const gifts=GIFTKEYS.map(k=>all.find(i=>i.k===k)).filter(Boolean);
  const bands=[['Under $30',g=>g.low<=30],['$30 to $75',g=>g.low>30&&g.low<=75],['$75 and up',g=>g.low>75]];
  const gbody=`${crumbs('../','Housewarming gifts')}<h1>Housewarming gifts for a new backyard guest house</h1><p class="lead">Practical, pretty gifts for someone moving into an ADU, guest house or small home. Each one fits a small space and links to search results on Amazon, Wayfair and Target.</p>
${bands.map(([h,f])=>{const a=gifts.filter(f);return a.length?`<h3>${h}</h3><ul class="items">${a.map(row).join('')}</ul>`:''}).join('')}
${DISC}<p>Planning a whole home? See the <a href="../#browse">12 backyard ADU models</a> and their full furnishing lists.</p>`;
  const gdesc='Housewarming gift ideas for a new ADU, backyard guest house or small home: throws, kitchen tools, plants, lights and more, with sizes and estimated prices.';
  w('guides/housewarming-gifts-for-a-new-guest-house.html',shell({title:'Housewarming Gifts for a New Backyard Guest House or ADU',desc:gdesc,rel:'guides/housewarming-gifts-for-a-new-guest-house.html',depth:1,body:gbody}));
  // ---------- SEO guides (drafted 2026-12-18 with Sarah's plan) ----------
  const seoCards=[]; const seoPages=[];
  const modelStats=O.MODELS.map(m=>{O.st.m=m.id;O.st.look=null;O.st.budget='balanced';O.st.needs=new Set();O.st.removed=new Set();O.st.added=[];const its=O.currentItems();return {m,n:its.length,lo:its.reduce((a,i)=>a+i.low,0),hi:its.reduce((a,i)=>a+i.high,0)};});
  O.st.m=base.id;
  const rd=(m,n)=>{const r=m.rooms.find(x=>x[0]===n);return r?`${O.ftin(r[1])} × ${O.ftin(r[2])}`:'—';};
  const mrow=s=>`<tr><td><a href="../${urlOf(s.m)}">${esc(s.m.n)}</a></td><td class="num">${s.m.sqft}</td><td>${esc(s.m.dim)}</td><td>${rd(s.m,'Bedroom')}</td><td>${rd(s.m,'Living room')}</td></tr>`;
  const mtable=`<div class="tablewrap"><table><thead><tr><th>Model</th><th>Sq ft</th><th>Footprint</th><th>Bedroom</th><th>Living room</th></tr></thead><tbody>${[...modelStats].sort((a,b)=>a.m.sqft-b.m.sqft).map(mrow).join('')}</tbody></table></div><p class="mut small">Room sizes from each concept plan. Every model page has a furnishing list of about ${modelStats[0].n} pieces; the standard list is estimated at ${usd(modelStats[0].lo)} to ${usd(modelStats[0].hi)} and a smaller home may need fewer pieces. Prices vary by product and store.</p>`;
  const faqLd=(rel,title,desc,qa)=>({'@context':'https://schema.org','@graph':[{'@type':'Article',headline:title,description:desc,mainEntityOfPage:BASE+rel,dateModified:TODAY,author:{'@type':'Organization',name:'ADU and Interior Designs'}},{'@type':'FAQPage',mainEntity:qa.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}]});
  const faqHtml=qa=>`<h2>Common questions</h2>${qa.map(([q,a])=>`<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`;
  const seo=(rel,title,desc,h1,lead,body,qa)=>{seoPages.push(rel);seoCards.push({rel:rel.replace('guides/',''),h1});w(rel,shell({title,desc,rel,depth:1,ld:faqLd(rel,title,desc,qa),body:`${crumbs('../','Shopping guides')}<h1>${esc(h1)}</h1><p class="lead">${esc(lead)}</p>${body}${faqHtml(qa)}${DISC}<p>Next: <a href="../quiz.html">take the 1-minute quiz</a>, <a href="../compare.html">compare all 12 models</a> or browse the <a href="index.html">room-by-room shopping guides</a>.</p>`}));};
  const top=(room,n)=>all.filter(i=>i.room===room&&!i.need&&i.tier===0).slice(0,n);
  const sect=(h,arr)=>arr.length?`<h3>${h}</h3><ul class="items">${arr.map(row).join('')}</ul>`:'';
  // 1. How to furnish a small ADU
  {const qa=[['How much does it cost to furnish a small ADU?',`The standard balanced furnishing list on this site (about ${modelStats[0].n} pieces) is estimated at ${usd(modelStats[0].lo)} to ${usd(modelStats[0].hi)}. A smaller home may need fewer pieces, and prices vary by product and store. These are estimates, not quotes.`],['What should I buy first?','The big pieces that set the layout: bed, sofa, refrigerator and any table. Then rug, lighting and storage. Small decor comes last, once you know what the room needs.'],['How much walking space do I need?','A common rule of thumb is about 30 to 36 inches for walkways and about 42 inches in a kitchen aisle. Measure your plan before you buy.']];
   seo('guides/how-to-furnish-a-small-adu.html','How to Furnish a Small ADU: Order, Sizes and Budget','A step-by-step way to furnish a small ADU or backyard guest house: what to buy first, sizes that fit, and an estimated budget for 12 plan sizes.','How to furnish a small ADU, step by step','Buy the big pieces first, leave room to walk, then add light, storage and decor. Here is the order, the sizes that fit and what it tends to cost.',`
<h2>1. Measure and sketch the plan</h2><p>Write down each room's length and width and mark doors, windows and the swing of every door. Our <a href="../compare.html">compare page</a> lists room sizes for all 12 concept models, for example the Modern Studio's bedroom at ${rd(O.MODELS[0],'Bedroom')} and living room at ${rd(O.MODELS[0],'Living room')}.</p>
<h2>2. Buy the layout-setting pieces first</h2><p>The bed, sofa, refrigerator and any table decide where everything else goes. A queen bed needs about 60 × 80 inches of floor plus walking room on at least two sides. Pick pieces that fit the room with space to spare, not exactly.</p>
${sect('Start here',[...top('Bedroom',2),...top('Living',3),...top('Kitchen',2)])}
<h2>3. Leave walking room</h2><p>Rules of thumb used by many designers: keep about 30 to 36 inches for main walkways, about 42 inches for a kitchen aisle, and about 14 to 18 inches between a sofa and coffee table. They are guides, not code.</p>
<h2>4. Add rug, lighting and storage</h2><p>A rug that fits under the front legs of the sofa makes a small room feel organized. Use three layers of light (ceiling, lamps, task) and add wall or vertical storage before floor storage.</p>
<h2>5. Finish with decor</h2><p>Mirrors, plants and art come last. See the room lists: <a href="living-room-shopping-list.html">living room</a>, <a href="kitchen-shopping-list.html">kitchen</a>, <a href="bedroom-shopping-list.html">bedroom</a>, <a href="bathroom-shopping-list.html">bathroom</a>, <a href="entry-and-laundry-shopping-list.html">entry and laundry</a> and <a href="patio-and-porch-shopping-list.html">patio</a>.</p>
<h2>Room sizes for the 12 plans</h2>${mtable}`,qa);}
  // 2. ADU furniture ideas
  {const qa=[['What furniture works best in an ADU?','Pieces that fit the room with room to walk: a queen bed with storage, a loveseat or apartment sofa, a drop-leaf or small round table, and vertical storage.'],['How big should the sofa be in a small living room?','Many small living rooms fit a sofa of about 72 to 84 inches, with walkways kept clear. Measure the wall and the path from the door first.'],['Where can I see these in a real plan?','Each of the 12 model pages shows room pictures and the full furnishing list with sizes and where each piece goes.']];
   seo('guides/adu-furniture-ideas.html','ADU Furniture Ideas: Pieces That Fit Small Spaces','ADU furniture ideas by room with sizes, estimated prices and placement tips, plus links to 12 backyard ADU plans with full furnishing lists.','ADU furniture ideas that fit small spaces','Pick pieces sized for the room. These are the essentials for each room, with size, estimated price and where each one goes.',`
${sect('Living room',top('Living',6))}${sect('Bedroom',top('Bedroom',6))}${sect('Kitchen',top('Kitchen',6))}${sect('Bathroom',top('Bath',5))}
<h2>See furniture in a full plan</h2><p>Pick a size and see the furniture list for that exact floor plan:</p>${mtable}`,qa);}
  // 3. Budget guest house
  {const roomsB=['Living','Kitchen','Bedroom','Bath','Entry','Outdoor'];const sum=(f,k)=>all.filter(f).reduce((a,i)=>a+i[k],0);const rowsB=roomsB.map(r=>{const e=all.filter(i=>i.room===r&&!i.need&&i.tier===0);const b=all.filter(i=>i.room===r&&!i.need&&i.tier<=1);const lo=e.reduce((a,i)=>a+i.low,0),hi=e.reduce((a,i)=>a+i.high,0),lo2=b.reduce((a,i)=>a+i.low,0),hi2=b.reduce((a,i)=>a+i.high,0);return {r,ne:e.length,lo,hi,lo2,hi2};});
   const tl=rowsB.reduce((a,x)=>a+x.lo,0),th=rowsB.reduce((a,x)=>a+x.hi,0),bl=rowsB.reduce((a,x)=>a+x.lo2,0),bh=rowsB.reduce((a,x)=>a+x.hi2,0);
   const qa=[['What is a realistic budget to furnish a guest house?',`Using this site's lists, essentials alone come to roughly ${usd(tl)} to ${usd(th)}, and adding the "worth adding" pieces brings it to about ${usd(bl)} to ${usd(bh)}. These are estimates for a typical plan.`],['Where can I save money?','Buy the bed, mattress and sofa new or nearly new, and save on side tables, decor and storage. Compare store prices, since the same size can vary a lot.'],['Where should I not cut corners?','Mattress, lighting and smoke and carbon monoxide alarms. They affect comfort and safety every day.']];
   seo('guides/backyard-guest-house-ideas-on-a-budget.html','Backyard Guest House Ideas on a Budget: What to Buy First','Furnish a backyard guest house on a budget: essentials by room, estimated costs, where to save and where not to, with sizes and store links.','Backyard guest house ideas on a budget','Start with the essentials, live in the space, then add the extras. Here is what the essentials cost room by room.',`
<h2>Budget by room (estimates)</h2><div class="tablewrap"><table><thead><tr><th>Room</th><th>Essentials</th><th>Essentials + worth adding</th></tr></thead><tbody>${rowsB.map(x=>`<tr><td>${esc(O.ROOMN[x.r]||x.r)}</td><td>${usd(x.lo)}–${usd(x.hi)}</td><td>${usd(x.lo2)}–${usd(x.hi2)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${usd(tl)}–${usd(th)}</b></td><td><b>${usd(bl)}–${usd(bh)}</b></td></tr></tbody></table></div><p class="mut small">Based on the Modern Studio (480 sq ft) look and the standard list; a larger home may need more pieces. Estimates only.</p>
<h2>Buy in this order</h2><ol><li>Bed, mattress and bedding, so the space is usable for a guest.</li><li>Refrigerator and basic cookware, if there is a kitchen.</li><li>Sofa or two chairs, a rug and lamps.</li><li>Safety: smoke and CO alarms and a fire extinguisher.</li><li>Storage, then decor.</li></ol>
${sect('Bedroom essentials',top('Bedroom',6))}${sect('Living room essentials',top('Living',5))}
<h2>Save here, spend here</h2><ul><li><b>Save:</b> side tables, decor, art, baskets, throw pillows.</li><li><b>Spend:</b> mattress, lighting, anything you touch every day.</li></ul>
<p>Full lists with sizes and store links: <a href="bedroom-shopping-list.html">bedroom</a>, <a href="living-room-shopping-list.html">living room</a>, <a href="kitchen-shopping-list.html">kitchen</a>.</p>`,qa);}
  // 4. 400 sq ft tiny house layout
  {const t=O.MODELS.find(x=>x.id==='m12');const qa=[['How do you lay out furniture in a 400 sq ft tiny house?','Think in zones along the length: entry and kitchen, living, then sleeping at the far end. Keep one clear walkway down the middle and use furniture that does two jobs.'],['What size bed fits a narrow tiny house?','A queen bed fits many 11 to 12 foot bedrooms with walking room on two sides. In a tighter room, a full bed or a bed with built-in storage can free up floor.'],['Is the Tiny House model a house on wheels?','No. It is a 14 by 30 foot concept plan for a small backyard ADU, drawn for furniture planning. It is not for construction.']];
   seo('guides/400-sq-ft-tiny-house-furniture-layout.html','400 Sq Ft Tiny House Furniture Layout: Zones, Sizes, Lists','A furniture layout for a 400 to 420 sq ft narrow tiny house or ADU: zones, room sizes, furniture that fits and a shopping list with store links.','A furniture layout for a 400 sq ft tiny house','On a narrow plan, line the rooms up in zones and keep one clear path. This layout uses our 420 sq ft Tiny House concept (14 ft wide by 30 ft long).',`
<h2>The plan at a glance</h2><div class="tablewrap"><table><thead><tr><th>Room</th><th>Size</th></tr></thead><tbody>${t.rooms.map(r=>`<tr><td>${esc(r[0])}</td><td>${O.ftin(r[1])} × ${O.ftin(r[2])}</td></tr>`).join('')}</tbody></table></div>
<p>See the <a href="../${urlOf(t)}">full ${esc(t.n)} page</a> for pictures, the plan and the furnishing list.</p>
<h2>Layout by zone</h2><ul><li><b>Entry and kitchen:</b> keep the door swing clear and put tall storage near the entry. A 24 inch refrigerator and a compact range save width.</li><li><b>Living:</b> one loveseat or small sofa, a narrow console and a rug. Mount the TV on the wall.</li><li><b>Sleeping:</b> a queen bed centered on the end wall with two small nightstands or wall lamps.</li><li><b>Bath:</b> a 30 to 36 inch vanity and wall storage above the toilet.</li></ul>
<h2>Furniture that works hard</h2>${sect('Living',top('Living',4))}${sect('Bedroom',top('Bedroom',4))}
<p>Other small plans: <a href="../${urlOf(O.MODELS.find(x=>x.id==='m1'))}">Modern Studio (480 sq ft)</a> and <a href="../${urlOf(O.MODELS.find(x=>x.id==='m8'))}">A-Frame (480 sq ft)</a>. Or see all sizes on the <a href="../compare.html">compare page</a>.</p>`,qa);}
  // 5. ADU vs tiny house
  {const qa=[['Is a tiny house the same as an ADU?','Not always. "ADU" is a legal term for a second small home on a residential lot. A "tiny house" can mean a small home on a foundation or a home on wheels, and the rules differ.'],['Can I rent out an ADU?','Many places allow it, but rules vary by city and state, including owner-occupancy and short-term rental limits. Check with your local planning department.'],['Which should I plan for?','If you want a permanent small home or guest house in your backyard, plan around the ADU rules in your city first. If you want to move the home, check how your area classifies homes on wheels.']];
   seo('guides/adu-vs-tiny-house.html','ADU vs Tiny House: Differences, Rules and What to Plan For','ADU vs tiny house: how they differ in size, foundation, permits and use, plus how to plan and furnish either, with links to 12 small home plans.','ADU vs tiny house: what is the difference?','They overlap, but the words mean different things. This is a plain-language guide. Rules vary by city, so check yours before you plan.',`
<div class="tablewrap"><table><thead><tr><th></th><th>ADU (accessory dwelling unit)</th><th>Tiny house</th></tr></thead><tbody>
<tr><td>What it is</td><td>A second, separate small home on a residential lot</td><td>A very small home; may be on a foundation or on wheels</td></tr>
<tr><td>Typical size</td><td>Often 400 to 1,200 sq ft, set by local rules</td><td>Often under 400 sq ft</td></tr>
<tr><td>Foundation</td><td>Usually a permanent foundation</td><td>Foundation or wheels</td></tr>
<tr><td>Permits</td><td>Building permit usually required</td><td>Depends; wheels may be treated as an RV or vehicle</td></tr>
<tr><td>Rental</td><td>Often allowed with local conditions</td><td>Varies widely</td></tr></tbody></table></div>
<p class="mut small">These are general patterns, not legal advice. Local rules decide. Ask your city or county planning department.</p>
<h2>Plans to look at</h2><p>The 12 concept plans on this site range from ${Math.min(...O.MODELS.map(m=>m.sqft))} to ${Math.max(...O.MODELS.map(m=>m.sqft))} sq ft. The smallest is the <a href="../${urlOf(O.MODELS.find(x=>x.id==='m12'))}">Tiny House</a> at 420 sq ft. They are concept plans for design inspiration and furniture planning, not for construction.</p>${mtable}
<p>Not sure which size fits you? <a href="../quiz.html">Take the 1-minute quiz</a>.</p>`,qa);}
  // guides hub
  const hub=`${crumbs('../','Shopping guides')}<h1>Shopping guides for backyard ADUs and small homes</h1><p class="lead">Room-by-room lists with sizes, estimated prices and where each piece goes, plus a gift guide.</p>
<div class="ideas">${guideCards.map(g=>`<a class="idea" href="${g.rel}"><b>${esc(g.h1)}</b><span class="mut">${g.n} pieces</span></a>`).join('')}<a class="idea" href="housewarming-gifts-for-a-new-guest-house.html"><b>Housewarming gifts for a new guest house</b><span class="mut">${gifts.length} gift ideas</span></a>${seoCards.map(g=>`<a class="idea" href="${g.rel}"><b>${esc(g.h1)}</b><span class="mut">Guide</span></a>`).join('')}</div>`;
  w('guides/index.html',shell({title:'Shopping Guides for Backyard ADUs and Small Homes',desc:'Room-by-room shopping lists for backyard ADUs and small homes, with sizes, estimated prices, placement tips and a housewarming gift guide.',rel:'guides/',depth:1,body:hub}));
  urls[urls.length-1]=BASE+'guides/';
  // ---------- compare ----------
  const sorted=[...O.MODELS].sort((a,b)=>a.sqft-b.sqft);
  const room=(m,n)=>{const r=m.rooms.find(x=>x[0]===n);return r?`${O.ftin(r[1])} × ${O.ftin(r[2])}`:'';};
  const best={m1:'Small yards, work-from-home studio',m2:'Narrow side yards',m3:'Privacy and a courtyard patio',m4:'Families, largest living room',m5:'Entertaining, big living area',m6:'Light, airy guest house',m7:'Lots matching a craftsman main house',m8:'A dramatic glass front',m9:'Looks like a duplex from the street',m10:'Indoor-outdoor living',m11:'Warm wood, low profile',m12:'The narrowest lots, 14 ft wide'};
  const trs=sorted.map(m=>`<tr><th scope="row"><a href="${urlOf(m)}">${esc(m.n)}</a></th><td class="num">${m.sqft}</td><td>${esc(m.dim)}</td><td>${room(m,'Living room')}</td><td>${room(m,'Bedroom')}</td><td>${room(m,'Kitchen')}</td><td>${esc(O.LOOKS[m.look].n)}</td><td>${esc(best[m.id]||'')}</td></tr>`).join('');
  const cb=`${crumbs('./','Compare models')}<h1>Compare all 12 backyard ADU models</h1><p class="lead">Size, footprint and room sizes side by side, from the 420 sq ft Tiny House to the 650 sq ft Farmhouse. Every model has one bedroom and one bathroom. Tap a name for its pictures, plan and furnishing list.</p>
<div class="tablewrap"><table class="cmp"><thead><tr><th>Model</th><th>Sq ft</th><th>Footprint</th><th>Living room</th><th>Bedroom</th><th>Kitchen</th><th>Look</th><th>Good for</th></tr></thead><tbody>${trs}</tbody></table></div>
<p class="mut small">Furnishing costs are similar across models because every home gets a full list: roughly ${usd(pages[0].lo)}–${usd(pages[0].hi)} for the balanced list on each page. Concept plans for design inspiration, not for construction. Pictures are AI-generated concept images.</p>
<p><a class="btn" href="quiz.html">Not sure? Take the 1-minute quiz</a></p>`;
  w('compare.html',shell({title:'Compare 12 Backyard ADU Models by Size, Footprint and Room Sizes',desc:'A side-by-side table of 12 backyard ADU concept models from 420 to 650 sq ft: footprint, living room, bedroom and kitchen sizes, style and best use.',rel:'compare.html',depth:0,body:cb}));
  // ---------- quiz ----------
  const QM=O.MODELS.map(m=>({id:m.id,n:m.n,sqft:m.sqft,look:m.look,url:urlOf(m),dim:m.dim,tag:m.tag}));
  const quiz=`${crumbs('./','Which ADU fits your yard?')}<h1>Which backyard ADU fits your yard?</h1><p class="lead">Four quick questions point you to the models that fit. Nothing is saved or sent anywhere.</p>
<div id="quiz"></div><noscript><p>This quiz needs JavaScript. You can also <a href="compare.html">compare all 12 models</a>.</p></noscript>
<div id="result" hidden></div>
<script>
const M=${JSON.stringify(QM)};
const Q=[
 {q:'What will you mostly use it for?',a:[['guest','Guests and family visits'],['rental','Renting it out'],['work','Working from home'],['family','A family member or full-time living']]},
 {q:'How much room do you have?',a:[['narrow','A narrow strip, under 16 ft wide'],['std','A normal backyard side'],['wide','A wide, open yard']]},
 {q:'Which look do you like?',a:[['modern','Clean and modern'],['cottage','Cozy cottage or craftsman'],['farmhouse','Farmhouse and barn'],['midcentury','Warm mid-century'],['contemporary','Contemporary glass'],['coastal','Light and coastal']]},
 {q:'How big do you want it?',a:[['s','Compact, up to 500 sq ft'],['m','Mid-size, 520 to 580 sq ft'],['l','Roomy, 600 sq ft and up']]}];
const USE={guest:{m3:2,m6:2,m7:2,m10:1,m11:2},rental:{m3:3,m9:2,m6:1,m1:1},work:{m5:3,m4:2,m1:2,m8:1},family:{m4:3,m5:2,m2:2,m9:2}};
const ROOM={narrow:{m12:5,m2:2,m9:2,m1:1,m8:1},std:{},wide:{m3:3,m4:2,m5:2}};
const SZ=m=>m.sqft<=500?'s':m.sqft<=580?'m':'l';
let step=0,ans=[];const $=id=>document.getElementById(id);
function show(){const el=$('quiz');if(step>=Q.length){done();return;}const q=Q[step];
 el.innerHTML='<p class="mut">Question '+(step+1)+' of '+Q.length+'</p><h2>'+q.q+'</h2><div class="opts">'+q.a.map((o,i)=>'<button type="button" class="opt" data-i="'+i+'">'+o[1]+'</button>').join('')+'</div>';
 el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{ans.push(q.a[+b.dataset.i][0]);step++;show();});}
function done(){$('quiz').hidden=true;const [use,room,look,size]=ans;
 const sc=M.map(m=>({m,s:(USE[use][m.id]||0)+(ROOM[room][m.id]||0)+(m.look===look?4:0)+(SZ(m)===size?3:0)})).sort((a,b)=>b.s-a.s||a.m.sqft-b.m.sqft).slice(0,3);
 $('result').hidden=false;$('result').innerHTML='<h2>Your best matches</h2><div class="mcs">'+sc.map((x,i)=>'<a class="mc" href="'+x.m.url+'"><img src="img/'+x.m.id+'-ext.jpg" alt="'+x.m.n+' backyard ADU, AI-generated concept image" width="435" height="240"><b>'+(i?'':'Best match: ')+x.m.n+'</b><span>'+x.m.sqft+' sq ft · '+x.m.dim+'</span></a>').join('')+'</div><p class="mut small">A playful guide, not design or legal advice. Concept plans, not for construction; check your city\\'s ADU rules and setbacks.</p><p><button type="button" class="btn" id="again">Start over</button> <a class="btn ghost" href="compare.html">Compare all 12</a></p>';
 $('again').onclick=()=>{step=0;ans=[];$('result').hidden=true;$('quiz').hidden=false;show();};}
show();
</script>`;
  w('quiz.html',shell({title:'Which Backyard ADU Fits Your Yard? A 1-Minute Quiz',desc:'Answer four quick questions and get matched with the backyard ADU models that fit your space, style and use. Nothing is saved.',rel:'quiz.html',depth:0,body:quiz}));
  // ---------- printable checklists (PDF) ----------
  const printCss=`@page{size:Letter;margin:.55in}*{box-sizing:border-box}body{font:11px/1.35 Helvetica,Arial,sans-serif;color:#1b2220;margin:0}h1{font:700 22px Georgia,serif;margin:0 0 2px}h2{font:700 14px Georgia,serif;margin:14px 0 4px;border-bottom:1px solid #999;padding-bottom:2px;break-after:avoid}.sub{color:#555;margin:0 0 8px}.top{display:flex;gap:16px;align-items:flex-start}.top .bp{width:230px;flex:none}.top .bp svg{width:100%;height:auto}.rooms td,.rooms th{padding:1px 8px 1px 0;text-align:left;font-size:10.5px}ul{list-style:none;margin:0;padding:0}li{display:flex;gap:7px;padding:3px 0;border-bottom:1px dotted #bbb;break-inside:avoid}li i{flex:none;width:11px;height:11px;border:1.4px solid #333;margin-top:2px}li .t{flex:1}li b{font-weight:700}li .s{color:#555}li .p{flex:none;font-weight:700}.foot{margin-top:14px;font-size:9.5px;color:#555;border-top:1px solid #999;padding-top:6px}`;
  fs.mkdirSync(path.join(path.dirname(new URL(import.meta.url).pathname),'print'),{recursive:true});
  fs.mkdirSync(path.join(SITE,'downloads'),{recursive:true});
  const pdfs=[];
  for(const m of O.MODELS){
    O.st.m=m.id; O.st.look=null; O.st.budget='balanced'; O.st.needs=new Set(); O.st.removed=new Set(); O.st.added=[];
    const its=O.currentItems(); const byRoom={}; its.forEach(i=>(byRoom[i.room]=byRoom[i.room]||[]).push(i));
    const lo=its.reduce((a,i)=>a+i.low,0), hi=its.reduce((a,i)=>a+i.high,0);
    const secs=['Living','Kitchen','Bedroom','Bath','Play','Entry','Outdoor','Extras'].filter(r=>byRoom[r]).map(r=>`<h2>${esc(O.ROOMN[r]||r)}</h2><ul>${byRoom[r].map(i=>`<li><i></i><span class="t"><b>${esc(i.name)}</b> <span class="s">${esc(i.size)}${i.fin?' · '+esc(i.fin):''}</span></span><span class="p">${usd(i.low)}–${usd(i.high)}</span></li>`).join('')}</ul>`).join('');
    const html=`<!doctype html><html><head><meta charset="utf-8"><style>${printCss}</style></head><body><h1>The ${esc(m.n)}: furnishing checklist</h1><p class="sub">${m.sqft} sq ft · ${esc(m.dim)} · 1 bed, 1 bath · ${its.length} pieces, about ${usd(lo)}–${usd(hi)}</p>
<div class="top"><div class="bp">${O.blueprint(m)}</div><div><table class="rooms"><tr><th>Room</th><th>Size</th></tr>${m.rooms.map(([n,a,b])=>`<tr><td>${esc(n)}</td><td>${O.ftin(a)} × ${O.ftin(b)}</td></tr>`).join('')}</table><p class="sub" style="margin-top:8px">${esc(m.d)}</p></div></div>${secs}
<p class="foot">Concept plan for design inspiration and furniture planning, not for construction. Prices and sizes are estimates. Pictures, links and the interactive list: ${BASE}${urlOf(m)}</p></body></html>`;
    const hp=path.join(path.dirname(new URL(import.meta.url).pathname),'print',`${m.id}.html`); fs.writeFileSync(hp,html);
    const out=path.join(SITE,'downloads',`${slug(m)}-furnishing-checklist.pdf`);
    execSync(`"${CH}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${out}" "file://${hp}"`,{stdio:'ignore'});
    pdfs.push({id:m.id,file:`downloads/${path.basename(out)}`});
  }
  return {urls,pdfs};
}
