(()=>{
const {$,all,root,esc,read,store,style,styleField,select,shop,disclosure,download,link,say}=DS;
const {styles}=DesignCore;
// Each image is local so the same pixels can be used for the live board and the PNG.
const photos=[
 ['Golden hour','studio/golden-hour.webp',.68,.50,1,'looks/golden-hour.html'],
 ['Fireside','studio/fireside-sm.webp',.5,.5,1,'looks/fireside.html'],
 ['Walnut studio','img/m11-living.jpg',.5,.5,1,'models/mid-century-modern-540-sq-ft-adu.html'],
 ['Farmhouse','img/m4-living.jpg',.5,.5,1,'models/farmhouse-650-sq-ft-adu.html'],
 ['Linen bedroom','studio/linen-bedroom-sm.webp',.5,.5,1,'looks/linen-bedroom.html'],
 ['Coastal bedroom','img/m6-bedroom.jpg',.5,.5,1,'models/coastal-540-sq-ft-adu.html'],
 ['Library','studio/library-office-sm.webp',.5,.5,1,'looks/library-office.html'],
 ['Courtyard','studio/patio-sm.webp',.5,.5,1,'looks/patio.html'],
 ['Kitchen','studio/green-kitchen-sm.webp',.5,.5,1,'looks/green-kitchen.html'],
 ['Oak bathroom','studio/oak-bathroom-sm.webp',.5,.5,1,'looks/oak-bathroom.html'],
 ['Alpine retreat','img/m8-living.jpg',.5,.5,1,'models/a-frame-480-sq-ft-adu.html'],
 ['Wood and cane','studio/small-space-sm.webp',.5,.5,1,'looks/small-space.html'],
 ['Lounge chair','studio/golden-hour.webp',.87,.74,2.1],
 ['Paper pendant','studio/golden-hour.webp',.63,.17,3],
 ['Ceramic vase','studio/golden-hour.webp',.56,.68,3.5],
 ['Walnut table','img/m11-living.jpg',.48,.76,2.6],
 ['Woven stools','img/m6-living.jpg',.68,.65,2.2],
 ['Linen sofa','img/m4-living.jpg',.18,.65,2.2],
 ['Velvet pillows','studio/golden-hour.webp',.68,.61,3.2],
 ['Potted tree','img/m11-bedroom.jpg',.19,.5,2.8],
 ['Linen bedding','img/m2-bedroom.jpg',.61,.7,1.4],
 ['Wood coffee table','studio/golden-hour.webp',.61,.84,2.4]
];
const templates=[[0,6,13,14,12],[1,5,16,17,9],[2,8,15,19,18],[3,4,17,21,7]];
const newBoard=i=>({style:i,slots:templates[i].slice(),colors:styles[i].colors.slice(),name:''});
const valid=b=>b&&Number.isInteger(b.style)&&styles[b.style]&&Array.isArray(b.slots)&&b.slots.length===5&&b.slots.every(i=>Number.isInteger(i)&&photos[i])&&Array.isArray(b.colors)&&b.colors.length===5&&b.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c))&&typeof b.name==='string';
let saved=read('boards',[]);if(!Array.isArray(saved))saved=[];saved=saved.filter(valid);
let board=read('boardDraft',null),active=0,tab=0,drag=null;
if(!valid(board))board=newBoard(style());
function loadLink(){
 const h=location.hash.slice(1);
 if(/^style-[0-3]$/.test(h))board=newBoard(+h.at(-1));
 else if(/^v1-/.test(h)){
  const [,s,p,c]=h.split('-'),data={style:+s,slots:p?.split('.').map(Number),colors:c?.split('.').map(t=>'#'+t),name:''};
  if(valid(data))board=data;
 }
}
loadLink();
function boardLink(){
 return location.origin+location.pathname+'#v1-'+board.style+'-'+board.slots.join('.')+'-'+board.colors.map(c=>c.slice(1)).join('.');
}
root.innerHTML=`<div class="layout boardLayout"><section>
 <div class="board" id="board"><canvas id="art" width="1000" height="1500" aria-label="Mood board preview"></canvas></div>
 <p class="note">Select a tile, then choose a new image. Drag between tiles to swap their positions.</p>
 <div class="buttons"><button id="png" class="primary">Download PNG</button><button id="copyBoard">Copy board link</button></div>
 <p class="note">For Pinterest, upload the 2:3 PNG and use the copied link as the destination. Shared links include the style, images and colors. Your board name appears on the PNG only.</p></section>
 <aside id="controls"></aside></div>`;
