const providers={
 gemini:['Gemini','gemini-3.5-flash','gemini-3.1-pro-preview','https://aistudio.google.com/apikey'],
 openai:['OpenAI','gpt-4.1-mini','gpt-4.1','https://platform.openai.com/api-keys'],
 claude:['Claude','claude-haiku-4-5','claude-sonnet-4-6','https://console.anthropic.com/settings/keys']
}
const prefs=JSON.parse(localStorage.riftAI||'null')||{provider:'gemini',models:{},use:{missions:0,chat:0,world:1,event:1}}
prefs.use.companion??=0
const roles={companion:'동료 생성',missions:'임무 생성',chat:'대화',world:'세계관',event:'인트로'}
const aiErrors={missing:'API 키를 먼저 저장해 주세요.',invalid:'키 또는 모델 설정을 확인하세요.',denied:'API 사용 권한을 확인하세요.',key:'API 키를 확인하세요.',model:'모델 ID 또는 이용 권한을 확인하세요.',quota:'사용 한도나 요청 빈도를 확인하세요.',config:'서버 설정을 확인하세요.',generation:'응답을 받지 못했어요. 다시 시도하세요.'}
const modelPair=p=>prefs.models[p]||providers[p].slice(1,3)
async function aiCall(action,provider,params={}){
 let result,ok=false
 try{
  const response=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,provider,...params}),signal:AbortSignal.timeout(29000)})
  result=await response.json()
  ok=response.ok
  if(!response.ok)throw Error(aiErrors[result.error]||'AI 연결 실패')
  return result
 }finally{
  if((Object.hasOwn(roles,action)||action==='test')&&(!result||Object.hasOwn(result,'usage')||ok)){
   recordUsage(action,provider,params.model,ok,result?.usage)
  }
 }
}
function askAI(action,params){
 const p=prefs.provider
 return aiCall(action,p,{...params,model:modelPair(p)[prefs.use[action]]})
}
function aiSettings(){
 show(`<section class="ai"><div class="row"><h3>AI 설정</h3><button id="usageLink" onclick="usagePanel()">사용량 기록 〉</button></div>
 <label>제공자<select id="vendor">${Object.keys(providers).map(p=>`<option value="${p}" ${p===prefs.provider?'selected':''}>${providers[p][0]}</option>`).join('')}</select></label>
 <label>API 키<a id="issue" target="_blank" rel="noopener noreferrer">키 발급 ↗</a>
 <input id="credential" type="password" autocomplete="off" maxlength="768" placeholder="API 키 입력"></label>
 <button id="catalog">사용 가능한 모델 불러오기</button><datalist id="models"></datalist><div class="modelrow">${['기본','고급'].map((title,i)=>`<label>${title} 모델 ID<input id="model${i}" list="models" spellcheck="false" maxlength="90"></label>`).join('')}</div>
 <div class="routes">${Object.entries(roles).map(([role,title])=>`<label>${title}<select data-role="${role}"><option value="0">기본</option><option value="1" ${prefs.use[role]?'selected':''}>고급</option></select></label>`).join('')}</div>
 <label class="remember"><input id="keepAI" type="checkbox"> 이 기기에서 장기 보관</label>
 <small>모든 이야기가 이 브라우저의 암호화된 키를 공유해요. 기본 30일, 장기 보관은 1년이며 저장된 키 사용 시 갱신돼요. 공용 기기에서는 장기 보관을 피하세요. 연결 테스트는 기본·고급 모델을 각각 호출하며 API 요금이 발생할 수 있어요.</small>
 <output role="status" id="feedback"></output>
 <div class="pair"><button id="probe">연결 테스트</button><button class="on" id="applyAI">설정 저장</button></div>
 <button id="forget">이 제공자의 키 삭제</button></section>`)
 const root=modal.querySelector('.ai'),el=id=>root.querySelector('#'+id)
 const vendor=el('vendor'),key=el('credential'),status=el('feedback')
 const models=[el('model0'),el('model1')]
 const msg=s=>status.textContent=s
 function saved(ok){key.placeholder=ok?'저장됨 · 변경할 때만 입력':'API 키 입력';el('forget').disabled=!ok}
 async function load(){
  const p=vendor.value
  el('keepAI').checked=false;key.value='';el('models').replaceChildren();saved(false);msg('')
  el('issue').href=providers[p][3]
  models.forEach((v,i)=>v.value=modelPair(p)[i])
  try{const r=await aiCall('status',p);if(vendor.value===p){saved(r.saved);el('keepAI').checked=!!r.keep}}
  catch{if(vendor.value===p)msg('서버 연결을 확인해 주세요.')}
 }
 vendor.onchange=load;load()
 async function run(action){
  const p=vendor.value,ids=models.map(v=>v.value.trim()),params=key.value.trim()?{key:key.value.trim()}:{}
  if(['test','save'].includes(action)&&ids.some(id=>!/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,89}$/.test(id)))return msg('모델 ID를 확인해 주세요.')
  const fields=root.querySelectorAll('button,input,select')
  fields.forEach(v=>v.disabled=true)
  let connected=key.placeholder.startsWith('저장됨')
  try{
   if(action==='models'){
    msg('모델 조회 중…')
    const result=await aiCall(action,p,params)
    el('models').replaceChildren(...result.models.map(id=>new Option(id,id)))
    msg(result.models.length?'모델 ID 입력란을 비우면 목록에서 선택할 수 있어요.':'모델 목록이 비어 있어요.')
   }else if(action==='test'){
    for(const [i,model] of [...new Set(ids)].entries()){
     msg((i?'고급':'기본')+' 모델 테스트 중…')
     try{await aiCall(action,p,{...params,model})}
     catch(err){return msg((i?'고급':'기본')+' 모델 · '+(Object.values(aiErrors).includes(err.message)?err.message:'연결 실패'))}
    }
    msg('연결 성공 · 적용하려면 설정을 저장하세요.')
   }else{
    msg('처리 중…')
    connected=(await aiCall(action,p,action==='save'?{...params,keep:el('keepAI').checked}:{})).saved
    key.value=''
    if(action==='save'){
     prefs.provider=p;prefs.models[p]=ids
     root.querySelectorAll('[data-role]').forEach(s=>prefs.use[s.dataset.role]=Number(s.value))
     localStorage.riftAI=JSON.stringify(prefs)
     msg(providers[p][0]+' 설정 저장 완료')
    }else msg('키를 삭제했어요.')
   }
  }catch(err){msg((Object.values(aiErrors).includes(err.message)?err.message:'')||'연결 실패 · 다시 시도하세요.')}
  finally{fields.forEach(v=>v.disabled=false);saved(connected)}
 }
 el('catalog').onclick=()=>run('models')
 el('probe').onclick=()=>run('test')
 el('applyAI').onclick=()=>run('save')
 el('forget').onclick=()=>run('delete')
 modal.addEventListener('close',()=>{key.value=''},{once:true})
 modal.scrollTop=0
}
async function draftAI(action,button){
 const target=action==='world'?flow.querySelector('textarea'):flow.querySelector('#prose')
 const prompt=action==='world'?{city:state.city,world:state.world}:{city:state.city,world:state.world,name:state.name,bio:state.bio,weapon:arms[state.arm][0]}
 const original=button.textContent
 button.disabled=true;button.textContent='작성 중…'
 try{
  const data=await askAI(action,{input:JSON.stringify(prompt)})
  if(!button.isConnected)return
  show('<h3>AI 초안</h3><p>'+esc(data.text)+'</p><button class="on" id="useDraft">초안 적용</button>')
  document.getElementById('useDraft').onclick=()=>{
   if(action==='world'){target.value=data.text;target.form.oninput()}
   else{target.textContent=data.text;state.prose=data.text;persist()}
   modal.close()
  }
 }catch(err){if(button.isConnected)show('<p>'+esc(err.message)+'</p><button onclick="aiSettings()">AI 설정</button>')}
 finally{button.disabled=false;button.textContent=original}
}

