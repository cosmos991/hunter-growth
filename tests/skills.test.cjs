const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const src=['gear','ranks','crisis','board','schedule','expedition','raids','boss-forge','combat','arsenal','warehouse','skills','encounters','skill-window'].map(k=>fs.readFileSync(__dirname+'/../'+k+'.js','utf8')).join('\n')
function scenario(script){
 vm.runInNewContext(src+`
 let w=0,k=0,h=100,e=240,stage=0,t=1,m=10,historyLines=[]
 const max=()=>gate()[stage].hp,skillDamage=()=>24
 state.gate=[{id:1,el:1,hp:240,power:0,elite:-1,brain:1}]
 state.report={rank:0,penalty:0}
 encounter={target:-1,adds:[],stagger:0}
 warehouse=skillWindow=presetMenu=()=>{}
 `+script,{state:{arm:0,clears:0},xp:Array(9).fill(0),arms:Array.from({length:9},()=>['','',17,24,2,'']),structuredClone,devMode:false,assert,persist(){},calm:{matches:true}})
}
test('free levels, shared and dedicated SP, first victories only, no duplicate slots',()=>scenario(`
 assert.equal(artSP(0).shared,3)
 assert(!invest(0,7))
 xp[0]=64;assert.equal(artSP(0).mine,1)
 assert(invest(0,2));assert.equal(artSP(1).shared,3)
 assert.equal(pathFor(0).bar[2],null)
 invest(0,2);invest(0,7);invest(0,3)
 assert(!invest(1,1));assert(!putArt(0,3,0))
 assert(putArt(0,3,1));assert.equal(pathFor(0).bar[2],2)
 career.rank=1;raidStock(0).wins=5;career.crisisBadges={perfect:2}
 assert.equal(artSP(0).shared,6)
`))
test('56 unique techniques, both branches, all weapon plans yield finite action costs and power',()=>scenario(`
 const all=new Set()
 for(w of weaponIds){
  const path=pathFor(w)
  path.lv.fill(5)
  for(let j=0;j<8;j++){
   const n=loadKinds.findIndex(row=>row.includes(j))
   assert(putArt(w,j,n))
   encounter.slot=n
   k=n===0?0:n===3||n===4?2:1
   for(const b of [1,2]){
    assert(evolveArt(w,j,b))
    const a=activeArt()
    all.add(a.name);assert.equal(a.j,j)
    assert(Number.isFinite(a.cost+a.multiplier+a.stagger))
    if(!a.tactic)assert(projected(k)>0)
   }
  }
 }
 assert.equal(all.size,56)
`))
test('ultimate cooldown spans weapons and saves, spending and regen respect limits',()=>scenario(`
 const path=pathFor(0)
 path.lv[7]=1;path.bar[5]=7
 encounter.slot=5;k=1
 const a=activeArt()
 m=5;assert(!validArt(a));m=10
 applyArt(a,100);assert.equal(m,4)
 encounter=JSON.parse(JSON.stringify(encounter));t++
 assert.equal(artCd(technique(2,7)),8)
 t+=8;assert(validArt({...a,cost:0}))
 m=9;applyArt(technique(0,0),20);assert.equal(m,10)
`))
test('boss freeze contributes stagger, cancels one intent and grants exactly one burst window',()=>scenario(`
 stage=2;state.gate[2]=state.gate[0];encounter.stagger=86;encounter.freeze=2
 const a=technique(0,0),base=projected(0)
 assert(dealBreak(a));assert.equal(encounter.freeze,0)
 enemyPhaseEnd(a,0,-1);assert(projected(0)>base)
 assert(!dealBreak(a));enemyPhaseEnd(a,0,0);assert.equal(projected(0),base)
`))
test('targeting, splash, and positioning survive reload; selecting a minion does not stagger leader',()=>scenario(`
 encounter.adds=[{hp:20,id:0},{hp:40,id:2}];encounter.target=0;encounter=JSON.parse(JSON.stringify(encounter))
 assert.equal(breakGain(technique(0,0)),0)
 assert.equal(routeDamage(technique(0,0),21),0)
 assert.equal(swarmDamage(),3)
 encounter.target=-1
 assert.equal(routeDamage(technique(0,4),40),40)
 assert.equal(encounter.adds[1].hp,10)
`))
test('new branches, reset, and skill presets do not refund SP twice',()=>scenario(`
 career.cash=20000
 for(let n=0;n<3;n++)invest(0,3)
 evolveArt(0,3,2);presetAction(0,0)
 evolveArt(0,3,1);assert.equal(technique(0,3).hits,2)
 presetAction(0,1);assert.equal(technique(0,3).hits,3)
 resetPath(0,true);assert.equal(career.cash,0)
 presetAction(0,1);assert.equal(pathFor(0).lv[3],0);assert.equal(artSP(0).shared,3)
`))
