const test=require('node:test')
const assert=require('node:assert/strict')
const handler=require('../api/ai')
process.env.RIFT_COOKIE_KEY=require('node:crypto').randomBytes(32).toString('hex')
const key='fake-secret-test-1234'
async function call(body,cookies={},origin='https://game.example'){
 const headers={}
 const res={setHeader:(k,v)=>headers[k]=v,status(code){this.code=code;return this},json(obj){this.body=obj}}
 await handler({body,cookies,method:'POST',headers:{host:'game.example',origin,'content-type':'application/json'}},res)
 return {headers,...res}
}
test('separate encrypted credentials and route requests',async t=>{
 for(const provider of ['gemini','claude','openai']){
 const send=(action,payload={},cookie)=>call({provider,model:'test-model',action,...payload},cookie)
 const saved=await send('save',{key})
 const cookie=saved.headers['Set-Cookie']
 assert.match(cookie,/HttpOnly; Secure; SameSite=Strict/)
 assert(!JSON.stringify(saved).includes(key))
 const value=cookie.split(';')[0].split('=')[1]
 const name='__Host-hunter-'+provider
 const cookies={[name]:value}
 assert((await send('status',{},cookies)).body.saved)
 assert(!(await send('status',{},{[name]:'xx'+value})).body.saved)
 assert.equal((await send('test')).code,401)
 t.mock.method(global,'fetch',async(url,init)=>{
 const body=JSON.parse(init.body)
 assert(!url.includes(key))
 assert(Object.values(init.headers).some(v=>v.endsWith(key)))
 const text=JSON.stringify({missions:[1,2,3,4,5]})
 if(provider==='gemini'){assert(body.contents);return Response.json({candidates:[{content:{parts:[{text}]}}]})}
 assert(body.messages)
 return Response.json(provider==='claude'?{content:[{type:'text',text}]}:{choices:[{message:{content:text}}]})
 })
 assert.equal((await send('missions',{},cookies)).body.missions.length,5)
 assert((await send('test',{},cookies)).body.ok)
 assert.match((await send('delete')).headers['Set-Cookie'],/Max-Age=0/)
 t.mock.restoreAll()
 }
 assert.equal((await call({action:'status',provider:'gemini'},{},'https://other.example')).code,403)
})
test('provider token totals include reasoning and cache tokens once, even for invalid mission JSON',async t=>{
 for(const [provider,values] of [
  ['gemini',{usageMetadata:{promptTokenCount:100,candidatesTokenCount:20,thoughtsTokenCount:10,totalTokenCount:130},candidates:[{content:{parts:[{text:'ok'}]}}]}],
  ['openai',{usage:{prompt_tokens:100,completion_tokens:30,total_tokens:130},choices:[{message:{content:'ok'}}]}],
  ['claude',{usage:{input_tokens:70,cache_read_input_tokens:20,cache_creation_input_tokens:10,output_tokens:30},content:[{type:'text',text:'ok'}]}]
 ]){
  t.mock.method(global,'fetch',async()=>Response.json(values))
  for(const action of ['chat','test','world','event','missions']){
   const res=await call({provider,model:'test-model',key,action})
   assert.deepEqual(res.body.usage,{input:100,output:30,total:130})
   if(action==='missions')assert.equal(res.code,502)
  }
  t.mock.restoreAll()
 }
})
test('generation attempts without token metadata stay unknown',async t=>{
 t.mock.method(global,'fetch',async()=>Response.json({choices:[{message:{content:'ok'}}]}))
 const body={provider:'openai',model:'test-model',key,action:'chat'}
 assert.equal((await call(body)).body.usage,null)
 assert.equal((await call({...body,key:undefined})).body.usage,undefined)
})
test('long retention is per provider and can be turned off without retyping the key',async()=>{
 const send=(action,extra,cookies)=>call({provider:'gemini',action,...extra},cookies)
 const saved=await send('save',{key,keep:true})
 assert.match(saved.headers['Set-Cookie'],/Max-Age=31536000/)
 const cookies={'__Host-hunter-gemini':saved.headers['Set-Cookie'].split(';')[0].split('=')[1]}
 assert.equal((await send('status',{},cookies)).body.keep,true)
 const reset=await send('save',{keep:false},cookies)
 assert.match(reset.headers['Set-Cookie'],/Max-Age=2592000/)
})
