const recruits=[
 {name:'윤해솔',role:'빙결 사수',bio:'구조대 출신. 빙결 화살로 적의 발을 묶는다. 걱정이 많아도 농담부터 던진다.'},
 {name:'차이준',role:'결계 검사',bio:'무너진 게이트에서 생환한 검사. 결계의 반동으로 검을 가속한다. 과묵하지만 약속은 꼭 지킨다.'}
]
function partner(){
 return career.contacts.find(c=>c.id&&c.id===career.partner)
}
function allyStatsCard(c){
 const {attack,burst,shield,heal,synergy,next}=supportStats(allyProfile(c))
 return `<div class="classNote">${isBlade(c)?'검사 · 보호 특화':'사수 · 공격 특화'}　합동 Lv.${synergy}${next?' · 다음 신뢰 '+next:' · 최대'}</div>
 <small>공격 ${attack} → 강화 ${burst}　보호 ${shield}　회복 ${heal}</small>`
}
const gallery={scope:'all',context:'동료 관리',filter:'all',sort:'party',scroll:0}
function teamCount(){
 const active=partner()
 return '보유 '+career.contacts.length+'명'+(active?' · 동행 '+active.name:'')
}
function updateTeamBadge(){
 const badge=document.getElementById('teamButton')
 if(!badge)return
 badge.title=teamCount()
 badge.classList.toggle('hasNews',career.contacts.some(c=>c.growth?.unread))
 document.getElementById('summonButton').title='모집권 '+ticketLabel()
}
function founderIndex(c){
 return c?.founder??recruits.findIndex(a=>a.name===c?.name&&c?.card==null)
}
function portraitKey(c,index=c?.card){
 const personal=c?.id&&'ally:'+c.id
 if(personal&&customArt[personal])return personal
 const founder=founderIndex(c)
 const template=founder>=0?'founder:'+founder:index!=null?'card:'+index:null
 return personal&&!customArt[template]?personal:template
}
function companionArt(c,index=c?.card){
 const personal=customArt[portraitKey(c,index)]
 if(personal)return personal.originalId?portraitFiles.get(personal.originalId)?.url:personal
 if(index==null&&c?.id){
  const linked=customPool.findIndex(a=>a.ownerId===c.id)
  if(linked>=0)index=baseCount+linked
 }
 const art=index!=null?customArt[index]:null
 return art?.originalId?portraitFiles.get(art.originalId)?.url:art
}
function portraitMarkup(art){
 if(typeof art==='string'&&art.startsWith('blob:')){
  const entry=[...portraitFiles.values()].find(e=>e.url===art)
  if(entry)return `<span class="cardPortrait userPortrait" style="background-image:url('${art}');--thumb:url('${entry.thumbnail}')"></span>`
 }
 return `<span class="cardPortrait ${art.sprite?'avatarArt':'userPortrait'}" style="background-image:url('${esc(art.sprite||art)}')"></span>`
}
function saveCompanionArt(c,data){
 const previous=companionArt(c)?.sprite
 if(previous&&c.id&&!Object.hasOwn(looks,c.id)){
  storyStorage.riftLooks=JSON.stringify({...looks,[c.id]:previous})
  looks[c.id]=previous
 }
 savePortraitKey(portraitKey(c),data)
}
function savePortraitKey(key,data){
 const old=customArt[key],updated={...customArt}
 if(data)updated[key]=data
 else delete updated[key]
 storyStorage.riftPortraits=JSON.stringify(updated)
 if(data)customArt[key]=data
 else delete customArt[key]
 if(old?.originalId)releasePortrait(old)
}
function teamPortrait(c){
 const picked=companionArt(c)
 if(picked)return portraitMarkup(picked)
 if(c.card!=null)return cardPortrait(c.card)
 const original=founderIndex(c)
 if(original>=0)return `<span class="cardPortrait founder" data-preset="${9+original}" style="background-position:${original*100}% 0"></span>`
 return `<span class="cardPortrait defaultPortrait"><span class="${isBlade(c)?'blade':'bow'}"></span></span>`
}
function galleryIds(){
 const team=career.contacts,active=partner()
 const weight=c=>gallery.sort==='rank'?growth(c).rank*100+growth(c).level:gallery.sort==='bond'?c.bond:Number(c===active)
 return team.flatMap((c,i)=>gallery.filter==='all'||gallery.filter===(isBlade(c)?'blade':'bow')?[i]:[])
 .sort((a,b)=>weight(team[b])-weight(team[a]))
}
function teamTile(i){
 const c=career.contacts[i],g=growth(c),active=c===partner()
 const tag=g.injury===career.day?'부상':g.request===career.day?'지원 요청':active?'동행 중':examReady(g)?'승급 예정':''
 return `<button data-ally="${i}" class="teamTile ${c.rarity||''} ${active?'following':''}" aria-label="${esc(c.name)} · ${allyStatus(c)}${active?' · 동행 중':''}">
 ${teamPortrait(c)}<b class="tileGrade">${c.rarity||(isBlade(c)?'검사':'사수')}</b>
 ${tag?`<span class="tileTag ${g.injury===career.day?'injury':''}">${tag}</span>`:''}
 <span class="tileName">${esc(c.name)}</span>
 <small>${grades[g.rank]}급 · Lv.${g.level}${g.stars?'　★'+g.stars:''}</small></button>`
}
function social(context='동료 관리'){
 gallery.scope=context==='동료 관리'?'all':'owned'
 gallery.context=context;gallery.filter='all';gallery.scroll=0
 renderGallery()
}
function pendingRoster(){
 const entries=[]
 candidates.forEach((c,i)=>{
  if(!cardOwner(i))entries.push({key:'card:'+i,c,image:()=>cardPortrait(i),label:c.disabled?'모집 제외':'특별 모집',card:i})
 })
 recruits.forEach((c,i)=>{
  if(!career.contacts.some(a=>founderIndex(a)===i))entries.push({key:'founder:'+i,c,image:()=>teamPortrait(c),label:'직접 영입',founder:i})
 })
 return entries
}
function rosterEntries(){
 const owned=gallery.scope==='missing'?[]:galleryIds().map(i=>({key:'owned:'+i,i}))
 if(gallery.scope==='owned'||gallery.context!=='동료 관리')return owned
 return owned.concat(pendingRoster().filter(({c})=>gallery.filter==='all'||gallery.filter===(isBlade(c)?'blade':'bow')))
}
function rosterTile(entry){
 const {i,key,c,image,label}=entry
 if(i!=null)return teamTile(i)
 return `<button data-pending="${key}" class="teamTile ${c.rarity||''}">
 ${image()}<b class="tileGrade">${c.rarity||'일반'}</b>
 <span class="tileTag missing">미보유</span>
 <span class="tileName">${esc(c.name)}</span><small>${label}</small></button>`
}
function rosterNav(key){
 const list=rosterEntries(),pos=list.findIndex(a=>a.key===key)
 const step=n=>list[(pos+n+list.length)%list.length].key
 return `<div class="row teamNav"><button onclick="renderGallery()">‹ 목록</button>
 ${list.length>1&&pos>=0?`<span>${pos+1} / ${list.length}</span><button aria-label="이전 동료" onclick="openRoster('${step(-1)}')">‹</button><button aria-label="다음 동료" onclick="openRoster('${step(1)}')">›</button>`:''}</div>`
}
function openRoster(key){
 if(key.startsWith('owned:'))return manageAlly(Number(key.slice(6)))
 const entry=pendingRoster().find(a=>a.key===key)
 if(!entry)return renderGallery()
 const {c,card,founder,label,image}=entry
 show(`<section class="teamDetail ${c.rarity||''}">
 <div class="teamHero">${image()}${rosterNav(key)}
 <div class="teamIdentity"><b>${c.rarity||''}　${esc(c.role)}</b>
 <h3>${esc(c.name)}</h3><small>미보유 · ${label}</small></div></div>
 <div class="teamBody">
 <small class="lockedTeam">영입하면 돌파와 성장, 장비 관리가 열려요.</small>
 <details open><summary>외형과 초상화</summary>
 <small>미리 바꾼 일러스트는 영입한 뒤에도 유지돼요.</small>
 ${portraitInput(key)}</details>
 <p>${esc(c.bio)}</p>
 ${card!=null?`<p>${esc(talent(card))}</p><button class="on" onclick="${c.disabled?'poolMenu()':'recruitDesk()'}">${c.disabled?'모집 명단 관리':'특별 모집으로 · '+cardOdds(c.rarity)}</button>`:
 `<button class="on" onclick="companionSheet(recruits[${founder}])">동료 시트 열기</button>`}
 </div></section>`)
 bindPortrait(key)
}
function renderGallery(){
 const team=career.contacts
 team.forEach(c=>{journal(c);growth(c)})
 updateTeamBadge()
 const ids=rosterEntries(),management=gallery.context==='동료 관리'
 const missing=management?pendingRoster().length:0
 const total=gallery.scope==='missing'?missing:team.length+(gallery.scope==='all'?missing:0)
 show(`<section class="teamGallery">
 <div class="teamHead"><div class="row"><h3>${gallery.context} <small>${ids.length} / ${total}명</small></h3><button onclick="modal.close()" aria-label="목록 닫기">×</button></div>
 ${management?`<div class="teamControls scopes">${[['all','모든 동료'],['owned','보유'],['missing','미보유']].map(([key,label])=>`<button data-scope="${key}" aria-pressed="${gallery.scope===key}">${label}</button>`).join('')}</div>`:''}
 <div class="teamControls">${[['all','전체'],['blade','검사'],['bow','사수']].map(([key,label])=>`<button data-filter="${key}" aria-pressed="${gallery.filter===key}">${label}</button>`).join('')}
 <select aria-label="동료 정렬"><option value="party">동행 우선</option><option value="rank">등급순</option><option value="bond">친밀도순</option></select></div></div>
 ${management?`<div class="teamSummary">${esc(teamCount())} · 공용 조각 ${career.shards||0}개</div>`:''}
 <div class="teamGrid">${ids.map(rosterTile).join('')}</div>
 ${ids.length?'':`<p>${gallery.scope==='missing'&&!missing?'모든 동료를 영입했어요.':total?'이 스타일의 동료가 없어요.':'아직 동료가 없어요. 첫 동료를 모집해 보세요.'}</p>`}
 <div class="teamRecruit row"><button id="allyUpdates" onclick="allyInbox()">${updatesLabel()}</button><button onclick="recruit()">＋ 동료 모집</button></div>
 </section>`)
 const sort=modal.querySelector('select')
 sort.disabled=gallery.scope==='missing'
 modal.querySelectorAll('[data-scope]').forEach(el=>el.onclick=()=>{gallery.scope=el.dataset.scope;gallery.scroll=0;renderGallery()})
 modal.querySelectorAll('[data-pending]').forEach(el=>el.onclick=()=>{gallery.scroll=modal.scrollTop;openRoster(el.dataset.pending)})
 sort.value=gallery.sort
 sort.onchange=()=>{gallery.sort=sort.value;gallery.scroll=0;renderGallery()}
 modal.querySelectorAll('[data-filter]').forEach(el=>el.onclick=()=>{gallery.filter=el.dataset.filter;gallery.scroll=0;renderGallery()})
 modal.querySelectorAll('[data-ally]').forEach(el=>el.onclick=()=>{
  gallery.scroll=modal.scrollTop
  const i=Number(el.dataset.ally)
  if(gallery.context==='동료 관리')manageAlly(i)
  else chat(gallery.context,team[i])
 })
 persist()
 modal.scrollTop=gallery.scroll
}
function manageAlly(i){
 gallery.context='동료 관리'
 const c=career.contacts[i],g=growth(c),j=journal(c),active=c===partner()
 if(!galleryIds().includes(i))gallery.filter='all'
 if(gallery.scope==='missing')gallery.scope='all'
 const stats=supportStats(allyProfile(c))
 show(`<section class="teamDetail ${c.rarity||''}">
 <div class="teamHero">${teamPortrait(c)}
 ${rosterNav('owned:'+i)}
 <div class="teamIdentity"><b>${c.rarity||''}　${esc(c.role||'자유 헌터')}</b>
 <h3>${esc(c.name)}</h3><small>${allyStatus(c)}　★${g.stars||0}</small></div></div>
 <div class="teamBody">
 <div class="row"><span data-relation="${i}">${relation(c)} · 친밀도 ${c.bond} · 신뢰 ${j.trust}</span>
 <button class="on" onclick="joinParty(${i},true)" ${g.injury===career.day?'disabled':''}>${active?'동행 해제':g.injury===career.day?'치료 중':'동행하기'}</button></div>
 <div class="teamStats">${[['공격',stats.attack],['강화',stats.burst],['보호',stats.shield],['회복',stats.heal]].map(([label,n])=>`<span>${label}<b>${n}</b></span>`).join('')}</div>
 ${starPanel(i,true)}
 <div class="teamActions"><button class="growthLink" onclick="allySheet(${i})">성장 · 장비 ›</button><button onclick="showJournal(career.contacts[${i}])">관계와 기억 ›</button></div>
 <div class="row">${[['만남','대화'],['단말','단말'],['데이트','데이트']].map(([key,label])=>`<button onclick="chat('${key}',career.contacts[${i}])">${label}</button>`).join('')}</div>
 ${c.card!=null?`<button class="profileLink" onclick="inspectCard(${c.card})">${talent(c.card)}　›</button>`:''}
 <p>${esc(c.bio||'함께 휴식한 사이입니다.')}</p>
 <details><summary>외형과 초상화</summary>
 <small>초상화는 모집, 동료 관리, 성장, 대화에 적용돼요. 전투 외형은 별도로 유지돼요.</small>
 ${portraitInput('owned:'+i,portraitKey(c))}
 <button onclick="appearance(career.contacts[${i}])">AI로 전투 외형 변경</button></details>
 <details><summary>동행 전투 안내</summary><small>한 명이 매 턴 자동으로 싸워요. 직접 지시는 한 턴만 적용돼요. 3턴마다 공격 강화 · 보호는 한 턴 쉬고 재사용 · 회복은 구역당 2회. 승급 시험은 혼자 도전해요.</small></details>
 </div></section>`)
 bindPortrait('owned:'+i)
}
function portraitInput(key,storageKey=key){
 return `<button class="profileLink" onclick="sceneEditor('${key}')">배경 + 투명 캐릭터 설정</button>
 <small>일러스트 한 장으로 교체</small><input type="file" aria-label="초상화 선택"  accept="image/png,image/jpeg,image/webp">
 <small role="status">원본은 이 브라우저에 저장돼요. 사이트 데이터를 지우면 함께 삭제돼요.</small>
 ${customArt[storageKey]?`<button onclick="setRosterPortrait('${key}',null)">기본 초상화로 복원</button>`:''}`
}
function bindPortrait(key){
 const live=document.createElement("button")
 live.textContent="✦ 라이브 정밀 조정"
 live.className="profileLink livePreview"
 live.onclick=()=>previewCompanion(key)
 modal.querySelector(".teamBody details").before(live)
 const input=modal.querySelector('input')
 input.onchange=()=>{if(input.files[0])setRosterPortrait(key,input.files[0])}
 modal.scrollTop=0
}
async function setRosterPortrait(key,file,scene){
 const notice=modal.querySelector('[role=status]')
 let data
 try{
  notice.textContent='저장 중…'
  data=file?await portraitData(file,scene):null
  if(!notice.isConnected||!modal.open)return releasePortrait(data)
  if(key.startsWith('owned:')){
   const c=career.contacts[Number(key.slice(6))]
   if(!c.id){c.id=crypto.randomUUID();persist()}
   saveCompanionArt(c,data)
  }else savePortraitKey(key,data)
  data=null
  openRoster(key)
 }catch{await releasePortrait(data);notice.textContent='초상화를 저장하지 못했어요. 파일 형식과 저장 공간을 확인하세요.'}
}
function joinParty(i,stay=false){
 const ally=career.contacts[i]
 if(growth(ally).injury===career.day)return
 ally.id??=crypto.randomUUID()
 career.partner=partner()===ally?null:ally.id
 persist();updateTeamBadge()
 if(stay)manageAlly(i)
 else social()
}
function recruit(){
 show(`<section class="roster"><h3>동료 모집</h3>
 <button class="on" onclick="recruitDesk()">특별 모집</button>
 ${recruits.map((c,i)=>`<button onclick="companionSheet(recruits[${i}])">${c.name} · ${c.role}</button>`).join('')}
 <button onclick="companionSheet()">직접 작성</button>
 <button class="on" onclick="generateAlly(this)">AI 동료 생성</button>
 <small>AI 생성 시 도시·세계관·기존 동료 이름을 전송합니다. 생성 후 검토하고 영입할 수 있어요.</small>
 <p role="status"></p><button onclick="social()">동료 목록</button></section>`)
}
async function generateAlly(button,pool=false){
 button.disabled=true;button.textContent='후보를 찾고 있어요…'
 try{
  const {text}=await askAI('companion',{input:JSON.stringify({city:state.city,world:state.world,team:career.contacts.map(c=>c.name)})})
  const person=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))
  if(!['name','role','bio'].every(k=>typeof person[k]==='string'&&person[k].trim()))throw Error()
  if(button.isConnected)companionSheet(person,pool)
 }catch(err){
  if(!button.isConnected)return
  button.disabled=false;button.textContent='AI 동료 생성'
  button.closest('section').querySelector('[role=status]').textContent=Object.values(aiErrors).includes(err.message)?err.message:'후보 정보를 받지 못했어요. 다시 시도해 주세요.'
 }
}
function companionSheet(c={},pool=false){
 show(`<form id="allyForm"><h3>${pool?'모집 후보 등록':'동료 시트'}</h3>
 <label>이름<input required name="name" maxlength="16"></label>
 <label>전투 특기<input required name="role" maxlength="24"></label>
 <label>전투 스타일<select name="style"><option value="bow">빙결 사수 · 공격 특화</option><option value="blade">결계 검사 · 보호 특화</option></select></label>
 <label>성격 · 말투 · 배경<textarea required name="bio" maxlength="400" rows="5"></textarea></label>
 ${pool?poolFields():''}
 <p role="status"></p><button class="on">${pool?'명단에 등록':'영입 확정'}</button></form><button onclick="${pool?'poolMenu()':'recruit()'}">돌아가기</button>`)
 const form=modal.querySelector('form')
 form.elements.style.value=isBlade(c)?'blade':'bow'
 for(const key of ['name','role','bio'])form.elements[key].value=(c[key]||'').slice(0,form.elements[key].maxLength)
 form.onsubmit=event=>{
  event.preventDefault()
  const [name,role,bio]=['name','role','bio'].map(k=>form.elements[k].value.trim())
  if(!name||!role||!bio||name===state.name||career.contacts.some(v=>v.name===name)){
   form.querySelector('p').textContent='모든 항목을 채우고 헌터와 동료 이름이 겹치지 않게 해 주세요.'
   return
  }
  if(pool)return saveCandidate(form,{name,role,bio,style:form.elements.style.value})
  career.contacts.push({id:crypto.randomUUID(),name,role,bio,style:form.elements.style.value,bond:0})
  if(recruits.includes(c))career.contacts.at(-1).founder=recruits.indexOf(c)
  growth(career.contacts.at(-1),true)
  persist();updateTeamBadge()
  gallery.context='동료 관리';gallery.filter='all';gallery.scroll=0
  manageAlly(career.contacts.length-1)
 }
}

