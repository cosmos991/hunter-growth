const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
function run(check){
 const source=['gear.js','ranks.js','crisis.js','board.js','schedule.js'].map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n')
 vm.runInNewContext(source+'\n'+check,{state:{clears:8,city:'서울'},xp:[0,0,0],assert,show(){},page(){}})
}
test('existing clears, tier ranges, roster and all attack patterns',()=>run(`
 assert.equal(state.merit,16500)
 assert.equal(grades[hunterRank()],'C')
 thresholds.forEach((value,index)=>{
  career.rank=index;state.merit=value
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
test('AI board respects unlocked species and boss victory alone cannot promote',()=>run(`
 career.rank=0;state.merit=0
 const list=buildList(Array.from({length:5},(_,i)=>({name:'폐허'+i,location:'서울',rank:0,risk:1,potential:2,monsters:[11,9,10],elements:[0,1,2],penalty:1,secret:0})))
 assert.ok(list[0].gate.every(m=>unlock[m.id]===0))
 state.gate=list[0].gate;state.report=list[0].report
 let stage=0
 registerKill()
 assert.equal(state.merit,0)
 stage=2
 assert.match(registerKill(),/공적/);assert.equal(hunterRank(),0)
 assert.equal(state.merit,100)
`))
test('all six promotions require merit, relevant clears and mastery',()=>run(`
 career.rank=0
 state.merit=0
 state.gate=[{id:0},{id:1},{id:2}]
 let stage=2, count=0
 for(let r=0;r<6;r++){
  career.qualified=0
  career.raidWins=0
  state.report={rank:r}
  xp[0]=0
  for(let i=0;i<requiredClears[r];i++){registerKill();count++}
  assert.equal(eligible(),false)
  xp[0]=4*(requiredMastery[r]-1)**2
  assert.equal(eligible(),false)
  career.raidWins=requiredRaids[r]
  assert.equal(eligible(),true)
  assert.equal(hunterRank(),r)
  career.rank++
  if(r===4)assert.equal(count,360)
 }
 assert.equal(count,540)
 assert.equal(eligible(),false)
`))
test('fatigue and late actions are atomic, sleep preserves job and recovers injuries',()=>run(`
 state.job=true
 assert.equal(spend(240,32),true)
 career.fatigue=90
 assert.equal(spend(240,32),false)
 assert.equal(career.minute,660)
 rest()
 assert.equal(career.fatigue,65)
 career.minute=1360
 assert.equal(spend(30,0),false)
 career.injured=true
 sleep()
 assert.equal(career.day,2)
 assert.equal(career.minute,420)
 assert.equal(career.fatigue,0)
 assert.equal(career.injured,false)
 assert.equal(state.job,true)
`))
test('expanded roster keeps legacy IDs and five unique bosses even for repetitive AI lists',()=>run(`
 assert.equal(beasts.length,44)
 assert.equal(beasts.length,unlock.length)
 assert.equal(beasts[11][0],'흑룡')
 for(let rank=0;rank<=6;rank++){
  career.rank=rank
  for(const pick of [0,.5,.999]){
   Math.random=()=>pick
   const data=Array.from({length:5},(_,i)=>({name:'영역'+i,location:'서울',rank:0,risk:1,potential:2,monsters:[25,26,27],elements:[0,1,2],penalty:1,secret:0}))
   for(const list of [buildList(data),offlineList()]){
    const bosses=list.map(x=>x.gate[2].id)
    assert.equal(new Set(bosses).size,5)
    assert.equal(unlock[bosses[4]],list[4].report.rank)
    for(const {gate,report} of list){
     assert.equal(new Set(gate.map(m=>m.id)).size,3)
     assert.ok(gate.every(m=>unlock[m.id]<=report.rank))
    }
   }
  }
 }
`))
test('absorption respects guarding, actual damage and resource limits',()=>run(`
 let k=2,m=1,e=80,historyLines=[]
 const max=()=>100
 resolveMonsterMove(3,6)
 assert.equal(m,1)
 k=0
 resolveMonsterMove(3,0)
 assert.equal(m,1)
 resolveMonsterMove(3,8)
 resolveMonsterMove(3,8)
 assert.equal(m,0)
 resolveMonsterMove(4,5)
 assert.equal(e,83)
 resolveMonsterMove(4,50)
 assert.equal(e,100)
`))
test('interrupts and counters follow the selected hunter action',()=>run(`
 let stage=0,t=1,k=0
 state.gate=[{id:31,el:1,power:0}]
 assert.equal(intent()[1],0)
 assert.equal(intent(1)[1],0)
 k=2
 assert.equal(intent()[1],34)
 assert.equal(intent(3)[1],34)
 state.gate[0].id=43
 assert.equal(intent(0)[1],14)
 assert.equal(intent(1)[1],34)
 assert.equal(new Set(beasts.map(b=>b[0])).size,44)
 for(let i=28;i<44;i++)assert.ok(roster(unlock[i]).includes(i))
`))
