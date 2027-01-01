const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=['ranks','growth','summon'].map(n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8')).join('\n')
function check(code){
 vm.runInNewContext(src+'\ncareer.contacts=[];allySheet=()=>{};'+code,{devMode:false,state:{clears:0},crypto:require('node:crypto'),assert,persist(){},allySheet(){}})
}
test('first batch, capped duplicates and no overdraft',()=>check(`
 Math.random=()=>.75
 const rows=drawBatch(10)
 assert.equal(rows.length,10)
 assert.equal(career.contacts.length,1)
 assert.equal(career.shards,17)
 assert.equal(career.contacts[0].growth.stars,5)
 assert.equal(career.tickets,0)
 assert.equal(drawBatch(1),undefined)
 assert.equal(career.drawLog.length,10)
 starUp(0)
 assert.equal(career.shards,17)
`))
test('pity triggers on 30 and resets in a batch',()=>check(`
 Math.random=()=>.6
 career.tickets=31
 for(let j=0;j<3;j++)drawBatch(10)
 assert.equal(career.pity,0)
 assert.equal(candidates[career.drawLog[0].index].rarity,'SSR')
 drawBatch(1)
 assert.equal(career.pity,1)
`))
test('all hunters reachable, rarity boundaries, namesakes and custom upgrades',()=>check(`
 const custom={name:'백하린',bond:3}
 career.contacts.push(custom)
 for(const [roll,group] of [[0,[0,1]],[.04,[2,3,4]],[.28,[5,6,7,8]]]){
  group.forEach((id,j)=>{
   let first=true
   Math.random=()=>first?(first=false,roll):(j+.5)/group.length
   assert.equal(drawBatch(1)[0].index,id)
  })
 }
 assert.equal(career.contacts.length,10)
 assert.notEqual(cardOwner(0).name,custom.name)
 career.shards=3
 starUp(0);starUp(0)
 assert.equal(custom.growth.stars,1)
 assert.equal(career.shards,0)
`))
test('custom cards stay unowned until pulled and disabled indices stay valid',()=>check(`
 const id=addCandidate({name:'테스트',role:'검사',style:'blade'},'SSR','반가워')
 assert.equal(career.contacts.length,0)
 assert.equal(cardOdds('SSR',true),'33.333%')
 assert.equal(cardOdds('SSR'),'1.333%')
 career.pity=29;Math.random=()=>.98
 assert.equal(drawBatch(1)[0].index,id)
 assert.equal(cardOwner(id).name,'테스트')
 assert.equal(cardOwner(id).growth.rank,2)
 candidates[id].disabled=true
 assert.equal(cardOdds('SSR',true),'50%')
 assert.equal(activeCards().includes(id),false)
 assert.equal(cardOwner(career.drawLog[0].index).name,'테스트')
 candidates[id].disabled=false
 career.pity=29
 assert.equal(drawBatch(1)[0].stars,1)
 assert.equal(career.contacts.length,1)
`))
test('owned companions draw directly as duplicates and keep their progression',()=>check(`
 const ally={name:'파트너',role:'궁수',style:'bow',bond:20}
 career.contacts.push(ally)
 growth(ally).level=12
 addCandidate(ally,'R','',true)
 assert.throws(()=>addCandidate(ally,'SR','',true))
 Math.random=()=>.99
 const draw=drawBatch(1)[0]
 assert.equal(draw.fresh,false)
 assert.equal(ally.growth.stars,1)
 assert.equal(ally.growth.level,12)
 assert.equal(ally.bond,20)
 assert.equal(career.contacts.length,1)
`))
test('test controls require developer mode and preserve the normal pity counter',()=>check(`
 assert.equal(drawBatch(1,0),undefined)
 assert.equal(drawBatch(10,'SSR'),undefined)
 assert.equal(career.tickets,10)
 devMode=true
 career.tickets=0
 career.pity=29
 const r=drawBatch(1,6)
 assert.equal(r[0].index,6)
 assert.equal(cardOwner(6).growth.rank,0)
 assert.ok(drawBatch(10,'SSR').every(x=>candidates[x.index].rarity==='SSR'))
 assert.equal(career.pity,29)
 assert.equal(candidates[drawBatch(1)[0].index].rarity,'SSR')
 assert.equal(career.pity,0)
 assert.equal(career.tickets,0)
`))
test('direct breakthrough stays in management and reflects available shards',()=>check(`
 const c=drawCard(0)
 let opened=-1
 function manageAlly(i){opened=i}
 career.shards=2
 assert.match(starPanel(0,true),/조각 1개 부족/)
 starUp(0,true)
 assert.equal(career.shards,2)
 career.shards=3
 starUp(0,true)
 assert.equal(opened,0)
 assert.equal(career.shards,0)
 assert.equal(career.contacts[0].growth.stars,1)
 assert.match(starPanel(0,true),/★☆☆☆☆/)
`))
