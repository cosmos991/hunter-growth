const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
function run(check){
 const source=['gear.js','ranks.js','board.js'].map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n')
 vm.runInNewContext(source+'\n'+check,{state:{clears:8,city:'서울'},assert})
}
test('existing clears, tier ranges, roster and all attack patterns',()=>run(`
 assert.equal(state.merit,800)
 assert.equal(grades[hunterRank()],'C')
 thresholds.forEach((value,index)=>{
  state.merit=value
  assert.equal(hunterRank(),index)
  for(const {report:r,gate:g} of offlineList()){
   assert.equal(new Set(g.map(m=>m.id)).size,3)
   assert.ok(g.every(m=>unlock[m.id]<=r.rank))
   assert.ok(r.risk<r.potential&&r.potential<=5)
  }
 })
 let stage=0,t=1
 for(let id=0;id<beasts.length;id++){
  state.gate=[{id,el:1,power:0}]
  for(t=1;t<=12;t++) assert.ok(intent()[0]&&Number.isFinite(intent()[1]))
 }
`))
test('AI board respects unlocked species and boss victory awards promotion',()=>run(`
 state.merit=0
 const list=buildList(Array.from({length:5},(_,i)=>({name:'폐허'+i,location:'서울',rank:0,risk:1,potential:2,monsters:[11,9,10],elements:[0,1,2],penalty:1,secret:0})))
 assert.ok(list[0].gate.every(m=>unlock[m.id]===0))
 state.gate=list[0].gate;state.report=list[0].report
 let stage=0
 registerKill()
 assert.equal(state.merit,0)
 stage=2
 assert.match(registerKill(),/E급/)
 assert.equal(state.merit,100)
`))
