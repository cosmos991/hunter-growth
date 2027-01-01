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
function social(context='동료 관리'){
 const team=career.contacts
 const badge=document.getElementById("teamButton")
 if(badge)document.getElementById("allyUpdates").hidden=!team.length
 if(badge)badge.textContent="동료 관리 · "+team.length+"명"+(partner()?"　동행 "+partner().name:"")
 show(`<section class="roster"><h3>${context} · 동료 ${team.length}명</h3>
 <button class="on" onclick="recruitDesk()">✦ 특별 모집 · ${career.tickets}장</button>
 <small>한 명과 동행하면 매 턴 자동으로 싸워요. 직접 지시는 한 턴만 적용됩니다. 개인 등급과 신뢰가 오르면 동료도 강해져요. 3턴마다 공격 강화 · 보호는 한 턴 쉬고 재사용 · 회복은 구역당 2회. 승급 시험은 혼자 도전해요.</small>
 ${team.map((c,i)=>`<article><div class="partyIcon ${isBlade(c)?'blade':''}" aria-hidden="true"></div><small>${c===partner()?'◆ 동행 중 · ':''}${esc(c.role||'지인')} · <span data-relation="${i}">${relation(c)} · 친밀도 ${c.bond} · 신뢰 ${journal(c).trust}</span></small><h3>${esc(c.name)}</h3>
 ${c.card==null?'':`<button class="profileLink" onclick="inspectCard(${c.card})">${c.rarity}　${talent(c.card)}　★${growth(c).stars||0} ›</button>`}
 ${allyStatsCard(c)}<button class="growthLink" onclick="allySheet(${i})">${allyStatus(c)}　성장 · 장비 ›</button><p>${esc(c.bio||'함께 휴식한 사이입니다.')}</p>
 <div class="row"><button class="on" onclick="chat('${context==='데이트'?'데이트':'만남'}',career.contacts[${i}])">${context==='데이트'?'데이트':'대화'}</button><button onclick="chat('단말',career.contacts[${i}])">단말</button>
 <button ${growth(c).injury===career.day?"disabled":""} onclick="joinParty(${i})">${c===partner()?'해제':'동행'}</button></div><button class="bookLink" onclick="appearance(career.contacts[${i}])">AI 외형 변경</button><button class="bookLink" onclick="showJournal(career.contacts[${i}])">관계와 기억　›</button></article>`).join('')}
 <button class="on" onclick="recruit()">＋ 동료 모집</button></section>`)
 persist()
 modal.querySelectorAll('.partyIcon').forEach((icon,i)=>companionSkin(icon,team[i]))
 modal.scrollTop=0
}
function joinParty(i){
 const ally=career.contacts[i]
 if(growth(ally).injury===career.day)return
 ally.id??=crypto.randomUUID()
 career.partner=partner()===ally?null:ally.id
 persist();social()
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
  growth(career.contacts.at(-1),true)
  persist();social()
  modal.querySelector('article:last-of-type').scrollIntoView({block:'nearest'})
 }
}
