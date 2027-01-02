/* Pure planning logic. Dimensions are inches internally, allocations are dollars. */
const DesignCore=(()=>{
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const styles=[
 {name:'Organic modern',tone:'oak and ivory',colors:['#ede4d5','#ccb695','#949978','#9b5032','#423b30'],material:'Oak, woven linen and clay',photo:'golden-hour',model:'modern-studio-480',bed:1,tip:'Choose a simple linen sofa, then bring in an uneven ceramic glaze and a round wood table. Repeat one warm color in two small accents.',pick:'textured ceramic vase'},
 {name:'Coastal',tone:'pale oak and soft blue',colors:['#faf6ed','#e4d7bb','#aec8ce','#708c9d','#344c5b'],material:'White oak, cotton and seagrass',photo:'fireside',model:'coastal-540',bed:6,tip:'Keep the largest upholstery pale and let blue appear in a striped pillow or throw. A woven rug adds texture without making the room feel busy.',pick:'blue stripe pillow covers'},
 {name:'Mid-century modern',tone:'walnut and olive',colors:['#efe6cc','#c1983c','#72806a','#89472b','#37302b'],material:'Walnut, velvet and brass',photo:'green-kitchen',model:'mid-century-modern-540',bed:11,tip:'Give a low walnut cabinet room to stand on its own. Add one sculptural lamp, then echo the wood in a slim chair frame.',pick:'brass globe table lamp'},
 {name:'Modern farmhouse',tone:'natural wood and warm white',colors:['#f6f2e9','#d4cbbb','#ad8a65','#6c755b','#34352d'],material:'Pine, flax and black iron',photo:'linen-bedroom',model:'farmhouse-650',bed:4,tip:'Pair an oak bench with relaxed linen and a dark metal fixture. Leave a few surfaces clear so the wood grain stands out.',pick:'woven storage baskets'}
];
const styleResult=answers=>{
 // The room choice breaks ties first, then the earliest matching answer.
 const scores=styles.map((_,i)=>answers.filter(a=>a===i).length);
 return answers.find(i=>scores[i]===Math.max(...scores))??0;
};
const rooms={
 'Living room':[['Sofa','Loveseat','Pair of accent chairs'],['Coffee table','Storage ottoman','Nesting tables'],['Area rug','Flatweave rug','Washable rug'],['Table lamp','Floor lamp','Reading lamp'],['Pillow covers','Knit throw','Curtains'],['Ceramic vase','Wall print','Basket']],
 Bedroom:[['Bed frame','Platform bed','Upholstered bed'],['Nightstands','Bedside tables','Bedside shelves'],['Duvet cover set','Quilt','Cotton sheets'],['Bedside lamp','Plug-in sconce','Reading light'],['Throw blanket','Pillow shams','Curtains'],['Jewelry tray','Small mirror','Wall print']],
 Kitchen:[['Kitchen island cart','Pantry cabinet','Baker’s rack'],['Counter stools','Dining chairs','Kitchen bench'],['Pendant light','Under cabinet lights','Table lamp'],['Kitchen runner','Kitchen mat','Café curtains'],['Canister set','Cutting board','Fruit bowl'],['Tea towels','Utensil holder','Mug rack']],
 Bathroom:[['Vanity','Storage cabinet','Linen tower'],['Wall mirror','Medicine cabinet','Vanity mirror'],['Bathroom shelves','Towel ladder','Shower caddy'],['Towel set','Bath sheet','Hand towels'],['Bath mat','Shower curtain','Bath runner'],['Soap dispenser','Soap dish','Cotton jar']],
 'Home office':[['Desk','Writing desk','Standing desk'],['Desk chair','Task chair','Swivel chair'],['Bookshelf','File cabinet','Storage cart'],['Desk lamp','Clamp lamp','Reading lamp'],['Desk mat','Laptop stand','Monitor shelf'],['Pen tray','Pencil cup','Cable box']],
 Patio:[['Patio loveseat','Outdoor armchairs','Bistro set'],['Outdoor coffee table','Outdoor side table','Garden stool'],['Outdoor rug','Patio umbrella','Outdoor pillows'],['Outdoor lanterns','Outdoor string lights','Solar lights'],['Outdoor throw','Outdoor cushions','Planters'],['Plant pot','Outdoor tray','Watering can']]
};
function allocate(limit,room){
 const weights=limit<500?[0,0,35,25,18,12]:limit<1000?[0,32,23,16,12,7]:[40,16,13,9,7,5];
 return rooms[room].map((_,i)=>({i,choice:0,amount:Math.floor(limit*weights[i]/100),on:true})).filter(row=>row.amount);
}
const dims=o=>o.turn?[o.d,o.w]:[o.w,o.d];
function fits(o,w,h){const [x,y]=dims(o);return x<=w&&y<=h}
function place(o,w,h,x,y){
 if(!fits(o,w,h))return false;
 const [a,b]=dims(o);o.x=clamp(Math.round(x),0,w-a);o.y=clamp(Math.round(y),0,h-b);return true;
}
function clashes(items){
 const ids=new Set();
 items.forEach((a,i)=>items.slice(i+1).forEach(b=>{
   if(a.type==='Rug'||b.type==='Rug')return;
   const [aw,ah]=dims(a),[bw,bh]=dims(b);
   if(a.x<b.x+bw&&b.x<a.x+aw&&a.y<b.y+bh&&b.y<a.y+ah){ids.add(a.id);ids.add(b.id)}
 }));
 return [...ids];
}
const round=x=>Math.round(x*10)/10;
const tools=[
 ['Rug','rug-size-for-a-12x14-living-room',[['Room width (ft)',12,3,60],['Room length (ft)',14,3,60],['Border on each side (in)',24,0,60]],(w,l,g)=>{
  const a=Math.min(w,l),b=Math.max(w,l);
  const best=[[3,5],[4,6],[5,7],[5,8],[6,9],[8,10],[9,12],[10,14],[12,15]].filter(([x,y])=>x+g/6<=a&&y+g/6<=b).pop();
  if(!best)return ['Try a smaller border','None of the listed rug sizes fit.'];
  const [x,y]=best;
  return [x+' × '+y+' ft',`The largest common size in our list that fits. Centered, it leaves ${round((a-x)*6)} in on each side and ${round((b-y)*6)} in at each end. Check the front legs of your seating land on the rug.`,x+'x'+y+' area rug'];
 }],
 ['Curtains','curtain-rod-height',[['Window width (in)',60,8,300],['Floor to top of frame (in)',84,20,240],['Rod above frame (in)',5,0,36],['Extension per side (in)',8,0,40]],(w,h,u,e)=>{
  const rod=round(w+2*e),len=round(h+u);
  return [rod+' in rod',`Aim for a ${len} in drop to the floor, adjusted for the heading. For double fullness, use two panels about ${rod} in wide each. Check ceiling clearance.`,rod+' inch adjustable curtain rod'];
 }],
 ['Dining table','dining-nook-for-four',[['Area width (ft)',10,4,40],['Area length (ft)',10,4,40],['Chair space per side (in)',36,18,60]],(w,l,g)=>{
  const d=Math.floor(Math.min(w,l)*12-2*g);
  return d<24?['A tight fit','Try a drop-leaf table against the wall or allow a wider dining area.']:[d+' in maximum',`A centered round tabletop this wide leaves at least ${g} in on each side. Allow extra space on a busy path.`,[24,30,36,42,48,54,60,72,84].filter(n=>n<=d).pop()+' inch round dining table'];
 }],
 ['Sofa','sofa-and-tv-in-a-12x14-living-room',[['Wall length (in)',120,30,480],['Space at each end (in)',15,0,96],['Sofa depth (in)',35,15,90],['Gap to table (in)',18,0,48]],(w,g,d,t)=>{
  const a=Math.floor(w-2*g);
  return a<48?['Consider an armchair','There is less than 48 in of width after your end allowances.']:[a+' in maximum',`Measure ${round(d+t)} in from the wall to the nearest coffee table edge if the sofa sits flush. Check doorways and radiators separately.`,Math.min(120,a)+' inch sofa'];
 }],
 ['Gallery wall','gallery-wall-spacing',[['Available width (in)',84,6,480],['Frame width (in)',16,2,100],['Frame height (in)',20,2,100],['Gap (in)',3,0,24]],(w,f,h,g)=>{
  const n=Math.floor((w+g+.000001)/(f+g)),span=n*(f+g)-g;
  return n?[n+(n===1?' frame':' frames'),`One row spans ${round(span)} in, leaving ${round((w-span)/2)} in at each end. At a 57 in centerline, the bottom sits ${round(57-h/2)} in from the floor. Adjust for furniture.`,f+'x'+h+' picture frame']:['No frames fit','Try a narrower frame.'];
 }],
 ['Lighting','layers-of-light',[['Room width (ft)',12,3,60],['Room length (ft)',14,3,60],['Target lumens per sq ft',15,1,100],['Lumens per bulb',800,50,5000]],(w,l,k,b)=>{
  const n=Math.ceil(w*l*k/b);
  return [n+(n===1?' bulb':' bulbs'),`Your chosen brightness calls for ${Math.round(w*l*k)} lumens total. This is a rough output estimate. Shades and surface colors affect the light you see. Layer general, reading and accent light.`,b+' lumen LED bulbs'];
 }],
 ['Bed fit','bed-in-a-10x10-bedroom',[['Room width (ft)',10,4,60],['Room length (ft)',10,4,60],['Bed width (in)',60,20,144],['Bed length (in)',80,30,144]],(w,l,a,b)=>{
  const side=(w*12-a)/2,end=l*12-b;
  return Math.min(side,end)<0?['Bed exceeds room','Change the orientation or try a smaller frame.']:[round(side)+' in each side',`A centered bed leaves ${round(end)} in at the foot. Use the full frame dimensions. Check door swings and drawer clearance.`,side>=20?'narrow bedside tables':'wall mounted bedside shelves'];
 }],
 ['Patio','porch-seating-for-two',[['Open width (in)',96,24,600],['Width per chair (in)',30,12,80],['Side table width (in)',18,6,60],['Gap beside table (in)',4,0,24]],(w,c,t,g)=>{
  const used=2*c+t+2*g,diff=round(w-used);
  return [round(used)+' in needed',diff<0?`Short by ${-diff} in. Try slimmer chairs or a smaller table.`:`Two chairs and a table leave ${diff} in of spare width. Check the depth and the path of any doors separately.`,diff<0?null:c+' inch patio chairs'];
 }]
];
return {styles,styleResult,clamp,rooms,allocate,dims,fits,place,clashes,tools};
})();
if(typeof module!=='undefined')module.exports=DesignCore;
