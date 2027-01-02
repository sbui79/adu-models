(()=>{
 const {$,root,all,num,disclosure,shop}=DS,{tools}=DesignCore;
 const slugs=['rug','curtains','dining','sofa','gallery','lighting','bed','patio'];
 function draw(){
  const ix=Math.max(0,slugs.indexOf(location.hash.slice(1)));
  const [title,guide,fields,fn]=tools[ix];
  root.innerHTML=`<nav class="chips" aria-label="Choose a calculator">${tools.map(([n],i)=>`<a ${i===ix?'aria-current="true"':''} href="#${slugs[i]}">${n}</a>`).join('')}</nav>
  <div class="columns calc"><section><h2>${title}</h2><div class="fields">${fields.map(([l,n,min,max],j)=>num('v'+j,l,n,min,max)).join('')}</div>
  <p class="note">Use decimal feet for mixed measurements. For example, 10 ft 6 in is 10.5 ft.</p><button class="plain" id="reset">Use example dimensions</button></section>
  <section><div id="reading" aria-live="polite"></div><a class="under" href="../ideas/${guide}.html">Open the illustrated guide →</a></section></div>`;
  function update(){
   const inputs=all('#workspace input'),bad=inputs.find(e=>!e.validity.valid);
   if(bad){$('#reading').textContent=bad.parentNode.textContent+' requires a value from '+bad.min+' to '+bad.max+'.';return}
   const [result,text,query]=fn(...inputs.map(e=>e.valueAsNumber));
   $('#reading').innerHTML=`<div class="total"><div class="eyebrow">${title} estimate</div><h2>${result}</h2><p>${text}</p></div>${query?`<details><summary>Find a similar piece</summary>${disclosure}${shop(query)}</details>`:''}`;
  }
  $('#workspace .fields').oninput=update;$('#reset').onclick=draw;update();
 }
 draw();addEventListener('hashchange',draw);
})();
