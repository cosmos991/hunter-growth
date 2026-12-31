const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=['gear','ranks'].map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
function check(script){
 vm.runInNewContext(src+script,{state:{arm:0},assert,persist(){},xp:[16,0,0],arms:[['','',17],['','',13],['','',21]]})
}
test('all 35 plans spend only matching materials, preserve upgrades and cannot downgrade',()=>check(`
 for(let i=0;i<5;i++){
  gear.up[i]=3
  for(let r=0;r<7;r++){
   const need=requirements(i,r)
   gear.stock[r]=need.slice()
   const previous=i<3?stats(i).attack:stats(0,i-3).defense
   assert.equal(forgeItem(i,r),true)
   assert.ok((i<3?stats(i).attack:stats(0,i-3).defense)>previous)
   assert.ok(gear.stock[r].every(n=>n===0))
   assert.equal(gear.up[i],3)
   gear.stock[r]=need.slice()
   assert.equal(forgeItem(i,r),false)
   if(r>0)assert.equal(forgeItem(i,r-1),false)
   assert.deepEqual(gear.stock[r],need)
  }
 }
 assert.equal(xp[0],16)
`))
test('old weapons and grade isolation, core only drops for boss',()=>check(`
 gear.drops=3
 assert.equal(stats().attack,25)
 awardParts(0,0);awardParts(0,1)
 awardParts(1,2)
 assert.equal(forgeItem(0,0),false)
 assert.equal(gear.stock[0][0],2)
 awardParts(0,2)
 assert.equal(forgeItem(0,0),true)
 assert.equal(gear.stock[1][2],1)
 assert.equal(stats().attack,26)
`))
