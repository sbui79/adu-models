// Re-applies the shared menu (nav.mjs) to the hand-edited pages that are not made by build_models.mjs.
// Usage: node apply_nav.mjs <site-dir>      Safe to re-run.
import fs from 'fs'; import path from 'path'; import {NAV,menuLinks} from './nav.mjs';
const SITE=path.resolve(process.argv[2]||'..');
const HDR=/<header class="bar">[\s\S]*?<\/header>/;
const curOf=rel=>rel.startsWith('renovation-ideas/')?'reno':rel.startsWith('calculator/')?'calc':rel==='quiz.html'?'quiz':rel==='compare.html'?'compare':rel.startsWith('guides/')?'shop':null;
let n=0;
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(['.git','.venv','img','photo','site-build','node_modules'].includes(e.name)?[]:walk(path.join(d,e.name))):[path.join(d,e.name)]);
for(const f of walk(SITE).filter(f=>f.endsWith('.html'))){
  const rel=path.relative(SITE,f); if(rel==='404.html') continue;
  const t=fs.readFileSync(f,'utf8');
  if(rel==='index.html'){ // home page keeps its own header design; only the menu links are shared
    const o=t.replace(/(<div class="adr-top">[\s\S]*?<nav aria-label="Main navigation">)[\s\S]*?(<\/nav>)/,`$1${menuLinks('','home')}$2`);
    if(o!==t){fs.writeFileSync(f,o);n++;} continue;}
  if(!HDR.test(t)) continue;
  const p='../'.repeat(rel.split('/').length-1);
  const out=t.replace(HDR,NAV(p,curOf(rel)));
  if(out!==t){fs.writeFileSync(f,out);n++;}
}
console.log('menu updated on',n,'pages');