function previewCompanion(key){
 const owned=key.startsWith('owned:')
 const entry=owned?{c:career.contacts[Number(key.slice(6))]}:pendingRoster().find(a=>a.key===key)
 if(!entry)return
 const {c}=entry,card=entry.card??c.card,founder=entry.founder??founderIndex(c)
 const picture=companionArt(c,card)
 const preset=card!=null&&card<baseCount?card:founder>=0?9+founder:-1
 openPortraitStudio(c.name,picture,preset,'동료 관리로')
}
function openPortraitStudio(name,picture,preset,backLabel){
 const dialog=document.createElement('dialog'),frame=document.createElement('iframe'),back=document.createElement('button')
 dialog.style.cssText='padding:0;width:min(100vw,540px);max-width:100vw;max-height:100dvh;background:#091427;border:0'
 frame.style.cssText='display:block;width:100%;height:calc(100dvh - 56px);border:0'
 frame.title=name+' 라이브'
 const layers=portraitLayers(picture)
 frame.onload=()=>frame.contentWindow?.postMessage({type:'portrait',name,src:layers?.actor||picture?.sprite||picture,background:layers?.bg,preset},location.origin)
 frame.src='harin/?studio=1'
 back.textContent='‹ '+backLabel+' 돌아가기'
 back.onclick=()=>dialog.close()
 dialog.onclose=()=>{dialog.remove();portraitLive.refresh()}
 dialog.append(frame,back);document.body.append(dialog);dialog.showModal()
}
