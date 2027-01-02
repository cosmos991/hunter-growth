// Per-contact history stays in the story save. Notes survive chat and event rotation.
function journal(c){
 c.bond??=0
 return c.journal??={trust:0,dates:0,clears:0,events:[],notes:[]}
}
function relation(c){
 const j=journal(c)
 if(j.dating)return '연인'
 if(c.bond>=15&&j.trust>=6)return '소중한 사이'
 if(j.trust>=6)return '믿음직한 전우'
 if(c.bond>=6)return '친구'
 return '동료'
}
function remember(c,kind,text,bond=0,trust=0){
 const j=journal(c)
 c.bond+=bond;j.trust+=trust
 j.events.unshift({day:career.day,kind,text,bond,trust})
 j.events.length=Math.min(40,j.events.length)
}
function rememberTalk(c,context,location,q='',reaction='neutral',day=career.day){
 const j=journal(c)
 if(day!==career.day)return
 if(context==='데이트'&&j.lastDate!==day){j.lastDate=day;j.dates++}
 if(!['warmth','reliance'].includes(reaction)||!eligibleLine(q))return
 const trust=reaction==='reliance'
 if(!trust&&context==='전투 중')return
 const key=talkKey(q)
 const previous=j.talkRewards??=[]
 if(previous.some(r=>r.day===day&&r.type===reaction||r.key===key||
   (Math.min(r.key.length,key.length)>=8&&(r.key.includes(key)||key.includes(r.key)))))return
 previous.unshift({type:reaction,day,key})
 previous.length=Math.min(previous.length,30)
 const profile=talkProfile(c)
 const reason=trust?profile.reliance:profile.warmth
 const bond=trust?0:1
 remember(c,context,location+' · '+reason+'에 마음이 통했다. “'+q.slice(0,70)+'”',bond,trust?1:0)
 return (trust?'신뢰':'친밀도')+' +1'
}
function rememberGate(c,gate,won){
 if(!c)return ''
 const j=journal(c)
 if(won)j.clears++
 remember(c,won?'공략':'패배',gate+(won?' 공략에 함께 성공했다.':'에서 함께 싸웠지만 패배했다.'),0,won?2:0)
 return '<p>'+esc(c.name)+(won?' · 신뢰 +2':' · 함께한 전투 기록')+'</p>'
}
function memoryContext(c,question){
 const j=journal(c)
 const words=question.split(/[^가-힣a-zA-Z0-9]+/).filter(x=>x.length>=2).map(x=>x.slice(0,2))
 const events=j.events.filter(e=>e.bond||e.trust||e.kind!=='만남'&&e.kind!=='단말')
 const relevant=events.filter(e=>words.some(w=>e.text.includes(w)))
 const recent=[...new Set([...relevant.slice(0,2),...events])].slice(0,4)
 return {name:c.name,role:c.role,bio:c.bio,relation:relation(c),bond:c.bond,trust:j.trust,dates:j.dates,clears:j.clears,
  notes:j.notes.map(n=>n.text),memories:recent.map(e=>'DAY '+e.day+' '+e.text)}
}
function recall(c){
 const profile=memoryContext(c,'')
 if(profile.notes.length)return '기억하고 있어. “'+profile.notes[0]+'”'
 if(profile.memories.length)return '우리 기록에 남아 있어. '+profile.memories[0]
 return '앞으로 함께 기억할 일을 만들어 가자.'
}
function showJournal(c){
 const j=journal(c),panel=document.createElement('dialog')
 panel.className='journal'
 panel.setAttribute('aria-label','관계와 기억')
 document.body.append(panel)
 function renderBook(){
  const preferences=talkProfile(c)
  const ready=c.bond>=15&&j.trust>=6&&j.dates>=3
  panel.innerHTML=`<div class="row"><h3>${esc(c.name)}</h3><button data-close>닫기</button></div>
  <section><strong>${relation(c)}</strong><small>동행 공략 ${j.clears}회　데이트 ${j.dates}회</small>
  ${[['친밀도',c.bond,15],['신뢰',j.trust,6]].map(([label,n,max])=>`<div class="row">${label} <progress max="${max}" value="${Math.min(n,max)}"></progress><b>${n}</b></div>`).join('')}</section>
  <section><strong>마음이 통하는 순간</strong>
  <p>친밀도 · ${esc(preferences.warmth)}<br>신뢰 · ${esc(preferences.reliance)}</p></section>
  <details><summary>관계를 쌓는 방법</summary>
  <p>가벼운 인사나 데이트만으로 점수가 오르지 않아요. 성향에 맞는 대화로 동료마다 하루 친밀도와 신뢰가 각각 최대 1씩 올라요. 같은 말 반복은 제외돼요. 함께 쉴 때 친밀도 +3. 게이트를 함께 끝까지 공략하면 신뢰 +2.</p>
  <p>친밀도 6이면 친구, 신뢰 6이면 전우가 돼요. 친밀도 15와 신뢰 6을 쌓고 데이트 3회를 마치면 연애를 선택할 수 있어요.</p></details>
  ${ready||j.dating?'<button data-love>'+(j.dating?'연애 마치기':'연애 시작하기')+'</button>':''}
  <h4>오래 간직할 기억　${j.notes.length} / 8</h4>
  <small>AI 대화에 이 메모와 관련된 추억이 전달돼요.</small>
  ${j.notes.map((n,i)=>`<div class="memo"><small>DAY ${n.day}</small><button data-remove="${i}">삭제</button><p>${esc(n.text)}</p></div>`).join('')}
  ${j.notes.length<8?`<form><textarea maxlength="120" rows="2" aria-label="기억 내용" required placeholder="약속, 취향, 꼭 기억할 한마디"></textarea>
  <div class="row">${state.chats['ally:'+c.id]?.length?'<button type="button" data-last>내 마지막 말</button>':''}<button class="on">기억 저장</button></div></form>`:''}
  <h4>함께한 날들 · 최근 40건</h4>
  ${j.events.map(e=>`<article><small>DAY ${e.day}　${esc(e.kind)}${e.bond?'　친밀도 +'+e.bond:''}${e.trust?'　신뢰 +'+e.trust:''}</small><p>${esc(e.text)}</p></article>`).join('')||'<p>아직 함께한 기록이 없어요.</p>'}`
  const get=s=>panel.querySelector(s)
  get('[data-close]').onclick=()=>panel.close()
  if(get('[data-love]'))get('[data-love]').onclick=()=>{
   if(!confirm(j.dating?'연애를 마치고 이전 관계로 돌아갈까요?':'두 사람이 연인으로 만나기 시작할까요?'))return
   j.dating=!j.dating
   remember(c,'관계',j.dating?'연인이 된 날':'연애를 마친 날')
   persist();renderBook()
  }
  if(get('[data-last]'))get('[data-last]').onclick=()=>{
   get('textarea').value=state.chats['ally:'+c.id].at(-1)[0].slice(0,120)
   get('textarea').focus()
  }
  if(get('form'))get('form').onsubmit=ev=>{
   ev.preventDefault()
   const text=get('textarea').value.trim()
   if(!text||j.notes.length>=8)return
   j.notes.unshift({day:career.day,text})
   persist();renderBook()
  }
  for(const btn of panel.querySelectorAll('[data-remove]'))btn.onclick=()=>{
   if(!confirm('이 메모를 삭제할까요? 기존 대화 기록은 유지돼요.'))return
   j.notes.splice(Number(btn.dataset.remove),1);persist();renderBook()
  }
 }
 renderBook()
 panel.onclose=()=>{panel.remove();refreshRelations()}
 panel.showModal()
}
function refreshRelations(){
 document.querySelectorAll('[data-relation]').forEach(el=>{
  const c=career.contacts[el.dataset.relation]
  if(c)el.textContent=relation(c)+' · 친밀도 '+c.bond+' · 신뢰 '+journal(c).trust
 })
}
