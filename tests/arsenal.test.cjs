const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const src=['gear','ranks','crisis','board','schedule','expedition','raids','boss-forge','combat','arsenal','warehouse','skills','encounters'].map(k=>fs.readFileSync(__dirname+'/../'+k+'.js','utf8')).join('\n')
function run(script){
 vm.runInNewContext(src+`
 let w=0,k=0,h=100,e=100,stage=0,t=1,m=2,historyLines=[]
 const max=()=>gate()[stage].hp,skillDamage=()=>24
 state.gate=[{id:0,el:1,hp:100,power:0,elite:-1}]
 state.report={rank:0,penalty:0}
 warehouse=processView=pieceInfo=()=>{}
 `+script,{state:{arm:0,clears:0},xp:Array(9).fill(0),arms:Array.from({length:9},()=>['','',17]),structuredClone,devMode:false,assert,show(){},persist(){},calm:{matches:true}})
}
test('all grade weights match 10,000 tickets and every slot can roll distinct mythic mods',()=>run(`
 for(let r=0;r<7;r++){
  const counts=Array(6).fill(0)
  for(let i=0;i<10000;i++){
   Math.random=()=>(i+.5)/10000
   counts[drawTier(r)]++
  }
  assert.deepEqual(counts,rarityWeights(r).map(n=>Math.round(100*n)))
  for(let s=0;s<=6;s++){
   const x=mint(s,r,s?9:0,5)
   assert.equal(x.q,100)
   assert.equal(new Set(x.mods.map(([key])=>key)).size,5)
   assert(x.power>=0&&x.power<myths.length)
   for(const [key,n] of x.mods)assert(n<=affixBook[key][2]&&n>=affixBook[key][1])
  }
 }
`))
test('old equipment, boss sets, quality, upgrades and protection migrate once',()=>run(`
 gear.quality[5][2]=3;gear.quality[5][3]=4;gear.up[5]=5;gear.tiers[5]=2
 gear.bossSlots=[-1,0,0,0];raidStock(0).items=[-1,1,2,3]
 migratePack();migratePack()
 assert.equal(bag.items.length,5)
 assert.equal(worn(0,5).up,5);assert.equal(worn(0,5).q,80)
 assert.equal(kit().sets[0],3)
 assert.equal(dismantle(bag.items.map(x=>x.id),true),0)
`))
test('craft consumes only matching grade, produces separate IDs, refuses full bags, queues drops',()=>run(`
 gear.stock[0]=[12,4,4]
 createPiece(0,0,0);createPiece(0,0,0)
 assert.deepEqual(gear.stock[0],[6,2,2])
 assert.notEqual(bag.items[0].id,bag.items[1].id)
 while(bag.items.length<100)registerItem(mint(2,1,3,0))
 createPiece(0,0,0);assert.deepEqual(gear.stock[0],[6,2,2])
 rollDrop(0);assert.equal(bag.overflow.length,1)
 const queued=bag.overflow[0]
 dismantle([bag.items[99].id])
 assert.equal(bag.items.length,100);assert(lookup(queued.id))
`))
test('preset and lock protect gear, duplicate rings cannot stack, socket removal refunds exactly once',()=>run(`
 const x=registerItem(mint(6,2,9,4))
 wearPiece(x.id,6);wearPiece(x.id,7)
 assert(!worn(6));assert.equal(worn(7),x)
 presetAction(0,0);removePiece(x.id)
 assert.equal(dismantle([x.id],true),0)
 presetAction(0,1);assert.equal(worn(7),x)
 bag.shards=20;gear.gems[1]=1
 const before=kit().defense
 processItem(x.id,'hole');processItem(x.id,'in',1)
 assert.equal(gear.gems[1],0);assert(kit().defense>before)
 processItem(x.id,'out');processItem(x.id,'out')
 assert.equal(gear.gems[1],1)
 const old=x.mods[1]
 processItem(x.id,'roll',0);processItem(x.id,'roll',1)
 assert.equal(x.mods[1],old);assert.equal(bag.shards,13)
`))
test('attack preview never rolls or mutates, criticals and armor penetration resolve on action',()=>run(`
 const x=registerItem(mint(0,0,0,1));wearPiece(x.id,0)
 x.mods=[['crit',10],['critDmg',30],['pierce',15]]
 state.report.rank=6
 Math.random=()=>{throw Error('preview rolled')}
 const dmg=projected(0)
 assert(dmg<kit().attack);assert.deepEqual(encounter,{})
 Math.random=()=>0
 assert.equal(attackRoll(dmg,kit()),Math.round(dmg*1.8))
 assert.equal(dodgeHit(20,{dodge:8}),0)
`))
test('raid crafting replaces normal slots, triggers 4-piece perk, changing a piece removes it',()=>run(`
 raidStock(0).parts.fill(100)
 for(let j=0;j<4;j++){makeBoss(0,j);wearPiece(bag.items[j].id,[0,2,6,5][j])}
 assert.equal(kit().sets[0],4)
 Math.random=()=>0;attackRoll(17,kit())
 assert.equal(encounter.bleed,3)
 removePiece(bag.items[1].id)
 assert.equal(kit().sets[0],3)
`))
test('split only once, revival once, DoT expires, enemy selection stays stable',()=>run(`
 const a=kit();a.has=id=>id===3
 state.gate[0].elite=6;e=0
 afterExchange(a,0);assert.equal(e,30)
 encounter.poison=1;encounter.stacks=2
 afterExchange(a,0);assert(e<30);assert.equal(encounter.stacks,0)
 h=0;afterExchange(a,0);assert.equal(h,30)
 h=0;afterExchange(a,0);assert.equal(h,0)
 delete state.gate[0].elite
 Math.random=()=>0;prepareEnemy(0);prepareEnemy(0);assert.equal(max(),168)
`))
test('drop boundaries and bonus cache are independent',()=>run(`
 Math.random=()=>.1
 extraLoot(0,0,false);assert.equal(bag.items.length,0)
 state.gate[0].elite=3;extraLoot(0,0,false);assert.equal(bag.items.length,1)
 state.gate[2]=state.gate[0];extraLoot(0,2,true)
 assert.equal(bag.items.length,3);assert(bag.items[2].tier>=2)
`))
