const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=['gear','ranks','crisis','board','schedule','rest'].map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
function run(script){
 vm.runInNewContext(src+script,{state:{clears:0,job:true},assert,show(){},persist(){},page(){},modal:{},storyStorage:{},xp:[0,0,0]})
}
test('three separate days prevent a breach and pay once',()=>run(`
 Math.random=()=>.99
 crisisClear()
 crisisClear()
 assert.equal(crisis().progress,1)
 sleep()
 assert.equal(hazard(),1)
 assert.equal(breachOdds(),5)
 crisisClear()
 sleep()
 assert.match(crisisClear(),/범람 저지/)
 assert.equal(crisisClear(),'')
 assert.equal(gear.gems[0],0)
 assert.equal(gear.dust,0)
 assert.equal(hazard(),0)
 Math.random=()=>0
 while(crisisDay()<7)sleep()
 assert.equal(crisis().phase,'prevented')
 sleep()
 assert.equal(career.lastCrisis.grade,"B")
 assert.equal(gear.dust,6)
 assert.equal(career.crisisBadges.prevented,1)
`))
test('unchecked danger forces a breach and expires without reward',()=>run(`
 Math.random=()=>.99
 for(const odds of [0,15,35,55,75,100]){
  assert.equal(breachOdds(),odds)
  sleep()
 }
 assert.equal(crisis().phase,'breach')
 assert.equal(hazard(),2)
 assert.equal(ratedRisk({risk:4}),5)
 assert.equal(crisis().days,0)
 sleep()
 assert.equal(crisis().number,2)
 assert.equal(crisisDay(),1)
 assert.equal(gear.dust,0)
 assert.equal(hazard(),0)
 assert.equal(state.job,true)
`))
test('danger increases enemy damage and excludes exams',()=>run(`
 let t=1,stage=0
 state.gate=[{id:0,el:1,power:0}]
 state.report={risk:4}
 sleep()
 assert.equal(intent()[1],16)
 career.exam=true
 assert.equal(hazard(),0)
 career.exam=false
 Math.random=()=>.149
 sleep()
 assert.equal(intent()[1],18)
`))
test('daily patrols after prevention score through the last day and achievements unlock once',()=>run(`
 Math.random=()=>.99
 for(let week=1;week<=2;week++){
  for(let day=1;day<=7;day++){
   crisisClear()
   assert.equal(crisisClear(),'')
   assert.equal(crisis().days,day)
   assert.equal(gear.dust,(week-1)*14)
   sleep()
  }
  assert.equal(career.lastCrisis.score,100)
  assert.equal(career.lastCrisis.grade,'S')
  assert.equal(gear.gems[week-1],14)
  assert.equal(career.lastCrisis.earned.length,week===1?3:0)
  assert.equal(career.crisisBadges.elite,1)
 }
 crisisResult()
 assert.equal(gear.dust,28)
`))
test('partial credit survives an unresolved breach',()=>run(`
 Math.random=()=>0
 sleep();sleep()
 crisisClear()
 while(crisisDay()<7)sleep()
 sleep()
 assert.equal(career.lastCrisis.grade,'D')
 assert.equal(gear.dust,2)
`))
test('legacy prevention rewards count toward the final payout',()=>{
 const state={career:{day:4,crisis:{start:1,number:1,element:0,phase:'prevented',progress:3,log:[]}}}
 vm.runInNewContext(src+`
 gear.dust=10
 while(crisis().number===1){crisisClear();sleep()}
 assert.equal(gear.dust,14)
 assert.equal(career.lastCrisis.reward,4)
 `,{state,assert,show(){},page(){},modal:{}})
})
