const DS=(()=>{
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],root=$('#workspace');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('adu.studio.'+k))??d}catch{return d}};
 let timer;
 function say(text){const n=$('#message');n.hidden=false;n.textContent=text;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3600)}
 function store(k,v){try{localStorage.setItem('adu.studio.'+k,JSON.stringify(v));return true}catch{say('Browser storage is unavailable. Download a copy before leaving.');return false}}
 const style=()=>{const i=read('style',0);return Number.isInteger(i)&&DesignCore.styles[i]?i:0};
 const photo=id=>'../studio/'+id+'-sm.webp';
 const disclosure='<p class="note">As an Amazon Associate I earn from qualifying purchases. Links show similar items.</p>';
 const shop=(q,label='Find on Amazon')=>`<a class="shop" href="https://www.amazon.com/s?k=${encodeURIComponent(q)}&amp;tag=interior-designs-20" target="_blank" rel="sponsored noopener">${esc(label)} ↗</a>`;
 const palette=colors=>'<div class="palette">'+colors.map(c=>`<span title="${c}" style="background:${c}"></span>`).join('')+'</div>';
 const select=(id,label,items,index)=>`<label>${label}<select id="${id}">${items.map((n,i)=>`<option value="${i}" ${i===index?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
 const styleField=i=>select('style','Design style',DesignCore.styles.map(s=>s.name),i);
 const num=(id,label,n,min=1,max=500,step='any')=>`<label>${label}<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${n}" required></label>`;
 function download(c,name){
  c.toBlob(blob=>{if(!blob){say('Could not export this image.');return}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.png';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  },'image/png');
 }
 function link(text){navigator.clipboard?.writeText(text).then(()=>say('Link copied'),()=>prompt('Copy this link',text))??prompt('Copy this link',text)}
 return {$,all,root,esc,money,read,store,style,photo,shop,palette,select,num,styleField,disclosure,download,link,say};
})();
