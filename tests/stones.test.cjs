const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(__dirname+'/../gear.js','utf8')
function run(script){
 vm.runInNewContext(src+'\n'+script,{state:{arm:0},arms:[['','',17]],xp:[0,0,0],assert,persist(){}})
}
test('all four stone paths preserve lines and require two equivalent stones per promotion',()=>run(`
 for(let el=0;el<4;el++){
  gear.gems[el]=128
  for(let rank=0;rank<=6;rank++){
   const old=gear.cutStones[el]?.facets.slice()||[]
   assert.ok(fuseStone(el,rank))
   assert.equal(fuseStone(el,rank),false)
   assert.equal(gear.gems[el],128-2**(rank+1))
   const gem=gear.cutStones[el]
   assert.deepEqual(old,gem.facets.slice(0,old.length))
   assert.equal(gem.facets.length,rank>=4?3:rank>=2?2:1)
   assert.equal(new Set(gem.facets.map(f=>f.type)).size,gem.facets.length)
  }
  gear.gems[el]=200
  assert.equal(fuseStone(el,7),false)
  gear.dust=7
  assert.ok(cutFacet(el,2))
  assert.equal(gear.dust,0)
  assert.ok(resolveFacet(el,true))
 }
`))
test('pending cuts cannot be charged twice, changed by promotion or rerolled on reload',()=>run(`
 gear.gems[1]=1
 assert.equal(fuseStone(1,0),false)
 gear.gems[1]=10
 fuseStone(1,0)
 assert.equal(cutFacet(1,0),false)
 gear.dust=2
 const old=JSON.stringify(gear.cutStones[1].facets[0])
 assert.ok(cutFacet(1,0))
 assert.equal(cutFacet(1,0),false)
 assert.equal(fuseStone(1,1),false)
 assert.equal(gear.gems[1],7)
 assert.equal(gear.dust,1)
 gear.cutStones=JSON.parse(JSON.stringify(gear.cutStones))
 assert.ok(resolveFacet(1,false))
 assert.equal(JSON.stringify(gear.cutStones[1].facets[0]),old)
 assert.ok(cutFacet(1,0))
 const next=gear.cutStones[1].pending.next
 assert.notEqual(JSON.stringify(next),old)
 assert.ok(resolveFacet(1,true))
 assert.equal(gear.cutStones[1].facets[0],next)
 assert.equal(resolveFacet(1,true),false)
`))
test('socket stacks with relic, switching and removal reverse stat bonuses',()=>run(`
 gear.relic=0
 const old=stats()
 gear.cutStones[0]={rank:6,facets:[{type:1,value:3},{type:3,value:8},{type:4,value:1}]}
 gear.cutStones[2]={rank:1,facets:[{type:2,value:2}]}
 socketStone(0)
 assert.equal(stats().attack,old.attack+7)
 assert.equal(stats().defense,old.defense+3)
 assert.equal(stats().energy,old.energy+1)
 assert.equal(stoneStats()[3],8)
 socketStone(2)
 assert.equal(stoneStats()[2],7)
 assert.deepEqual(stats(),old)
 socketStone(2)
 assert.deepEqual(stoneStats(),[0,0,0,0,0])
 assert.equal(gear.relic,0)
`))
