(()=>{
const {$,all,root,store,photo,palette,shop,disclosure,read}=DS;
const {styles,styleResult}=DesignCore;
const questions=[
 ['Which room would you linger in?',['A sunlit hideaway','A breezy retreat','A colorful corner','A rustic gathering spot']],
 ['Which colors feel like home?',['Clay and olive','Sea glass and sand','Mustard and walnut','Sage and warm white']],
 ['What would you bring home first?',['A hand-thrown vase','Woven counter stools','A sculptural wood table','A rustic wood console']],
 ['Which bedroom feels most restful?',['Graphic and minimal','Light and airy','Rich wood and greenery','Soft, layered neutrals']]
];
const accents=[['../studio/golden-hour.webp',56,71],['../img/m6-living.jpg',66,65],['../img/m11-living.jpg',47,75],['../img/m4-living.jpg',87,70]];
let answers=[];
function render(){
 const step=answers.length;
 if(step===questions.length){result();return}
 const [title,labels]=questions[step];
 root.innerHTML=`<div class="progress"><span>Question ${step+1} of 4</span><i style="--done:${25*(step+1)}%"></i></div><h2 tabindex="-1">${title}</h2>
 <div class="options">${[0,1,2,3].map(k=>{
  const i=(step+k)%4,s=styles[i],[src,x,y]=accents[i];
  const media=step===1?palette(s.colors):step===2?`<div class="detail" style="background-image:url('${src}');background-position:${x}% ${y}%"></div>`:`<img alt="" src="${step===3?'../img/m'+s.bed+'-bedroom.jpg':i===0?photo(s.photo):'../img/m'+s.bed+'-living.jpg'}">`;
  return `<button data-choice="${i}">${media}<span>${labels[i]} <b>↗</b></span></button>`;
 }).join('')}</div>
 <div class="buttons"><button id="back" ${step?'':'hidden'}>← Previous question</button>${!step&&read('style',null)!==null?'<button id="last">View my last result</button>':''}</div>`;
 all('[data-choice]').forEach(b=>b.onclick=()=>{answers.push(+b.dataset.choice);render()});
 $('#back').onclick=()=>{answers.pop();render()};
 if($('#last'))$('#last').onclick=()=>result(DS.style());
 if(step)$('#workspace h2').focus();
}
function result(i=styleResult(answers)){
 const s=styles[i];store('style',i);
 root.innerHTML=`<div class="split"><div class="resultPhoto"><img src="${i===0?'../studio/golden-hour.webp':'../img/m'+s.bed+'-living.jpg'}" alt="${s.name} living room concept"></div>
 <section><div class="eyebrow">Your closest match</div><h2 class="big" tabindex="-1">${s.name}</h2><p>${s.tip}</p>${palette(s.colors)}
 <p>${s.material}</p><div class="buttons"><a class="primary" href="mood-board.html#style-${i}">Make my mood board →</a><a href="budget.html#style-${i}">Set my budget</a></div>
 <p class="note">Download your finished board as a portrait image for Pinterest.</p>
 <details><summary>See a matching room and accents</summary><a class="under" href="../models/${s.model}-sq-ft-adu.html#rooms">Tour this ADU</a>${disclosure}${shop(s.tone+' '+s.pick,'Explore '+s.pick)}</details>
 <button class="plain" id="restart">Retake quiz</button></section></div>`;
 $('#workspace h2').focus();
 $('#restart').onclick=()=>{answers=[];render()};
}
render()
})();
