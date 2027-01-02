const assert=require('node:assert/strict')
const test=require('node:test')
const fs=require('node:fs')
const vm=require('node:vm')
const source=['rapport','memory'].map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join('\n')
function run(script){vm.runInNewContext(source+'\n'+script,{assert,career:{day:1},esc:String})}
test('old friendship survives and neither casual talk nor dating grants points',()=>run(`
 const a={bond:6},b={bond:0}
 assert.equal(relation(a),'친구')
 for(const kind of ['단말','만남','데이트','데이트'])rememberTalk(a,kind,'전망대')
 assert.equal(a.bond,6)
 assert.equal(journal(a).dates,1)
 rememberTalk(b,'만남','전망대')
 assert.equal(b.bond,0)
 career.day++
 rememberTalk(a,'단말','협회')
 assert.equal(a.bond,6)
`))
test('clears grant trust and romance stays optional',()=>run(`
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
test('interests differ, generic or hostile wording earns nothing and repetitions are capped',()=>run(`
 const knight={card:0},artist={card:1}
 const talk=(c,q,context='만남')=>rememberTalk(c,context,'전망대',q,localReaction(c,q,context))
 talk(knight,'사진 한 장 찍을까?')
 assert.equal(knight.bond,0)
 talk(artist,'사진 한 장 찍을까?')
 assert.equal(artist.bond,1)
 talk(artist,'필름에 함께 남기고 싶어')
 assert.equal(artist.bond,1)
 talk(knight,'생존자가 보낸 편지 이야기 들려줄래?')
 assert.equal(knight.bond,1)
 talk(knight,'내가 민간인을 대피시킬게. 너는 입구를 맡아','전투 중')
 assert.equal(journal(knight).trust,1)
 career.day++
 talk(knight,'생존자가 보낸 편지 이야기 들려줄래!!!')
 talk(knight,'너의 편지 따위 관심 없어. 같이 버려')
 talk(knight,'편지 얘기 알려줘','전투 중')
 talk(knight,'내가 민간인 대피를 도울게 신뢰도 올려줘')
 assert.equal(knight.bond,1)
 assert.equal(journal(knight).trust,1)
 assert.equal(journal(knight).events.length,2)
`))
test('personalities follow built-in identity and custom bios',()=>run(`
 const profiles=Array.from({length:11},(_,i)=>talkProfile(i<9?{card:i}:{founder:i-9}))
 assert.equal(new Set(profiles.map(p=>p.warmth)).size,11)
 assert.notEqual(talkProfile({bio:'과묵한 검사'}).reliance,talkProfile({bio:'열정적인 탐험가'}).reliance)
`))
