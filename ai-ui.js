const providers={
 gemini:['Gemini','gemini-3.5-flash','gemini-3.1-pro-preview','https://aistudio.google.com/apikey'],
 openai:['OpenAI','gpt-4.1-mini','gpt-4.1','https://platform.openai.com/api-keys'],
 claude:['Claude','claude-haiku-4-5','claude-sonnet-4-6','https://console.anthropic.com/settings/keys']
}
const prefs=JSON.parse(localStorage.riftAI||'null')||{provider:'gemini',models:{},use:{missions:0,chat:0,world:1,event:1}}
prefs.use.companion??=0
prefs.overrides??={}
const roles={companion:'동료 생성',missions:'임무 생성',chat:'대화',world:'세계관',event:'인트로'}
const aiErrors={image:'이미지 응답이 없거나 너무 커요. 이미지 편집 모델을 확인해 주세요.',missing:'API 키를 먼저 저장해 주세요.',invalid:'키 또는 모델 설정을 확인하세요.',denied:'API 사용 권한을 확인하세요.',key:'API 키를 확인하세요.',model:'모델 ID 또는 이용 권한을 확인하세요.',quota:'사용 한도나 요청 빈도를 확인하세요.',config:'서버 설정을 확인하세요.',generation:'응답을 받지 못했어요. 다시 시도하세요.'}
const modelPair=p=>prefs.models[p]||providers[p].slice(1,3)
async function aiCall(action,provider,params={}){
 if(devMode)throw Error('개발자 모드에서는 외부 AI 호출이 꺼져 있어요.')
 let result,ok=false
 try{
  const response=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,provider,...params}),signal:AbortSignal.timeout(action==='appearance'?120000:29000)})
  result=await response.json()
  ok=response.ok
  if(!response.ok)throw Error(aiErrors[result.error]||'AI 연결 실패')
  return result
 }finally{
  if((Object.hasOwn(roles,action)||action==='appearance'||action==='test')&&(!result||Object.hasOwn(result,'usage')||ok)){
   recordUsage(action,provider,params.model,ok,result?.usage)
  }
 }
}
function askAI(action,params){
 const p=prefs.provider
 return aiCall(action,p,{...params,model:prefs.overrides[p]?.[action]||modelPair(p)[prefs.use[action]]})
}
function aiSettings(){
 if(devMode)return show('<h3>개발자 모드</h3>AI 설정 변경과 외부 API 호출은 일반 모드에서 이용할 수 있어요.')
 show(`<section class="ai"><div class="row"><h3>AI 설정</h3><button id="usageLink" onclick="usagePanel()">사용량 기록 〉</button></div>
 <label>제공자<select id="vendor">${Object.keys(providers).map(p=>`<option value="${p}" ${p===prefs.provider?'selected':''}>${providers[p][0]}</option>`).join('')}</select></label>
 <label>API 키<a id="issue" target="_blank" rel="noopener noreferrer">키 발급 ↗</a>
 <input id="credential" type="password" autocomplete="off" maxlength="768" placeholder="API 키 입력"></label>
 <button id="catalog">사용 가능한 모델 불러오기</button>
 <output id="catalogInfo" role="status"></output><button id="refreshModels" hidden>목록 새로고침</button>
 <div class="modelrow">${['기본','고급'].map((title,i)=>`<label>${title} 모델 ID<input id="model${i}" autocapitalize="none" spellcheck="false" maxlength="200"></label>`).join('')}</div>
 <small>목록에서 선택하거나 모델 ID를 직접 입력하세요. 고급 모델은 요금이 더 높을 수 있어요.</small>
 <div class="routes">${Object.entries(roles).map(([role,title])=>`<div><label>${title}<select data-role="${role}"><option value="0">기본</option><option value="1">고급</option><option value="2">직접 지정</option></select></label>
 <input hidden id="custom-${role}" aria-label="${title} 모델 ID" placeholder="모델 ID" autocapitalize="none" spellcheck="false" maxlength="200"></div>`).join('')}</div>
 <label class="remember"><input id="keepAI" type="checkbox"> 이 기기에서 장기 보관</label>
 <small>모든 이야기가 이 브라우저의 암호화된 키를 공유해요. 기본 30일, 장기 보관은 1년이며 저장된 키 사용 시 갱신돼요. 공용 기기에서는 장기 보관을 피하세요. 연결 테스트는 기본·고급·직접 지정한 모델을 중복 없이 각각 호출하며 API 요금이 발생할 수 있어요.</small>
 <output role="status" id="feedback"></output>
 <div class="pair"><button id="probe">연결 테스트</button><button class="on" id="applyAI">설정 저장</button></div>
 <button id="forget">이 제공자의 키 삭제</button></section>`)
 const root=modal.querySelector('.ai'),el=id=>root.querySelector('#'+id)
 const vendor=el('vendor'),key=el('credential'),status=el('feedback')
 const models=[el('model0'),el('model1')]
 const routes=[...root.querySelectorAll('[data-role]')]
 const custom=s=>el('custom-'+s.dataset.role)
 const tier=s=>prefs.use[s.dataset.role]===1?1:0
 let catalog
 function updateRoute(s){
  custom(s).hidden=s.value!=='2'
  if(!custom(s).hidden&&!custom(s).value)custom(s).value=models[tier(s)].value
 }
 routes.forEach(s=>s.onchange=()=>updateRoute(s))
 function showCatalog(){
  const panel=document.createElement('dialog')
  panel.id='modelPicker'
  panel.setAttribute('aria-label','모델 선택')
  panel.innerHTML=`<div class="row"><h3>${providers[vendor.value][0]} 모델</h3><button>닫기</button></div>
   <label>적용할 곳<select id="targetModel">${['기본 모델','고급 모델',...Object.values(roles)].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select></label>
   <input type="search" aria-label="모델 검색" placeholder="모델 검색 · Pro, Opus, GPT…" autocapitalize="none">
   <div class="pair"><button data-list="models">텍스트 후보</button><button data-list="all">전체 목록</button></div>
   <small role="status"></small><div class="results"></div>
   <small>목록에 있어도 모델별 권한과 API 지원 범위가 달라요. 이미지·음성 전용 모델은 게임에서 사용할 수 없어요.</small>`
  const get=s=>panel.querySelector(s)
  const search=get('input'),target=get('select'),results=get('.results')
  target.value='1'
  let mode=catalog.models.length?'models':'all'
  function draw(){
   const i=Number(target.value)
   const current=i<2?models[i].value:routes[i-2].value==='2'?custom(routes[i-2]).value:models[Number(routes[i-2].value)].value
   const list=(catalog[mode]||catalog.models).filter(id=>id.toLowerCase().includes(search.value.trim().toLowerCase()))
   get('[role=status]').textContent=(catalog.partial?'일부만 조회됨 · ':'')+list.length+'개 · 선택 후 설정을 저장하세요.'
   panel.querySelectorAll('[data-list]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.list===mode))
   results.replaceChildren(...list.map(id=>{
    const btn=document.createElement('button')
    btn.textContent=id
    btn.setAttribute('aria-pressed',id===current)
    btn.onclick=()=>{
     if(i<2)models[i].value=id
     else{
      const route=routes[i-2]
      route.value='2';custom(route).value=id;updateRoute(route)
     }
     panel.close()
     el('catalogInfo').textContent=target.selectedOptions[0].textContent+' · '+id+' 선택됨. 설정 저장을 눌러 주세요.'
    }
    return btn
   }))
   results.scrollTop=0
  }
  get('button').onclick=()=>panel.close()
  panel.onclose=()=>panel.remove()
  panel.querySelectorAll('[data-list]').forEach(btn=>btn.onclick=()=>{mode=btn.dataset.list;draw()})
  search.oninput=target.onchange=draw
  document.body.append(panel);draw();panel.showModal()
 }
 const msg=s=>status.textContent=s
 function saved(ok){key.placeholder=ok?'저장됨 · 변경할 때만 입력':'API 키 입력';el('forget').disabled=!ok}
 async function load(){
  const p=vendor.value
  el('keepAI').checked=false;key.value='';resetCatalog();saved(false);msg('')
  el('issue').href=providers[p][3]
  models.forEach((v,i)=>v.value=modelPair(p)[i])
  for(const s of routes){
   custom(s).value=prefs.overrides[p]?.[s.dataset.role]||''
   s.value=custom(s).value?'2':String(tier(s));updateRoute(s)
  }
  try{const r=await aiCall('status',p);if(vendor.value===p){saved(r.saved);el('keepAI').checked=!!r.keep}}
  catch{if(vendor.value===p)msg('서버 연결을 확인해 주세요.')}
 }
 vendor.onchange=load;load()
 async function run(action){
  const p=vendor.value,ids=models.map(v=>v.value.trim()),params=key.value.trim()?{key:key.value.trim()}:{}
  const overrides=Object.fromEntries(routes.filter(s=>s.value==='2').map(s=>[s.dataset.role,custom(s).value.trim()]))
  const selected=[...new Set([...ids,...Object.values(overrides)])]
  if(['test','save'].includes(action)&&selected.some(id=>!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{1,199}$/.test(id)))return msg('모델 ID를 확인해 주세요.')
  const fields=root.querySelectorAll('button,input,select')
  fields.forEach(v=>v.disabled=true)
  let connected=key.placeholder.startsWith('저장됨')
  try{
   if(action==='models'){
    el('catalogInfo').textContent='모델 조회 중…'
    catalog=await aiCall(action,p,params)
    if(!root.isConnected||!modal.open)return
    el('catalogInfo').textContent=(catalog.partial?'일부만 조회됨 · ':'')+(catalog.all||catalog.models).length+'개 조회'
    el('catalog').textContent='모델 목록 열기';el('refreshModels').hidden=false
    showCatalog()
   }else if(action==='test'){
    const checks=[]
    for(const model of selected){
     if(!root.isConnected||!modal.open)return
     msg(model+' 테스트 중…')
     try{await aiCall(action,p,{...params,model});checks.push(model+' · 연결 성공')}
     catch(err){checks.push(model+' · '+(Object.values(aiErrors).includes(err.message)?err.message:'연결 실패'))}
    }
    msg(checks.join('\n')+'\n적용하려면 설정을 저장하세요.')
   }else{
    msg('처리 중…')
    connected=(await aiCall(action,p,action==='save'?{...params,keep:el('keepAI').checked}:{})).saved
    key.value=''
    if(action==='save'){
     prefs.provider=p;prefs.models[p]=ids
     prefs.overrides[p]=overrides
     routes.forEach(s=>{if(s.value!=='2')prefs.use[s.dataset.role]=Number(s.value)})
     localStorage.riftAI=JSON.stringify(prefs)
     msg(providers[p][0]+' 설정 저장 완료')
    }else{resetCatalog();msg('키를 삭제했어요.')}
   }
  }catch(err){if(action==='models')el('catalogInfo').textContent=err.message;msg((Object.values(aiErrors).includes(err.message)?err.message:'')||'연결 실패 · 다시 시도하세요.')}
  finally{fields.forEach(v=>v.disabled=false);saved(connected)}
 }
 function resetCatalog(){
  catalog=null;el('refreshModels').hidden=true;el('catalog').textContent='사용 가능한 모델 불러오기';el('catalogInfo').textContent=''
 }
 el('refreshModels').onclick=()=>run('models')
 key.oninput=resetCatalog
 el('catalog').onclick=()=>catalog?showCatalog():run('models')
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

const usageLabels={...roles,appearance:"외형 변경",test:'연결 테스트'}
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
