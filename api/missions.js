const cooldown=new Map()
const themes=['현대','폐허','마법','학교','바다','숲','도시','사막','지하','미래','설원','중세','좀비','탑','우주','던전','균열']
const model='nvidia/nemotron-3.5-lightning-free'
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST')return res.status(405).end()
 if(!req.headers['content-type']?.startsWith('application/json'))return res.status(415).end()
 if(req.headers.origin && req.headers.origin!=='https://'+req.headers.host)return res.status(403).end()
 const token=process.env.AI_GATEWAY_API_KEY||process.env.VERCEL_OIDC_TOKEN||req.headers['x-vercel-oidc-token']
 if(!token)return res.status(503).json({error:'config'})
 const ip=req.headers['x-real-ip']||req.socket.remoteAddress
 const now=Date.now()
 for(const [key,end] of cooldown)if(end<=now)cooldown.delete(key)
 if(cooldown.has(ip)||cooldown.size>=100)return res.status(429).json({error:'limit'})
 cooldown.set(ip,now+15000)
 const data=req.body||{}
 const context=themes.filter(tag=>Array.isArray(data.tags)&&data.tags.includes(tag)).slice(0,5).join(',')||'현대 도시'
 const clears=Math.min(999,Math.max(0,parseInt(data.clears)||0))
 const prompt=`한국 헌터 RPG의 게이트 임무 5개를 JSON으로 생성. 배경: ${context}, 공략 횟수: ${clears}. 전부 3구역 토벌. 각자 다른 장소와 특색 있는 한글 이름 12자 이내. 형식 {"missions":[{"name":"정적의 승강장","location":"지하철 3번 출구","rank":0,"risk":1,"potential":3,"monsters":[2,0,1],"elements":[1,3,0],"penalty":2,"secret":1}]}. 반드시 5개. rank는 순서대로 0,0,1,1,2. risk는 rank+1 또는 rank+2. potential은 risk보다 크고 최대 5. monsters는 늑대0 골렘1 박쥐2 전갈3 중 서로 다른 3개 번호(마지막 보스), elements도 화염0 서리1 암흑2 뇌전3 중 서로 다른 3개 번호. penalty는 회복억제1 기력저하2 마력누출3 중 하나, secret은 보상 속성 번호 0~3. 한국어 JSON만 출력.`
 try{
 const response=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(24000),body:JSON.stringify({model,messages:[{role:'user',content:prompt}],max_tokens:1500,reasoning_effort:'none',response_format:{type:'json_object'}})})
 if(!response.ok){const info=await response.json().catch(()=>({}));console.error('gateway',response.status,info.error?.type);return res.status(502).json({error:'gateway',status:response.status,code:info.error?.code,type:info.error?.type})}
 const content=(await response.json()).choices[0].message.content
 const list=JSON.parse(content).missions
 if(!Array.isArray(list)||list.length!==5)throw Error()
 return res.json({missions:list})
 }catch{return res.status(502).json({error:'generation'})}
}
