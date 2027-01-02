// Run with node site-build/tests/design-tools.test.cjs
const assert = require('node:assert/strict')
const {styles,styleResult,rooms,allocate,dims,place,clashes,tools} = require('../../design-studio/core.js')
for(let i=0;i<4;i++) {
  assert.equal(styleResult([1,i,i,i]),i)
  assert.equal(styles[i].colors.length,5)
}
assert.equal(styleResult([3,2,2,3]),3)
assert.equal(styleResult([2,0,3,1]),2)
for(const room of Object.keys(rooms)) {
  for(const limit of [100,101,499,500,999,1000,1500,100000]) {
    const rows=allocate(limit,room)
    assert.equal(rows.length,limit<500?4:limit<1000?5:6)
    const total=rows.reduce((a,r)=>a+r.amount,0)
    assert(total<=limit*.9 && total>limit*.9-rows.length)
    assert(rows.every(r=>r.on&&Number.isInteger(r.amount)&&rooms[room][r.i][r.choice]))
  }
}
const sofa={id:1,w:80,d:34,x:0,y:0,type:'Sofa'}
assert(!place(sofa,60,84,0,0))
sofa.turn=true
assert.deepEqual(dims(sofa),[34,80])
assert(place(sofa,60,84,67,-6))
assert.deepEqual([sofa.x,sofa.y],[26,0])
const chair={id:2,w:26,d:30,x:0,y:0,type:'Chair'}
assert.deepEqual(clashes([sofa,chair]),[])
chair.x++
assert.deepEqual(clashes([sofa,chair]),[1,2])
assert.deepEqual(clashes([sofa,{...chair,type:'Rug'}]),[])
assert.deepEqual(clashes([sofa,{...chair,type:'Door space'}]),[1,2])
assert.deepEqual(tools.map(([,,fields,fn])=>fn(...fields.map(f=>f[1]))[0]),[
 '8 × 10 ft','76 in rod','48 in maximum','90 in maximum','4 frames','4 bulbs','30 in each side','86 in needed'
])
for(const [,,fields,fn] of tools) {
  for(const index of [2,3]) assert(!/NaN|Infinity|undefined/.test(fn(...fields.map(f=>f[index])).join(' ')))
}
assert(!tools[0][3](4,4,12)[2])
assert(!tools[2][3](5,5,36)[2])
assert(!tools[3][3](60,10,30,12)[2])
assert(!tools[4][3](10,11,18,1)[2])
assert(!tools[6][3](6,5,70,80)[2])
assert(!tools[7][3](48,30,20,5)[2])
console.log('Passed quiz scoring, six room budgets, furniture geometry and eight calculators.')
