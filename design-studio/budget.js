(()=>{
const {$,root,esc,money,read,store,styleField,select,num,disclosure,shop,say}=DS;
const {styles,rooms,allocate}=DesignCore,names=Object.keys(rooms);
let state=read('budget',null);
if(!state||!names[state.room]||!Array.isArray(state.rows)||!styles[state.style])state={room:0,style:DS.style(),limit:1500,rows:allocate(1500,names[0])};
if(/^#style-[0-3]$/.test(location.hash)){state.style=+location.hash.at(-1);history.replaceState(null,'',location.pathname)}
const options=row=>rooms[names[state.room]][row.i];
function save(){store('budget',state)}
function totals(){
 const sum=state.rows.reduce((n,r)=>n+(r.on?r.amount:0),0),balance=state.limit-sum;
 $('#sum').textContent=money(sum);
 $('#balance').textContent=money(Math.abs(balance))+(balance<0?' over budget':' remaining');
 $('#total').classList.toggle('warn',balance<0);
 $('#bar').style.width=Math.min(100,100*sum/state.limit)+'%';
}
function draw(){
 root.innerHTML=`<div class="columns"><section><div id="total" class="total"><div class="eyebrow">${names[state.room]} · ${styles[state.style].name}</div><h2 id="sum"></h2><p>of ${money(state.limit)} planned</p><div class="bar"><i id="bar"></i></div><b id="balance"></b></div>
 <form id="settings" class="fields">${select('space','Room',names,state.room)}${styleField(state.style)}${num('limit','Budget (USD)',state.limit,100,100000,1)}
 <button class="primary">Update plan</button></form><p class="note">Changing the room or limit creates a fresh allocation. A style change keeps your amounts. Your plan saves on this device.</p></section>
 <section><h2>${state.limit<500?'Finishing touches':state.limit<1000?'Room refresh':'Furnishing plan'}</h2>
 <p>These are spending targets you can edit. We leave about 10% for extras. Check current prices, tax and delivery before ordering.</p>
 ${disclosure}<div id="lines">${state.rows.map((row,j)=>`<div class="budgetRow" data-j="${j}">
 <input type="checkbox" aria-label="Include ${options(row)[row.choice]}" ${row.on?'checked':''}>
 ${select('pick'+j,'Piece '+(j+1),options(row),row.choice)}
 ${num('cost'+j,'Target ($)',row.amount,0,100000,1)}
 <span class="buy"></span></div>`).join('')}</div>
 <div class="buttons"><button id="print">Print or save PDF</button><button id="reset" class="plain">Reset amounts</button></div>
 <a class="under" href="planner.html">Check the layout →</a></section></div>`;
 function sync(el){
  const row=state.rows[+el.dataset.j],item=options(row)[row.choice];
  el.classList.toggle('off',!row.on);
  el.querySelector('input[type=checkbox]').setAttribute('aria-label','Include '+item);
  el.querySelector('.buy').innerHTML=row.on?shop(styles[state.style].tone+' '+item,'Amazon'):'';
  el.querySelector('input[type=number]').disabled=!row.on;
 }
 DS.all('.budgetRow').forEach(sync);
 $('#lines').oninput=e=>{
  const el=e.target.closest('.budgetRow'),r=state.rows[+el.dataset.j],input=e.target;
  if(input.type==='checkbox')r.on=input.checked;
  else if(input.type==='number'){if(!input.validity.valid){$('#balance').textContent='Enter whole dollar amounts from 0 to 100,000.';return}r.amount=input.valueAsNumber}
  else r.choice=+input.value;
  sync(el);totals();save();
 };
 $('#lines').addEventListener('focusout',e=>{
  if(e.target.type==='number'&&!e.target.validity.valid){e.target.value=state.rows[+e.target.closest('.budgetRow').dataset.j].amount;totals()}
 });
 $('#settings').onsubmit=e=>{
  e.preventDefault();
  const room=+$('#space').value,limit=+$('#limit').value;
  if(state.room!==room||state.limit!==limit)state.rows=allocate(limit,names[room]);
  Object.assign(state,{room,limit,style:+$('#style').value});save();draw();say('Budget updated');
 };
 $('#print').onclick=()=>window.print();
 $('#reset').onclick=()=>{state.rows=allocate(state.limit,names[state.room]);save();draw()};
 totals();save();
}
draw();
})();
