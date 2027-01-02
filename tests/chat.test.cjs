const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')
const source=file=>readFileSync(__dirname+'/../'+file,'utf8')
const {chatLine}=vm.runInNewContext(source('flow.js').split('function persist')[0]+source('chat.js')+'\n;({chatLine})',{storyStorage:{}})

test('Lumen dialogue tags separate emotion, action and spoken text',()=>{
 const html=chatLine('*화면이 켜졌다.*\n협회 안내｜미소｜안녕하세요.')
 assert.match(html,/<em>화면이 켜졌다.<\/em><br><small>미소<\/small> 안녕하세요./)
 assert.ok(chatLine('현재 시각: 08:30').includes('현재 시각: 08:30'))
})
test('user input cannot impersonate a speaker or inject markup',()=>{
 const mine=chatLine('협회 안내|웃음|*손을 든다*<img src=x>',true)
 assert.match(mine,/협회 안내\|웃음\|<em>손을 든다<\/em>&lt;img/)
 assert.ok(!chatLine('협회 안내|<img>|<script>').includes('<img'))
})

test('hub and date share ally history, but location and memory reflect each interaction',async()=>{
 const state={name:'민',world:'서울',place:3,arm:0,chats:{}},events=[]
 const ally={id:'a',name:'백하린'}
 const chat=vm.runInNewContext(source('rapport.js')+source('chat.js')+'\nchat',{
  state,storyStorage:{},hubScenes:[[],[],[],["cafe","안녕"]],career:{fatigue:0},places:['협회','게이트','전망대','카페'],arms:[['검']],
  esc:String,allyStatus:()=>'',growth:()=>({news:[]}),persist(){},refreshRelations(){},
  rememberTalk:(c,context,place)=>events.push([c.id,context,place])
 })
 const hub=chat('동행',ally,api=>api)
 await hub.send('사진 한 장 찍을까?')
 assert.match(hub.log[0][1],/같이 찍자/)
 state.place=2
 const date=chat('데이트',ally,api=>api)
 assert.equal(date.log,hub.log)
 await date.send('안녕')
 assert.equal(hub.log.length,2)
 assert.deepEqual(events,[['a','동행','카페'],['a','데이트','전망대']])
 assert.equal(chat('단말',null,api=>api).log.length,0)
})

test('scene playback separates dialogue, narration and player lines and starts at the latest reply',()=>{
 const src=source('immersive.js')
 const {sceneFrames,latestFrame}=vm.runInNewContext(source('chat.js')+src.slice(src.indexOf('function sceneFrames'),src.indexOf('function setupDrama'))+';({sceneFrames,latestFrame})')
 const frames=sceneFrames([['A','이전 대화'],['나: 다음은?', '*고개를 든다.*\n하린|미소|기다렸어.\n하린: 여기야.']], '하린','헌터')
 assert.equal(frames[2].text,'나: 다음은?')
 assert.equal(frames[3].narration,true)
 assert.equal(frames[4].emotion,'미소')
 assert.equal(frames[5].text,'여기야.')
 assert.equal(latestFrame(frames),3)
})
