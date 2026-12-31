const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(__dirname+'/../gear.js','utf8')
function run(script){
 vm.runInNewContext(src+'\n'+script,{state:{arm:0},arms:[['','',17]],xp:[0,0,0],assert,persist(){}})
}
test('all four stone paths preserve lines and require two equivalent stones per promotion',()=>run(`
 Math.random=()=>0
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
test('preview excludes duplicate types and the exact line being replaced at every rank',()=>run(`
 for(let rank=0;rank<=6;rank++){
  const gem={rank,facets:[{type:0,value:1},{type:3,value:1}]}
  const options=facetChoices(gem,0)
  assert.ok(options.every(o=>o.type!==3))
  assert.ok(!options.find(o=>o.type===0).values.includes(1))
  assert.deepEqual(options.find(o=>o.type===4).values,[1])
 }
`))
test('fusion odds rise with rank and only a quarter rounded up is lost on failure',()=>run(`
 for(let rank=1;rank<=6;rank++){
  let wins=0
  for(let ticket=0;ticket<100;ticket++){
   Math.random=()=>(ticket+.5)/100
   const base={rank:rank-1,facets:[{type:2,value:3}]}
   gear.cutStones[0]=base
   gear.socket=0
   gear.gems[0]=2**rank
   if(fuseStone(0,rank)){
    wins++
    assert.equal(base.rank,rank)
    assert.equal(gear.gems[0],0)
   }else{
    assert.equal(base.rank,rank-1)
    assert.equal(base.facets.length,1)
    assert.equal(gear.gems[0],2**rank-Math.ceil(2**rank/4))
   }
   assert.equal(gear.socket,0)
   assert.equal(base.facets[0].value,3)
  }
  assert.equal(wins,18+2*(rank-1))
 }
`))
test('facet values are uniform again and initial fusion never fails',()=>run(`
 Math.random=()=>.999
 gear.gems[0]=2
 assert.ok(fuseStone(0,0))
 for(let rank=0;rank<7;rank++){
  const max=facetMax(rank)[3]
  for(let i=0;i<max;i++){
   const rolls=[.65,(i+.5)/max]
   Math.random=()=>rolls.shift()
   assert.equal(rollFacet({rank,facets:[]},0).value,i+1)
  }
 }
`))
