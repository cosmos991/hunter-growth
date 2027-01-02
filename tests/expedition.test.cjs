const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=['gear','ranks','crisis','board','schedule','rest','expedition','raids','boss-forge'].map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
function run(script){
 vm.runInNewContext(src+'\nlet w=0;\n'+script,{arms:[[0,0,17]],state:{city:'서울',clears:0,arm:0,place:1,job:true},assert,show(){},persist(){},page(){},modal:{},storyStorage:{removeItem(){}},xp:[0,0,0],partner(){},start(){}})
}
test('new boards cover all ordinary goals, previously saved jobs still use breakthrough',()=>run(`
 assert.equal(commission(),0)
 for(let rank=0;rank<7;rank++){
  career.rank=rank
  assert.equal(new Set(offlineList().map(a=>a.report.kind)).size,4)
  for(let i=0;i<ticketSteps[rank];i++)ordinaryResult(rank)
  assert.equal(raidStock(rank).tickets,1)
  assert.equal(raidStock(rank).progress,0)
 }
`))
test('migration preserves eligibility once, tickets cannot be reclaimed',()=>run(`
 career.qualified=13;xp[0]=16;state.merit=1300
 migrateRaids()
 assert(eligible())
 assert.equal(raidStock(0).tickets,4)
 raidStock(0).tickets--
 migrateRaids()
 assert.equal(raidStock(0).tickets,3)
 finishExam(true)
 assert.equal(career.legacyExam,false)
`))
test('field decisions are single-use, 80% succeeds, daily limit blocks spending',()=>run(`
 state.report={kind:1,rank:0};state.gate=[{},{},{el:0}]
 startContract()
 fieldAction(2,0);fieldAction(2,0)
 assert.equal(state.field.tools,1)
 fieldAction(2,1);fieldAction(0,2);fieldAction(0,3)
 assert.equal(state.field.score,80)
 finishField();finishField()
 assert.equal(state.clears,1)
 assert.equal(gear.gems[0],5)
 dailyRuns().clears=3;state.job=true
 const time=career.minute
 startContract()
 assert.equal(career.minute,time)
 career.day++
 assert.equal(dailyRuns().clears,0)
`))
test('three rescues qualify but collapse forfeits even a completed objective',()=>run(`
 state.report={kind:3,rank:0}
 startContract()
 state.field.route.fill(1)
 for(let i=0;i<3;i++)fieldAction(1,i)
 assert.equal(state.clears,0)
 assert(state.job)
 startContract()
 fieldAction(2,0);fieldAction(2,1);fieldAction(1,2);finishField()
 assert.equal(career.reputation,3)
 assert.equal(state.clears,1)
`))
test('failure and withdrawal spend attempts only, lower raids never grant promotion credit',()=>run(`
 career.rank=2;migrateRaids();raidStock(2).tickets=2
 beginRaid(0);endRaid('fled')
 beginRaid(0);endRaid('lost')
 assert.equal(raidStock(2).tickets,2)
 assert.equal(dailyRuns().attempts,2)
 assert(raidBlocked(0))
 career.day++;career.injured=false;career.fatigue=0;career.minute=420
 beginRaid(0);endRaid('won');endRaid('won')
 assert.equal(raidStock(2).tickets,1)
 assert.equal(raidStock(0).parts[5],1)
 assert.equal(career.raidWins,0)
 assert(raidBlocked(2))
 assert(state.job)
`))
test('S raid counter crosses phase threshold, all phases have valid intents',()=>run(`
 const a=career.raid=raidSpec(6)
 let stage=2,k=2,h=100,e=Math.floor(a.boss.hp*.76),historyLines=[]
 const max=()=>a.boss.hp
 raidTurn(1)
 assert.equal(a.phase,1)
 e=1;raidTurn(0)
 assert.equal(a.phase,3)
 for(a.phase=0;a.phase<=3;a.phase++)for(var t=1;t<8;t++)assert(Number.isFinite(intent()[1]))
`))
test('boss parts and tokens are rank-bound, rerolls preserve quality, set bonuses transfer to combat',()=>run(`
 const s=raidStock(0),base=stats()
 s.parts.fill(100);s.items[0]=4
 exchangeBoss(0,4)
 assert.equal(s.parts[5],85)
 for(let i=0;i<4;i++){makeBoss(0,i);wearBoss(0,i)}
 assert.equal(s.items[0],4)
 assert.equal(stats().attack-base.attack,bossPower(0,0,4)+bossPower(2,0,s.items[2])+3)
 assert.equal(stats().defense-base.defense,bossPower(1,0,s.items[1])+bossPower(3,0,s.items[3])+2)
 assert.equal(raidStock(1).parts[0],0)
`))
test('defense ends on turn 15 or destruction, and repeated guarding costs more',()=>run(`
 let h=100,e=50,k=2,t=1,historyLines=[],busy,turnPlan
 function render(){}
 function allyVictory(){return ''}
 function partyResult(){return ''}
 state.report={kind:2,rank:0}
 startContract()
 lineTurn();k=2;lineTurn()
 assert.equal(career.line.hp,84)
 while(career.line){k=2;lineTurn()}
 assert.equal(state.clears,0)
 assert.equal(state.job,true)
 startContract()
 t=1;k=1
 for(let i=0;i<14;i++){k=1;lineTurn()}
 assert.equal(state.clears,0)
 k=1;lineTurn()
 assert.equal(state.clears,1)
 assert.equal(career.fragments,1)
 assert.equal(career.qualified,1)
 assert.equal(state.job,false)
`))
