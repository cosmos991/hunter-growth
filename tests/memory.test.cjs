const assert=require('node:assert/strict')
const test=require('node:test')
const fs=require('node:fs')
const vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../memory.js','utf8')
function run(script){vm.runInNewContext(source+'\n'+script,{assert,career:{day:1},esc:String})}
test('old friendship survives migration and chat bonuses are once per day per ally',()=>run(`
 const a={bond:6},b={bond:0}
 assert.equal(relation(a),'친구')
 for(const kind of ['단말','만남','데이트','데이트'])rememberTalk(a,kind,'전망대')
 assert.equal(a.bond,9)
 assert.equal(journal(a).dates,1)
 rememberTalk(b,'만남','전망대')
 assert.equal(b.bond,1)
 career.day++
 rememberTalk(a,'단말','협회')
 assert.equal(a.bond,10)
`))
test('trust grows only on clears and romance stays optional',()=>run(`
 const a={bond:0}
 rememberGate(a,'북문',false)
 assert.equal(journal(a).trust,0)
 for(let i=0;i<3;i++)rememberGate(a,'북문',true)
 assert.equal(journal(a).clears,3)
 assert.equal(relation(a),'믿음직한 전우')
 a.bond=15
 assert.equal(relation(a),'소중한 사이')
 journal(a).dating=true
 assert.equal(relation(a),'연인')
`))
test('notes survive event rollover, stay isolated and recall relevant older events',()=>run(`
 const a={name:'서진'},b={name:'서진'}
 journal(a).notes.push({text:'내일 등산'})
 rememberGate(a,'호수',true)
 for(let i=0;i<10;i++)remember(a,'휴식','카페에서 휴식',3)
 assert.ok(memoryContext(a,'호수 기억나?').memories[0].includes('호수'))
 for(let i=0;i<50;i++)remember(a,'휴식','카페에서 휴식',3)
 assert.equal(journal(a).events.length,40)
 assert.match(recall(a),/내일 등산/)
 assert.equal(memoryContext(b,'').notes.length,0)
`))
