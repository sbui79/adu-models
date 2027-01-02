(() => {
'use strict';
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const root = new URL('../',document.currentScript.src);
const local = path => new URL(path, root).href;
const node = (tag,text) => { const el=document.createElement(tag); if(text)el.textContent=text;return el };
const icon = name => '<svg class="ico" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const menu = $('#menu'), nav = $('#nav'), library = $('#library'), field = $('#library input'), results=$('#results'), status=$('#library-status');
// Let previously built pages offer the new studio until their next full rebuild.
if(!nav.querySelector('a[href$="design-studio/"]')){
  const studio=node('a','Design Studio');studio.href=local('design-studio/');
  nav.insertBefore(studio,nav.children[2]||null);
  const label=nav.querySelector('summary')?.firstChild;
  if(label?.nodeType===3)label.nodeValue='More tools ';
}
function closeMenu(){
  nav.classList.remove('show'); menu.setAttribute('aria-expanded',false); $('#nav details').open=false;
}
menu.onclick=()=>{menu.setAttribute('aria-expanded',nav.classList.toggle('show'))};
document.addEventListener('click',e=>{if(!e.target.closest('#menu,#nav')||e.target.closest('#nav a'))closeMenu()});
let notifyTimer;
function notify(text){
  clearTimeout(notifyTimer);
  const toast=$('#toast'); toast.textContent=text; toast.hidden=false;
  notifyTimer=setTimeout(()=>toast.hidden=true,1800);
}
const copy=$('.copy-link');
if(copy)copy.onclick=async()=>{
  const href=$('link[rel=canonical]').href;
  try{await navigator.clipboard.writeText(href);notify('Room link copied')}catch{prompt('Copy this room link',href)}
};
// Only design paths are stored. Resolve them against the current catalog.
const key='adu.saved.v1';
let saved=new Set(),catalog,showSaved=false;
function readSaved(){
  try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
}
function update(){
  all('[data-save]').forEach(b=>{
    const on=saved.has(b.dataset.save);
    b.setAttribute('aria-pressed',on);
    b.setAttribute('aria-label',on?'Remove saved design':'Save design');
  });
  const badge=$('#saved b'); badge.textContent=saved.size; badge.hidden=!saved.size;
}
readSaved();update();
addEventListener('pageshow',()=>{readSaved();update()});
addEventListener('storage',()=>{readSaved();update();if(library.open)render()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-save]');if(!b)return;
  const url=b.dataset.save,remove=saved.has(url);
  if(remove)saved.delete(url);else saved.add(url);
  try{localStorage.setItem(key,JSON.stringify([...saved]));if(!library.open)notify(remove?'Removed from saved':'Design saved')}catch{notify('Saved only until you leave this page')}
  update();if(showSaved&&library.open)render();
});
function render(){
  if(!catalog)return;
  const terms=field.value.toLowerCase().trim().split(/\s+/);
  const rows=catalog.filter(([name,url,img,kind,words])=>showSaved?saved.has(url):terms.every(t=>(name+' '+kind+' '+words).toLowerCase().includes(t)));
  results.replaceChildren();
  status.textContent=showSaved?(rows.length?'Saved in this browser':'Tap a heart on a room or ADU to save it here.'):(rows.length?rows.length+(rows.length===1?' result':' results'):'Try another room, piece or plan size.');
  for(const [name,url,img,kind] of rows){
    const row=node('article'),a=node('a'),label=node('span',name.split(' · ')[0]);a.href=local(url);
    if(img){const image=node('img');image.loading='lazy';image.src=local(img);image.alt='';a.append(image)}
    label.append(node('small',kind));a.append(label);row.append(a);
    if(img&&/^(looks|models)\//.test(url)){
      const b=node('button');b.className='save';b.innerHTML=icon('heart');b.dataset.save=url;row.append(b)
    }
    results.append(row);
  }
  update();
}
async function panel(mode){
  closeMenu();hide();showSaved=mode;field.value='';field.hidden=mode;results.replaceChildren();
  $('#panel-title').textContent=mode?'Saved designs':'Search designs';
  status.textContent='Loading designs…';library.showModal();if(!mode)field.focus();
  try{catalog ||= await (await fetch(local('studio/catalog.json'),{cache:'no-cache'})).json();render()}
  catch{status.textContent='Could not load designs. Close and try again.'}
}
$('#saved').onclick=()=>panel(true);$('#search').onclick=()=>panel(false);field.oninput=render;
library.onclick=e=>{if(e.target===library||e.target.closest('.close,a'))library.close()};
if(location.hash==='#saved')panel(true);
all('#browse .filters button').forEach(b=>b.onclick=()=>{
  all('#browse .filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  all('[data-area]').forEach(tile=>tile.hidden=b.dataset.size!=='all'&&tile.dataset.area!==b.dataset.size)
});
// Homes or floor plans: the same 12 cards, so the size filters keep working. In plan view a card opens the home's floor plan.
// index.html#floor-plans opens the page on the plans.
const grid=$('#browse .plans'),views=all('#browse .view button');
function view(plans){
  grid.classList.toggle('show-plans',plans);
  views.forEach(b=>b.setAttribute('aria-pressed',(b.dataset.view==='plans')===plans));
  grid.querySelectorAll('.tile>a').forEach(a=>{a.hash=plans?'plan':''});
}
if(grid&&views.length){
  views.forEach(b=>b.onclick=()=>view(b.dataset.view==='plans'));
  const open=()=>{if(location.hash==='#floor-plans'){view(true);$('#browse').scrollIntoView()}};
  addEventListener('hashchange',open);open();
}
// Hotspots follow the source pixels through the responsive cover crop.
const slides=all('.slide');
let current=0;
function position(){
  if(!slides.length)return;
  const slide=slides[current],img=slide.querySelector('img');
  const w=img.clientWidth,h=img.clientHeight;
  if(!img.naturalWidth||!w)return;
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  const offset=innerWidth<=720?.70:.65;
  const bound=$('.copy').getBoundingClientRect().right-img.getBoundingClientRect().left;
  slide.querySelectorAll('.dot').forEach(b=>{
    const x=parseFloat(b.style.getPropertyValue('--x'))*iw/100-(iw-w)*offset;
    const y=parseFloat(b.style.getPropertyValue('--y'))*ih/100-(ih-h)/2;
    b.style.left=x+'px';b.style.top=y+'px';
    b.hidden=x<22||x>w-22||y<22||y>h-64||(innerWidth>720&&x<Math.min(bound+12,w*.48));
  });
}
function change(step){
  hide();current=(current+step+slides.length)%slides.length;
  slides.forEach((s,i)=>s.hidden=i!==current);
  const d=slides[current].dataset;
  $('#caption').textContent=d.title;$('#caption').href=$('#shopRoom').href=d.href;
  $('#count').firstChild.nodeValue='0'+(current+1)+' ';
  $('#count').style.setProperty('--progress',((current+1)/slides.length*100)+'%');
  position();
}
if(slides.length){
  $('#next').onclick=()=>change(1);$('#prev').onclick=()=>change(-1);
  slides.forEach(s=>s.querySelector('img').addEventListener('load',position));position();
}
const tip=$('#tooltip')||node('div');
let active=null,locked=false,timer;
function hide(){
  clearTimeout(timer);
  if(active)active.setAttribute('aria-expanded',false);
  active=null;locked=false;tip.hidden=true;all('.item.active').forEach(a=>a.classList.remove('active'));
}
function later(){clearTimeout(timer);if(!locked)timer=setTimeout(hide,270)}
function show(b,lock=false){
  clearTimeout(timer);if(active===b){locked ||= lock;return}
  hide();active=b;locked=lock;tip.hidden=false;b.setAttribute('aria-expanded',true);
  const d=b.dataset,close=node('button'),a=node('a','Find similar on Amazon ');
  close.className='close';close.innerHTML=icon('close');close.setAttribute('aria-label','Close');
  close.onclick=()=>{b.focus({preventScroll:true});hide()};
  a.insertAdjacentHTML('beforeend',icon('out'));a.href=d.url;a.target='_blank';a.rel='sponsored noopener';
  tip.replaceChildren(close,node('b',d.item),node('small',d.size),node('p','As an Amazon Associate I earn from qualifying purchases.'),a);
  const item=$('.item[data-number="'+d.number+'"]');if(item)item.classList.add('active');
  tip.style.cssText='';
  if(innerWidth>720){
    const r=b.getBoundingClientRect(),top=r.bottom+12+tip.offsetHeight>innerHeight?r.top-tip.offsetHeight-12:r.bottom+12;
    tip.style.left=Math.min(innerWidth-tip.offsetWidth-10,Math.max(10,r.left+r.width/2-tip.offsetWidth/2))+'px';
    tip.style.top=Math.max(8,top)+'px'
  }
}
// Prioritize the main pieces on small images. Opening a category isolates its markers.
function roomMarkers(){
  const scene=$('.feature .scene');if(!scene)return;
  const img=scene.querySelector('img'),w=img.clientWidth,h=img.clientHeight;
  if(!w||!img.naturalWidth)return;
  const extra=Math.max(0,h*img.naturalWidth/img.naturalHeight-w);
  const group=(scene.dataset.show||'').split(',').filter(Boolean); // a button above the picture (pixel-layers/groups.js)
  const selected=group.length?group:all('.collection[open] details[open] .item').map(a=>a.dataset.number);
  const visible=[];
  scene.querySelectorAll('.dot').forEach(b=>{
    const x=parseFloat(b.style.getPropertyValue('--x'))*(w+extra)/100-extra*.83;
    const y=parseFloat(b.style.getPropertyValue('--y'))*h/100;
    b.style.left=x+'px';
    b.hidden=selected.length ? !selected.includes(b.dataset.number) :
      visible.some(pt=>Math.hypot(pt.x-x,pt.y-y)<42)||visible.length>=(w<500?5:8);
    if(!b.hidden)visible.push({x,y});
  });
}
if($('.feature')){
  $('.feature img').addEventListener('load',roomMarkers);
  addEventListener('resize',roomMarkers);
  all('.collection, .collection details').forEach(el=>el.addEventListener('toggle',roomMarkers));
  document.addEventListener('pl:show',()=>{hide();$('.feature').classList.remove('clear');$('#markers').textContent='Hide markers';roomMarkers()});
  roomMarkers();
}
const hover=matchMedia('(hover:hover) and (pointer:fine)');
all('.dot').forEach(b=>{
  b.onmouseenter=()=>{if(hover.matches&&!locked)show(b)};
  b.onmouseleave=later;
  b.onfocus=()=>{if(b.matches(':focus-visible'))show(b)};
  b.onblur=later;
  b.onclick=()=>{if(active===b&&locked)hide();else show(b,true)};
  b.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey&&active===b){e.preventDefault();locked=true;tip.querySelector('a').focus()}};
});
tip.onmouseenter=()=>clearTimeout(timer);tip.onmouseleave=later;
tip.onfocusout=e=>{if(!tip.contains(e.relatedTarget))hide()};
document.addEventListener('click',e=>{if(!e.target.closest('.dot,#tooltip'))hide()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(nav.contains(document.activeElement))(menu.offsetWidth?menu:$('#nav summary')).focus();closeMenu();if(active&&tip.contains(document.activeElement))active.focus({preventScroll:true});hide()}});
addEventListener('scroll',()=>{if(innerWidth>720)hide()},{passive:true});
addEventListener('resize',()=>{hide();position()});
if($('#markers'))$('#markers').onclick=e=>{
  const off=$('.feature').classList.toggle('clear');e.target.textContent=off?'Show markers':'Hide markers';hide()
};
all('.item').forEach(a=>{
  const b=$('.dot[data-number="'+a.dataset.number+'"]');
  a.onmouseenter=a.onfocus=()=>b.classList.add('active');
  a.onmouseleave=a.onblur=()=>b.classList.remove('active');
});
})();
