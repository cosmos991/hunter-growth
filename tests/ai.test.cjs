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
test('catalog follows Gemini and Claude cursors, preserves all models and deduplicates',async t=>{
 for(const provider of ['gemini','claude','openai']){
  let count=0
  t.mock.method(global,'fetch',async url=>{
   count++
   const query=new URL(url).searchParams
   if(provider==='gemini'){
    if(count===1)return Response.json({models:[{name:'models/embedding'}],nextPageToken:'abc+/='})
    assert.equal(query.get('pageToken'),'abc+/=')
    return Response.json({models:[{name:'models/new-pro',supportedGenerationMethods:['generateContent']}]})
   }
   if(provider==='claude'&&count===1)return Response.json({data:[{id:'new-pro'}],last_id:'new-pro',has_more:true})
   if(provider==='claude')assert.equal(query.get('after_id'),'new-pro')
   return Response.json({data:[{id:'new-pro'},{id:'image-sample'}]})
  })
  const {body}=await call({action:'models',provider,key})
  assert.equal(count,provider==='openai'?1:2)
  assert.deepEqual(body.models,['new-pro'])
  assert.equal(body.all.length,2)
  assert.equal(body.partial,false)
  t.mock.restoreAll()
 }
})
test('catalog marks incomplete results when another page fails',async t=>{
 let count=0
 t.mock.method(global,'fetch',async()=>++count===1?Response.json({models:[{name:'models/first',supportedGenerationMethods:['generateContent']}],nextPageToken:'next'}):new Response(null,{status:429}))
 const {body}=await call({action:'models',provider:'gemini',key})
 assert.equal(body.partial,true)
 assert.deepEqual(body.models,['first'])
})
test('OpenAI Responses models return assistant text and usage',async t=>{
 t.mock.method(global,'fetch',async (url,init)=>{
  assert.equal(url,'https://api.openai.com/v1/responses')
  assert.equal(JSON.parse(init.body).store,false)
  return Response.json({output:[{type:'reasoning'},{content:[{type:'output_text',text:'안녕'}]}],usage:{input_tokens:5,output_tokens:9,total_tokens:14}})
 })
 const {body}=await call({action:'chat',provider:'openai',model:'gpt-5-pro',key})
 assert.equal(body.text,'안녕')
 assert.deepEqual(body.usage,{input:5,output:9,total:14})
})
test('appearance edit submits the current character and records image usage',async t=>{
 const image='/9j/AAAA'
 for(const provider of ['openai','gemini']){
  t.mock.method(global,'fetch',async(url,init)=>{
   if(provider==='openai'){
    assert.equal(url,'https://api.openai.com/v1/images/edits')
    assert.equal(init.body.get('image').type,'image/jpeg')
    assert.match(init.body.get('prompt'),/companion/)
    return Response.json({data:[{b64_json:image}],usage:{input_tokens:10,output_tokens:100,total_tokens:110}})
   }
   const parts=JSON.parse(init.body).contents[0].parts
   assert.equal(parts[0].inlineData.data,image)
   assert.match(parts[1].text,/companion/)
   return Response.json({candidates:[{content:{parts:[{inlineData:{data:image}}]}}],usageMetadata:{promptTokenCount:10,totalTokenCount:110}})
  })
  const {body}=await call({action:'appearance',provider,model:'example-image',key,reference:image,companion:true})
  assert.equal(body.image,image)
  assert.equal(body.usage.total,110)
  t.mock.restoreAll()
 }
})
test('relationship classification needs evidence in the player message and cannot set arbitrary points',async t=>{
 const q='오늘 받은 생존자 편지 얘기 들려줄래?'
 let reaction='warmth',evidence='생존자 편지'
 t.mock.method(global,'fetch',async(url,init)=>{
  const request=JSON.parse(init.body)
  assert.equal(request.response_format.type,'json_object')
  return Response.json({choices:[{message:{content:JSON.stringify({text:'하린|미소|그럼요.',reaction,evidence})}}]})
 })
 const send=async()=>(await call({provider:'openai',model:'test-model',action:'chat',key,partner:true,input:JSON.stringify({q})})).body
 assert.equal((await send()).reaction,'warmth')
 evidence='함께한 대피'
 assert.equal((await send()).reaction,'neutral')
 evidence=q;reaction='trust+99'
 assert.equal((await send()).reaction,'neutral')
})