const usageLabels={...roles,test:'연결 테스트'}
let usageWriteFailed=false
function usageHistory(){
 try{
  const rows=JSON.parse(localStorage.riftUsage||'[]')
  return Array.isArray(rows)?rows:[]
 }catch{return []}
}
function recordUsage(action,provider,model,ok,usage){
 // Never persist credentials, prompts or generated content here.
 const counts=usage?{input:usage.input,output:usage.output,total:usage.total}:null
 const entry={at:Date.now(),action,provider,model,ok,counts}
 try{
  localStorage.riftUsage=JSON.stringify([entry,...usageHistory().slice(0,999)])
 }catch{usageWriteFailed=true}
 document.getElementById('usagePanel')?.dispatchEvent(new Event('refresh'))
}
function usagePanel(){
 const panel=document.createElement('dialog')
 panel.id='usagePanel'
 panel.setAttribute('aria-label','AI 사용량 기록')
 panel.innerHTML=`<div class="row"><h3>AI 사용량 기록</h3><button aria-label="사용량 닫기">닫기</button></div>
 <div class="ranges"><button data-days="1">오늘</button><button data-days="7">최근 7일</button><button data-days="0">전체</button></div>
 <div id="usageData"></div>
 <small>이 브라우저의 최근 1,000건만 보관해요. 제공자가 알려 준 토큰 기준이며 실제 청구액은 제공자에서 확인해 주세요.</small>`
 document.body.append(panel)
 panel.onclose=()=>panel.remove()
 panel.querySelector('button').onclick=()=>panel.close()
 let days=1,limit=15
 const fmt=n=>n.toLocaleString('ko-KR')
 function draw(){
  const start=new Date()
  start.setHours(0,0,0,0)
  start.setDate(start.getDate()-days+1)
  panel.querySelectorAll('[data-days]').forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.days)===days))
  const rows=usageHistory().filter(row=>!days||row.at>=+start)
  const known=rows.filter(row=>row.counts)
  const sum=(group,key='total')=>group.reduce((n,row)=>n+(row.counts?.[key]??0),0)
  const failed=rows.filter(row=>!row.ok).length
  const total=sum(rows)
  const tokens=group=>group.some(r=>r.counts)?fmt(sum(group))+' 토큰':'미확인'
  const stats=Object.entries(usageLabels).map(([id,title])=>{
   const group=rows.filter(row=>row.action===id)
   if(!group.length)return ''
   return `<div class="meter"><div class="row"><span>${title} · ${group.length}회</span><b>${tokens(group)}</b></div><div><i style="width:${100*sum(group)/(total||1)}%"></i></div></div>`
  }).join('')
  const details=rows.slice(0,limit).map(row=>{
   const date=new Date(row.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
   return `<article><div class="row"><b>${esc(usageLabels[row.action])} ${row.ok?'':'<em>실패</em>'}</b><small>${date}</small></div>
   <small>${esc(providers[row.provider]?.[0])} · ${esc(row.model)}</small>
   <div>${row.counts?'입력 '+fmt(row.counts.input)+' · 출력 '+fmt(row.counts.output):'토큰 미확인'}</div></article>`
  }).join('')
  panel.querySelector('#usageData').innerHTML=`
   ${usageWriteFailed?'<p>일부 기록을 저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.</p>':''}
   <section><small>확인된 토큰 합계</small><strong>${known.length||!rows.length?fmt(total):'—'}</strong>
   ${known.length?'<div>입력 '+fmt(sum(rows,'input'))+'　출력 '+fmt(sum(rows,'output'))+'</div>':''}
   <small>요청 ${rows.length}회 · 실패 ${failed}회 · 토큰 미확인 ${rows.length-known.length}회</small></section>
   ${rows.length?'<h4>용도별 사용량</h4>'+stats+'<h4>요청 기록</h4>'+details:'<p>이 기간에 기록된 AI 요청이 없어요.</p>'}
   ${rows.length>limit?'<button id="moreUsage">이전 기록 더 보기</button>':''}`
  const more=panel.querySelector('#moreUsage')
  if(more)more.onclick=()=>{limit+=15;draw()}
 }
 panel.querySelectorAll('[data-days]').forEach(btn=>btn.onclick=()=>{days=Number(btn.dataset.days);limit=15;draw()})
 panel.addEventListener('refresh',draw)
 draw();panel.showModal()
}
