// Guards for Pixel Layers on this site: no recognition and no model files, valid tag documents that match the markers, a private and honest Tag your room page, and file versions.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import {createHash} from 'node:crypto'; import {createRequire} from 'node:module'; import {validate} from '../pixel-layers-schema.mjs';
const R=path.resolve(import.meta.dirname,'../..'), read=f=>fs.readFileSync(path.join(R,f),'utf8'), PL=createRequire(import.meta.url)(path.join(R,'pixel-layers/core.js'));
const files=(function walk(d){return fs.readdirSync(path.join(R,d),{withFileTypes:true}).flatMap(e=>e.name==='.git'||e.name==='.venv'?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)])})('.');
const pages=files.filter(f=>f.endsWith('.html')&&!f.startsWith('site-build')&&!path.basename(f).startsWith('google')), page=read('tag-your-room.html'), tool=read('pixel-layers/tag-room.js'), data=JSON.parse(page.match(/id="tr-data">(.*?)<\/script>/)[1]);
const docs=f=>JSON.parse(read(f).match(/class="pl-doc">(.*?)<\/script>/)[1]), marked=pages.filter(f=>/^(looks|models)\//.test(f));

test('no model, recognition engine or model download anywhere in the site',()=>{
  for(const f of files) assert.doesNotMatch(f,/\.(onnx|onnx_data|wasm|safetensors|gguf|pt|bin|tflite)$|(^|\/)(ort|recognizer|models\/.*\.json.*onnx)\//i,f);
  for(const f of [...pages,...files.filter(f=>/\.(js|css)$/.test(f)&&!f.startsWith('site-build'))]) assert.doesNotMatch(read(f),/onnx|huggingface|florence-2|siglip|d-fine|segment anything/i,f);
});
test('every look and plan page has one valid tag document per picture, with exactly the markers on the page',()=>{
  assert.equal(marked.length,20); let n=0;
  for(const f of marked){const t=read(f), all=docs(f).flatMap(d=>{assert.deepEqual(validate(d),[],f); for(const l of d.layers){assert.equal(l.kind,'recorded',f); assert.deepEqual(l.source.models,[],f)} return d.layers.flatMap(l=>l.items)});
    const on=f.startsWith('looks/')?[...t.matchAll(/class="dot" data-number="(\d+)"[^>]*style="--x:([\d.]+)%;--y:([\d.]+)%"/g)]:[...t.matchAll(/class="hot" type="button" data-k="(\w+)" style="left:([\d.]+)%;top:([\d.]+)%"/g)];
    const key=(id,x,y)=>`${id} ${(+x).toFixed(4)} ${(+y).toFixed(4)}`; assert.deepEqual(all.map(i=>key(i.id,...i.attributes.at)).sort(),on.map(m=>key(m[1],m[2]/100,m[3]/100)).sort(),f); n+=on.length;
    const ids=new Set(docs(f).flatMap(d=>d.layers.map(l=>l.id))), buttons=[...t.match(/<div class="pl-bar">.*?<\/div>/s)[0].matchAll(/data-layer="(\w+)"/g)].map(m=>m[1]); assert.deepEqual(new Set(buttons),new Set(['all',...ids]),f);}
  assert.equal(n,177+67);
});
test('"Powered by Pixel Layers" shows only where its code loads, and links to the explanation',()=>{
  for(const f of pages){const t=read(f), says=t.includes('Powered by Pixel Layers'), runs=/src="[^"]*pixel-layers\/(groups|tag-room)\.js/.test(t); assert.equal(says,runs,f); if(says) assert.match(t,/href="(\.\.\/tag-your-room\.html)?#pixel-layers">Powered by Pixel Layers/,f);}
  assert.match(page,/id="pixel-layers"/); assert.match(page,/It does not recognize what is in a photo/);
});
test('only pages that use Pixel Layers load it, and the Tag your room script loads only on its page',()=>{for(const f of pages){const t=read(f); assert.equal(/pixel-layers\/groups\.js/.test(t),marked.includes(f),f); assert.equal(/pixel-layers\/(tag-room|core)\.js/.test(t),f==='tag-your-room.html',f);}});
test('a photo cannot leave the Tag your room page and nothing is stored',()=>{
  const csp=page.match(/Content-Security-Policy" content="([^"]+)"/)[1]; assert.match(csp,/default-src 'none'/); assert.match(csp,/form-action 'none'/); assert.match(csp,/connect-src 'self' https:\/\/adu-interiordesigns\.goatcounter\.com;/); assert.doesNotMatch(csp.split(';').find(d=>d.includes('script-src')),/unsafe|\*/);
  assert.ok(page.indexOf('Content-Security-Policy')<page.indexOf('<script'));
  assert.doesNotMatch(tool,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|geolocation|exif|innerHTML|insertAdjacentHTML/i);
  for(const [,e] of tool.matchAll(/track\(([^)]*)\)/g)) assert.match(e,/^"tagroom_(photo|sample|tag|save|print)"$|^n$/,e);
  const priv=read('privacy.html'); assert.match(priv,/id="tag-your-room"/); assert.match(priv,/it is not uploaded/); assert.match(priv,/We do not read the date, camera or location/);
});
test('Tag your room: Amazon links are tagged and sponsored, with the disclosure above the list',()=>{assert.equal(data.tag,'homedesign0bc-20'); assert.match(tool,/a\.rel = "sponsored noopener"/); const i=page.indexOf('As an Amazon Associate I earn from qualifying purchases.'); assert.ok(i>0&&i<page.indexOf('id="tr-list"')); assert.match(tool,/concept image, not a photo of a real home/);});
test('the piece list is complete and every quick pick exists',()=>{assert.ok(data.items.length>120); const keys=new Set(data.items.map(r=>r[0])), rooms=new Set(data.rooms.map(r=>r[0])); assert.equal(keys.size,data.items.length); for(const k of data.quick) assert.ok(keys.has(k),k);
  for(const [k,room,name,words,group,color] of data.items){assert.ok(rooms.has(room)&&name&&words&&!/[{}]/.test(words),k); assert.match(group,/^(furniture|lighting|textiles|decor|appliances)$/,k); assert.match(color,/^[yan]$/,k);}});
test('tag documents made in the browser are valid',()=>{assert.deepEqual(validate(PL.tagDocument({width:1600,height:900,plugin:'visitor',groups:[['furniture','Furniture',[[1,'cream sofa',49,69,{color:'cream'}]]],['decor','Decor',[]]]})),[]);});
test('color names: plain colors, a dim photo and a one-tint photo',()=>{
  const flat=(r,g,b,n=40)=>({width:n,height:n,data:Uint8ClampedArray.from({length:n*n*4},(_,i)=>[r,g,b,255][i%4])}), name=i=>PL.describeColor(i,[.25,.25,.5,.5])[0];
  for(const [rgb,want] of [[[250,250,250],'white'],[[20,20,22],'black'],[[128,128,128],'gray'],[[30,45,90],'navy'],[[60,110,70],'green'],[[190,40,40],'red'],[[235,222,195],'cream'],[[110,70,40],'brown']]) assert.equal(name(flat(...rgb)),want);
  assert.equal(PL.dimness(flat(250,250,250)),1); assert.ok(PL.dimness(flat(90,90,90))===2); assert.equal(name(PL.brighten(flat(170,160,140),2)),'cream'); assert.equal(PL.oneTone(flat(90,90,90)),true);
});
test('our scripts and styles carry a version made from the file itself',()=>{for(const f of pages) for(const [,u,v] of read(f).matchAll(/<(?:link rel="stylesheet" href|script (?:defer )?src)="((?!https?:|\/\/)[^"?]+\.(?:css|js))(?:\?v=(\w+))?"/g)){const p=u.startsWith('/adu-models/')?u.slice(12):path.join(path.dirname(f),u); assert.equal(v,createHash('sha256').update(fs.readFileSync(path.join(R,p))).digest('hex').slice(0,8),f+' '+u);}});
