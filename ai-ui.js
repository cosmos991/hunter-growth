const providers={
 gemini:['Gemini','gemini-3.5-flash','gemini-3.1-pro-preview','https://aistudio.google.com/apikey'],
 openai:['OpenAI','gpt-4.1-mini','gpt-4.1','https://platform.openai.com/api-keys'],
 claude:['Claude','claude-haiku-4-5','claude-sonnet-4-6','https://console.anthropic.com/settings/keys']
}
const prefs=JSON.parse(localStorage.riftAI||'null')||{provider:'gemini',models:{},use:{missions:0,chat:0,world:1,event:1}}
const roles={missions:'임무 생성',chat:'단말 대화',world:'세계관',event:'인트로'}
const aiErrors={missing:'API 키를 먼저 저장해 주세요.',invalid:'키 또는 모델 설정을 확인하세요.',denied:'API 사용 권한을 확인하세요.',key:'API 키를 확인하세요.',model:'모델 ID 또는 이용 권한을 확인하세요.',quota:'사용 한도나 요청 빈도를 확인하세요.',config:'서버 설정을 확인하세요.',generation:'응답을 받지 못했어요. 다시 시도하세요.'}
const modelPair=p=>prefs.models[p]||providers[p].slice(1,3)
async function aiCall(action,provider,params={}){
 const response=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,provider,...params}),signal:AbortSignal.timeout(29000)})
 const result=await response.json()
 if(!response.ok)throw Error(aiErrors[result.error]||'AI 연결 실패')
 return result
}
function askAI(action,params){
 const p=prefs.provider
 return aiCall(action,p,{...params,model:modelPair(p)[prefs.use[action]]})
}
function aiSettings(){
 show(`<section class="ai"><h3>AI 설정</h3>
 <label>제공자<select id="vendor">${Object.keys(providers).map(p=>`<option value="${p}" ${p===prefs.provider?'selected':''}>${providers[p][0]}</option>`).join('')}</select></label>
 <label>API 키<a id="issue" target="_blank" rel="noopener noreferrer">키 발급 ↗</a>
 <input id="credential" type="password" autocomplete="off" maxlength="768" placeholder="API 키 입력"></label>
 <button id="catalog">사용 가능한 모델 불러오기</button><datalist id="models"></datalist><div class="modelrow">${['기본','고급'].map((title,i)=>`<label>${title} 모델 ID<input id="model${i}" list="models" spellcheck="false" maxlength="90"></label>`).join('')}</div>
 <div class="routes">${Object.entries(roles).map(([role,title])=>`<label>${title}<select data-role="${role}"><option value="0">기본</option><option value="1" ${prefs.use[role]?'selected':''}>고급</option></select></label>`).join('')}</div>
 <small>키는 이 기기의 암호화된 쿠키에 30일간 보관돼요. 연결 테스트는 기본·고급 모델을 각각 호출하며 API 요금이 발생할 수 있어요.</small>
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
  key.value='';el('models').replaceChildren();saved(false);msg('')
  el('issue').href=providers[p][3]
  models.forEach((v,i)=>v.value=modelPair(p)[i])
  try{const r=await aiCall('status',p);if(vendor.value===p)saved(r.saved)}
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
    connected=(await aiCall(action,p,action==='save'?params:{})).saved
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
