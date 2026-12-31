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
