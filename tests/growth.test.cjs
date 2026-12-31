const test=require('node:test')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const files=['gear','ranks','memory','companions','party','growth','crisis','schedule']
const src=files.map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join('\n')
function check(script){
 vm.runInNewContext(src+`
 const c={name:'차이준',id:'one',style:'blade',bond:0}
 career.contacts=[c]
 const g=growth(c,true)
 `+script,{assert,state:{clears:0},persist(){},page(){},show(){},modal:{},esc:String})
}
test('independent ranks, inherited rank for old saves, repeatable promotion exams',()=>check(`
 career.rank=6
 const old=growth({name:'윤해솔'})
 assert.equal(old.rank,6)
 assert.equal(old.cap,6)
 assert.equal(g.rank,0)
 career.partner=c.id
 earnAlly(c,550,5,20)
 assert.equal(g.level,6)
 assert.equal(examReady(g),true)
 Math.random=()=>.99
 sleep()
 assert.equal(g.rank,0)
 Math.random=()=>.4
 sleep()
 assert.equal(g.rank,1)
 assert.equal(g.weapon,5)
 assert.equal(g.skill,20)
 assert.equal(examReady(g),false)
`))
test('one full day of injury, then independent missions resume',()=>check(`
 Math.random=()=>.03
 sleep()
 assert.equal(g.injury,career.day)
 joinParty(0)
 assert.equal(partner(),undefined)
 sleep()
 assert.equal(g.injury,undefined)
 Math.random=()=>.4
 sleep()
 assert.equal(g.xp,50)
 assert.match(g.news[0].text,/파티/)
 Math.random=()=>.9
 sleep()
 assert.equal(g.xp,86)
 assert.match(g.news[0].text,/혼자/)
`))
test('support requests pay only on the requested day and only once',()=>check(`
 Math.random=()=>.12
 sleep()
 assert.equal(g.request,career.day)
 let stage=2
 function report(){return {rank:0}}
 career.partner=c.id
 support={weaponUses:5,skillUses:2}
 career.defending=true
 allyVictory()
 assert.equal(journal(c).trust,0)
 career.defending=false
 allyVictory()
 allyVictory()
 assert.equal(journal(c).trust,2)
 assert.equal(g.weapon,15)
 assert.equal(g.skill,6)
`))
test('cap stops XP until a one-time awakening with both relationship requirements',()=>check(`
 earnAlly(c,999999,0,0)
 assert.equal(g.level,25)
 assert.equal(g.xp,0)
 journal(c).trust=16
 assert.equal(canAwaken(c),false)
 c.bond=6
 awakenAlly(0)
 awakenAlly(0)
 assert.equal(g.cap,5)
 assert.equal(g.awake,true)
 earnAlly(c,999999,0,0)
 assert.equal(g.level,30)
`))
test('gift crafting spends materials once and never downgrades a stronger item',()=>check(`
 allySheet=()=>{}
 gear.stock[0]=[6,2,2]
 Math.random=()=>.94
 allyGift(0,0)
 Math.random=()=>0
 allyGift(0,0)
 assert.equal(g.gift.quality,2)
 assert.equal(c.bond,1)
 assert.equal(gear.stock[0].join(), '0,0,0')
 allyGift(0,0)
 assert.equal(gear.stock[0].join(), '0,0,0')
`))
