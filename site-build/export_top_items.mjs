// Writes data/product-links.csv: the highest-value items, with the current Amazon search link and an empty column for a checked product URL.
// URLs already pasted in the CSV are kept. Usage: node export_top_items.mjs <site-dir>
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const SITE=path.resolve(process.argv[2]||'..');
const src=fs.readFileSync(path.join(SITE,'customize.html'),'utf8').split('\n');
const s0=src.findIndex(l=>l.startsWith('const $=id=>document.getElementById')), s1=src.findIndex(l=>l.startsWith('/* ---------- item pictures'));
const stub=new Proxy(function(){},{get:()=>stub,apply:()=>stub,set:()=>true});
const ctx={document:stub,window:stub,console,location:{hash:''}}; vm.createContext(ctx);
vm.runInContext(src.slice(s0,s1).join('\n')+';globalThis.__o={MODELS,STORES,storeKeys,st,currentItems};',ctx);
const O=ctx.__o; O.st.m=O.MODELS[0].id; O.st.look=null; O.st.budget='balanced'; O.st.needs=new Set(); O.st.removed=new Set(); O.st.added=[];
// Highest-value pieces first (price x how many people buy one). Edit this list to change the sheet.
const TOP=['sofa','mattress','bed','rug','fridge','range','tv','wd','console','coffee','chair','floorlamp','dresser','nightstands','bedding'];
const f=path.join(SITE,'data/product-links.csv');
const old={};
if(fs.existsSync(f)) for(const l of fs.readFileSync(f,'utf8').split(/\r?\n/).slice(1)){
  const m=/^"([a-z0-9]+)".*,"(https?:[^"]*)"\s*$/.exec(l); if(m) old[m[1]]=m[2];}
const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
const items=O.currentItems();
const rows=[['item_key','item','room','est_price','what_to_look_for','current_amazon_search_link','checked_product_url_PASTE_HERE']];
for(const k of TOP){const i=items.find(r=>r.k===k); if(!i) continue;
  rows.push([k,i.name,i.room,`$${i.low}-$${i.high}`,[i.size,i.fin].filter(Boolean).join(' · '),O.STORES.a[1](encodeURIComponent(i.q),null),old[k]||'']);}
fs.mkdirSync(path.dirname(f),{recursive:true});
fs.writeFileSync(f,rows.map(r=>r.map(q).join(',')).join('\n')+'\n');
console.log('wrote',f,rows.length-1,'items');