const canvas=$('#art'),ctx=canvas.getContext('2d'),cache=new Map();
const rects=[[50,170,560,690],[628,170,322,336],[628,524,322,336],[50,878,390,358],[458,878,492,358]];
function load(id){
 const img=cache.get(id);if(img)return img;
 const im=new Image();cache.set(id,im);im.onload=paint;im.onerror=()=>say('A picture did not load. Try a different tile.');im.src='../'+photos[id][1];return im;
}
function paint(){
 ctx.fillStyle='#f9f5ed';ctx.fillRect(0,0,1000,1500);
 ctx.fillStyle='#85523e';ctx.font='22px Arial';ctx.fillText('A D U   &   I N T E R I O R S',50,60);
 ctx.fillStyle='#27291e';ctx.font='62px Georgia';ctx.fillText(board.name.trim()||styles[board.style].name,48,135,900);
 rects.forEach(([x,y,w,h],i)=>{
  const id=board.slots[i],img=load(id),[,,cx,cy,zoom]=photos[id];
  ctx.fillStyle='#e6dfd1';ctx.fillRect(x,y,w,h);
  if(!img.naturalWidth)return;
  const k=Math.max(w/img.naturalWidth,h/img.naturalHeight)*zoom,sw=w/k,sh=h/k;
  const sx=Math.max(0,Math.min(img.naturalWidth-sw,cx*img.naturalWidth-sw/2)),sy=Math.max(0,Math.min(img.naturalHeight-sh,cy*img.naturalHeight-sh/2));
  ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
 });
 board.colors.forEach((c,i)=>{
  ctx.fillStyle=c;ctx.fillRect(50+i*183,1260,168,115);ctx.fillStyle='#43382f';ctx.font='22px Arial';ctx.fillText(c.toUpperCase(),51+i*183,1410);
 });
 ctx.font='italic 26px Georgia';ctx.fillText(styles[board.style].material,50,1463);
}
function choose(i){
 active=i;all('.slot').forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);b.setAttribute('aria-label','Tile '+(j+1)+', '+photos[board.slots[j]][0])});
 $('#choice').textContent='Tile '+(i+1)+' · '+photos[board.slots[i]][0];
 library();sources();
}
function saveDraft(){
 if(store('boardDraft',board)&&/^#(style-|v1-)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
}
function change(){saveDraft();paint();choose(active)}
function swap(a,b){[board.slots[a],board.slots[b]]=[board.slots[b],board.slots[a]];active=b;change()}
rects.forEach(([x,y,w,h],i)=>{
 const b=document.createElement('button');b.className='slot';b.dataset.tile=i;
 b.style.cssText=`left:${x/10}%;top:${y/15}%;width:${w/10}%;height:${h/15}%`;$('#board').append(b);
 b.onpointerdown=e=>{drag=i;b.setPointerCapture(e.pointerId)};
 b.onpointerup=e=>{
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
  if(hit&&drag!==null&&+hit.dataset.tile!==drag)swap(drag,+hit.dataset.tile);
  else choose(i);drag=null;
 };
 b.onpointercancel=()=>drag=null;
 b.onclick=e=>{if(e.detail===0)choose(i)};
});
function library(){
 const area=$('#images');area.innerHTML='';
 photos.forEach(([name,src,x,y,zoom],i)=>{
  if(Number(i>=12)!==tab)return;
  const b=document.createElement('button');b.title=name;b.setAttribute('aria-label','Use '+name);
  b.setAttribute('aria-pressed',board.slots[active]===i);
  b.style.backgroundImage='url(../'+src+')';b.style.backgroundPosition=x*100+'% '+y*100+'%';b.style.backgroundSize=zoom>1?'auto '+zoom*100+'%':'cover';
  b.onclick=()=>{board.slots[active]=i;change()};area.append(b);
 });
}
function sources(){
 $('#sources').innerHTML=disclosure+[...new Set(board.slots)].map(i=>{
  const [n,,,,,url]=photos[i];return url?`<a class="under" href="../${url}">${n} →</a>`:shop(n,n);
 }).join('');
}
function controls(){
 $('#controls').innerHTML=`<div class="row">${styleField(board.style)}<button id="theme">Use template</button></div>
 <p class="note">A template replaces the current draft. Save anything you want to keep first.</p>
 <h2 id="choice"></h2><div class="chips"><button id="photos" aria-pressed="${!tab}">Rooms</button><button id="objects" aria-pressed="${!!tab}">Pieces</button></div>
 <div id="images"></div><div class="row"><b>Palette</b><button class="plain" id="revert">Restore colors</button></div>
 <div class="colors">${board.colors.map((c,i)=>`<input type="color" aria-label="Swatch ${i+1}" value="${c}">`).join('')}</div>
 <div class="row"><label>Board name<input id="title" maxlength="36" placeholder="My living room" value="${esc(board.name)}"></label><button id="saveBoard">Save board</button></div>
 <details id="savedBoards"><summary>Saved on this device (${saved.length})</summary>${saved.map((s,i)=>`<div class="row"><button class="savedBoard" data-board="${i}">${esc(s.name)} ↗</button><button class="plain" data-delete="${i}" aria-label="Delete ${esc(s.name)}">Delete</button></div>`).join('')||'Name and save a board to return to it later.'}</details>
 <details><summary>Explore the pieces</summary><div id="sources"></div></details>`;
 $('#theme').onclick=()=>{board=newBoard(+$('#style').value);active=0;controls();change()};
 $('#style').onchange=e=>{board.style=+e.target.value;saveDraft();paint()};
 $('#revert').onclick=()=>{board.colors=styles[board.style].colors.slice();controls();change()};
 $('#photos').onclick=()=>{tab=0;controls()};$('#objects').onclick=()=>{tab=1;controls()};
 all('.colors input').forEach((b,i)=>b.oninput=()=>{board.colors[i]=b.value;saveDraft();paint()});
 $('#title').oninput=e=>{board.name=e.target.value;saveDraft();paint()};
 $('#saveBoard').onclick=()=>{
  if(!board.name.trim())board.name='Board '+(saved.length+1);
  const next=[structuredClone(board),...saved];
  if(store('boards',next)){saved=next;controls();change();say('Board saved on this device')}
 };
 all('[data-delete]').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.delete;
  if(!confirm('Delete “'+saved[n].name+'” from this browser?'))return;
  const next=saved.filter((_,i)=>i!==n);
  if(store('boards',next)){saved=next;controls();$('#savedBoards').open=true}
 });
 all('[data-board]').forEach(b=>b.onclick=()=>{board=structuredClone(saved[+b.dataset.board]);controls();change()});
 choose(active);paint()
}
$('#copyBoard').onclick=()=>link(boardLink());
$('#png').onclick=()=>{if(board.slots.every(id=>load(id).naturalWidth)){paint();download(canvas,'my-mood-board')}else say('Wait for the pictures to load before downloading.')};
addEventListener('hashchange',()=>{loadLink();controls()});controls();
})();
