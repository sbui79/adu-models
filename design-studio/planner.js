(()=>{
const {$,root,read,store,num,select,shop,say,download,disclosure}=DS;
const {clamp,dims,place,fits,clashes}=DesignCore;
const types={'Sofa':[80,35],'Coffee table':[42,22],'Chair':[30,32],'Media console':[54,16],'Bed':[60,80],'Nightstand':[18,16],'Dresser':[48,20],'Desk':[48,24],'Dining table':[54,34],'Side table':[18,18],'Rug':[96,120],'Door space':[32,32]};
const names=Object.keys(types),fresh=()=>({w:144,h:168,items:[{id:1,type:'Sofa',w:80,d:35,x:32,y:12},{id:2,type:'Coffee table',w:42,d:22,x:51,y:65},{id:3,type:'Chair',w:30,d:32,x:8,y:82},{id:4,type:'Media console',w:54,d:16,x:45,y:150}]});
let state=read('layout',fresh());
if(!state?.items?.every?.(o=>names.includes(o.type)&&fits(o,state.w,state.h)))state=fresh();
let selected=state.items[0]?.id,drag=null,undo=[],seq=Math.max(0,...state.items.map(o=>o.id));
const current=()=>state.items.find(o=>o.id===selected);
const snap=()=>JSON.stringify(state);
function record(prev){if(prev!==snap()){undo.push(prev);if(undo.length>40)undo.shift();store('layout',state)}}
function mutate(fn){const prev=snap();fn();record(prev);render()}
root.innerHTML=`<div class="layout"><div><div class="actionsRow"><b id="size"></b><div class="buttons"><button id="undo">Undo</button><button id="export">Download PNG</button></div></div>
<div class="sheet"><svg xmlns="http://www.w3.org/2000/svg" id="room" role="group" aria-label="Furniture plan. Select a piece and use the arrow keys to move it." tabindex="0"></svg></div>
<p id="fit" role="status"></p><p class="note">One square is 1 ft. Drag a piece or use arrow keys to move it 1 inch. Hold Shift for 1 ft. Reserve door space manually. Only rectangular footprints are checked.</p></div>
<aside><form id="roomForm"><h2>Room dimensions</h2><div class="fields">${num('width','Width (ft)',state.w/12,5,40)}${num('length','Length (ft)',state.h/12,5,40)}</div>
<button>Resize room</button></form>
<form id="addForm">${select('add','Furniture',names,2)}<button class="primary">+ Add piece</button></form><section id="edit"></section>
<div class="buttons"><button class="plain" id="clear">Clear room</button><button class="plain" id="sample">Load example</button></div><p class="note">The current layout saves in this browser.</p></aside></div>`;
const svg=$('#room');
function piece(o,over=false,active=false){
 const [w,h]=dims(o),rug=o.type==='Rug',door=o.type==='Door space',mid=w/2;
 const fill=over?'#f2c3ae':rug?'#e6d5bc':door?'#e9ebef':/table|Desk|console|Dresser/i.test(o.type)?'#cea17c':'#c7cdb6';
 const ink=over?'#a2321c':active?'#804027':'#625448';
 let inset='';
 if(o.type==='Bed')inset=`<rect x="2" y="2" width="${w-4}" height="${h*.21}" rx="2"/><path d="M0 ${h*.29}h${w}"/>`;
 if(o.type==='Sofa'||o.type==='Chair')inset=`<rect x="${w*.1}" y="${h*.18}" width="${w*.8}" height="${h*.78}" rx="2"/><path d="M${w*.1} ${h*.18}v${-h*.18}M${w*.9} ${h*.18}v${-h*.18}"/>`;
 const size=Math.min(h*.32,5.2,w*1.6/o.type.length);
 return `<g data-id="${o.id}" transform="translate(${o.x} ${o.y})" style="cursor:grab"><rect width="${w}" height="${h}" rx="${Math.min(2,h/6)}" fill="${fill}" stroke="${ink}" stroke-width="${active?1.3:.55}" ${rug||door?'stroke-dasharray="2 1"':''}/><g fill="none" stroke="${ink}" stroke-width=".35">${inset}</g>
 <text x="${mid}" y="${rug?size+2:h*.57}" text-anchor="middle" dominant-baseline="middle" font-size="${size}" font-family="Arial,sans-serif" fill="#29271e">${o.type}</text></g>`;
}
function paint(){
 const {w,h,items}=state,bad=clashes(items);
 svg.setAttribute('viewBox',`-1 -1 ${w+2} ${h+2}`);svg.style.aspectRatio=(w+2)+'/'+(h+2);
 svg.innerHTML=`<defs><pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fffcf6" stroke="#d7d0c4" stroke-width=".3"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#grid)" stroke="#37392f" stroke-width="1.5"/>`+
 [...items].sort((a,b)=>Number(b.type==='Rug')-Number(a.type==='Rug')).map(o=>piece(o,bad.includes(o.id),selected===o.id)).join('');
 $('#size').textContent=`${+(w/12).toFixed(2)} × ${+(h/12).toFixed(2)} ft · ${Math.round(w*h/144)} sq ft`;
 $('#fit').classList.toggle('issue',!!bad.length);
 $('#fit').textContent=bad.length?'Overlapping footprints in red. Move or resize the highlighted pieces.':items.length?'All footprints fit without overlap. Check walking space separately.':'Add a piece to start your layout.';
 $('#undo').disabled=!undo.length;
}
function edit(){
 const o=current(),out=$('#edit');
 if(!o){out.innerHTML='';return}
 const [w,d]=dims(o);
 out.innerHTML=`${select('chosen','Selected piece',state.items.map((i,j)=>(j+1)+'. '+i.type),state.items.indexOf(o))}
 <form id="pieceForm"><div class="fields">${num('pw','Width (in)',w,6,480,1)}${num('pd','Depth (in)',d,6,480,1)}</div><div class="buttons"><button>Apply size</button><button type="button" id="rotate">Rotate 90°</button><button type="button" class="plain" id="remove">Remove</button></div></form>
 ${o.type==='Door space'?'':`<details><summary>Find similar sizes</summary>${disclosure}${shop(o.w+' x '+o.d+' inch '+o.type)}</details>`}`;
 $('#chosen').onchange=e=>{selected=state.items[+e.target.value].id;paint();edit()};
 $('#pieceForm').onsubmit=e=>{
  e.preventDefault();
  const a=+$('#pw').value,b=+$('#pd').value;
  if(a>state.w||b>state.h)return say('This piece is larger than the room.');
  mutate(()=>{o.w=o.turn?b:a;o.d=o.turn?a:b;place(o,state.w,state.h,o.x,o.y)});
 };
 $('#rotate').onclick=()=>{
  if(!fits({...o,turn:!o.turn},state.w,state.h))return say('This piece cannot turn within these walls.');
  mutate(()=>{o.turn=!o.turn;place(o,state.w,state.h,o.x+(w-d)/2,o.y+(d-w)/2)});
 };
 $('#remove').onclick=()=>mutate(()=>{state.items=state.items.filter(a=>a.id!==o.id);selected=state.items.at(-1)?.id});
}
function render(){
 $('#width').value=+(state.w/12).toFixed(3);$('#length').value=+(state.h/12).toFixed(3);paint();edit();
}
$('#roomForm').onsubmit=e=>{
 e.preventDefault();
 const w=Math.round(+$('#width').value*12),h=Math.round(+$('#length').value*12);
 if(!state.items.every(o=>fits(o,w,h)))return say('One or more pieces are too large. Resize or remove them first.');
 mutate(()=>{state.w=w;state.h=h;state.items.forEach(o=>place(o,w,h,o.x,o.y))});
};
$('#addForm').onsubmit=e=>{
 e.preventDefault();
 const type=names[+$('#add').value],[w,d]=types[type],o={type,id:++seq,w,d,x:0,y:0};
 if(!fits(o,state.w,state.h))o.turn=true;
 if(!fits(o,state.w,state.h))return say('The standard size is too large for this room.');
 const [a,b]=dims(o);
 place(o,state.w,state.h,(state.w-a)/2,(state.h-b)/2);
 const free=()=>!clashes([...state.items,o]).includes(o.id);
 if(!free()){
  outer:for(let y=0;y<=state.h-b;y+=3)for(let x=0;x<=state.w-a;x+=3){o.x=x;o.y=y;if(free())break outer}
 }
 mutate(()=>{state.items.push(o);selected=o.id});
};
const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
svg.onpointerdown=e=>{
 const g=e.target.closest('[data-id]');if(!g||drag)return;
 e.preventDefault();selected=+g.dataset.id;const p=point(e),o=current();
 drag={pointer:e.pointerId,x:p.x-o.x,y:p.y-o.y,prev:snap()};
 svg.setPointerCapture(e.pointerId);svg.focus({preventScroll:true});paint();edit();
};
svg.onpointermove=e=>{if(drag?.pointer!==e.pointerId)return;const p=point(e);place(current(),state.w,state.h,p.x-drag.x,p.y-drag.y);paint()};
svg.onlostpointercapture=svg.onpointerup=svg.onpointercancel=e=>{if(drag?.pointer===e.pointerId){record(drag.prev);drag=null;paint()}};
svg.onkeydown=e=>{
 const move={ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0]}[e.key],o=current();
 if(!move||!o)return;
 e.preventDefault();const by=e.shiftKey?12:1;
 mutate(()=>place(o,state.w,state.h,o.x+move[0]*by,o.y+move[1]*by));
};
$('#clear').onclick=()=>mutate(()=>{state.items=[];selected=null});
$('#sample').onclick=()=>mutate(()=>{state=fresh();seq=Math.max(seq,4);selected=1});
$('#undo').onclick=()=>{if(undo.length){state=JSON.parse(undo.pop());selected=state.items[0]?.id;store('layout',state);render()}};
$('#export').onclick=()=>{
 const copy=svg.cloneNode(true),ratio=(state.w+2)/(state.h+2),w=Math.round(Math.min(1500,1700*ratio)),h=Math.round(w/ratio);
 copy.setAttribute('width',w);copy.setAttribute('height',h);
 const im=new Image(),c=document.createElement('canvas'),ctx=c.getContext('2d'),title=$('#size').textContent;
 c.width=Math.max(850,w+96);c.height=h+212;
 im.onload=()=>{ctx.fillStyle='#fbf9f5';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#363b2e';ctx.font='44px Georgia';ctx.fillText(title,48,68);ctx.drawImage(im,(c.width-w)/2,104,w,h);ctx.font='23px Arial';ctx.fillText('ADU & Interiors    /    1 ft grid    /    Concept layout',48,h+165);download(c,'room-layout')};
 im.onerror=()=>say('Image export failed. Try printing this layout.');
 im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
};
render();
})();
