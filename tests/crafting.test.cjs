const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=['gear','ranks'].map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
function check(script){
 vm.runInNewContext(src+script,{state:{arm:0},assert,persist(){},xp:[16,0,0],arms:[['','',17],['','',13],['','',21]]})
}
test('all 35 plans spend only matching materials, preserve upgrades and cannot downgrade',()=>check(`
 Math.random=()=>0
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
   assert.equal(craftStatus(i,r),'제작 가능')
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
test('quality probabilities cover all 100 tickets exactly',()=>check(`
 const counts=[0,0,0,0,0]
 for(let ticket=0;ticket<100;ticket++){
  Math.random=()=> (ticket+0.5)/100
  counts[rollQuality()]++
 }
 assert.deepEqual(counts,[50,30,15,4,1])
`))
test('same tier retries pay once, protect best and stop at legendary',()=>check(`
 gear.stock[0]=[12,4,4]
 const tickets=[.82,.14,.995]
 Math.random=()=>tickets.shift()
 assert.ok(forgeItem(0,0));assert.equal(qualityPower(0),4)
 assert.ok(forgeItem(0,0));assert.equal(qualityAt(0),2)
 assert.ok(forgeItem(0,0));assert.equal(qualityPower(0),10)
 assert.equal(forgeItem(0,0),false)
 assert.deepEqual(gear.stock[0],[3,1,1])
 gear.stock[1]=[6,2,2]
 Math.random=()=>0
 assert.ok(forgeItem(0,1))
 assert.equal(gear.tiers[0],0)
 assert.equal(qualityAt(0,1),0)
`))
test('armor bonus stacks with healing reduction and persists by grade',()=>check(`
 state.gate=[];state.report={penalty:1}
 gear.stock[0]=[1,3,1]
 Math.random=()=>.98
 forgeItem(3,0)
 assert.equal(healValue(),40)
 state.report.penalty=0
 assert.equal(healValue(),55)
`))
test('new weapons unlock independently at every grade, preserving armor ids',()=>check(`
 Math.random=()=>.85
 for(const i of [5,6,7,8]){
  assert.equal(ownedWeapon(i),false)
  for(let r=0;r<7;r++){
   gear.stock[r]=requirements(i,r)
   assert.ok(forgeItem(i,r))
   assert.equal(ownedWeapon(i),true)
   assert.equal(gearBonus(i),5+2*r)
   assert.equal(qualityPower(i),4)
   assert.equal(item(i),craftedName(i,r))
  }
 }
 assert.equal(gear.tiers[3],-1)
 assert.equal(gear.tiers[4],-1)
 arms[7]=["전투 망치","지각 분쇄",20];xp[7]=0
 assert.equal(incoming(31,1,7),16)
`))
