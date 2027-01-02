const state=JSON.parse(storyStorage.riftStory||'null')||{
 page:'world',city:'서울',world:'첫 게이트가 열린 지 10년. 도시 곳곳의 균열에서 마수가 쏟아진다. 헌터의 능력은 각성하는 순간 결정되며, 이후에는 바뀌지 않는다.',
 name:'',age:22,bio:'',arm:0,place:0,job:false,clears:0,chats:{}
}
const places=['헌터 협회','게이트 앞','전망대','한강 카페']
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function persist(){storyStorage.riftStory=JSON.stringify(state)}
// Keep one document scroller. Back from a subview restores the hub, while
// refreshing a subview retains its own position (e.g. after a skill upgrade).
let hubY=0
function openSubview(view,keep=true){
 const previous=flow.dataset.page
 if(previous==='hub')hubY=window.scrollY
 flow.dataset.page=view
 return previous===view&&keep?window.scrollY:0
}
function page(key){
 const back=key==='hub'&&!flow.hidden&&['skills','smith'].includes(flow.dataset.page)
 modal.close();home.hidden=battle.hidden=true;flow.hidden=false
 state.page=key;persist()
 if(key==='hub'&&state.field){
  flow.dataset.page='field';flow.innerHTML=fieldScreen();window.scrollTo(0,0);return
 }
 const s=state, city=esc(s.city),name=esc(s.name)
 const banner=(title,img='lobby.png',pos='center')=>`<figure style="background-image:linear-gradient(transparent 40%,#071024ed),url(${img});background-position:${pos}"><h2>${title}</h2></figure>`
 const top=`<header><i>◆　${{world:'01 / 03',sheet:'02 / 03',intro:'03 / 03',hub:grades[hunterRank()]+'급　'+name+(career.title?' · '+esc(career.title):'')}[key]}</i><button onclick="titleScreen()" aria-label="타이틀">⌂</button></header>`
 const next=(text)=>`<button class="primary">${text}　›</button>`
 const views={
 world:()=>banner('세계관 설정','title.png','50% 34%')+`<form>
 <label>활동 도시<input name="city" maxlength="18" required value="${city}"></label>
 <label>세계관<textarea name="world" rows="6" maxlength="1500" required>${esc(s.world)}</textarea></label>
 <small>기본 설정을 수정하거나 직접 작성하세요. 인트로와 헌터 기록에 남습니다.</small>
 <button type="button" class="draft" onclick="draftAI('world',this)">✦ 세계관 AI 초안</button>
 ${next('캐릭터 만들기')}</form>`,
 sheet:()=>banner('헌터 등록')+`<form><strong>F급　·　각성 능력 「성장」</strong>
 <div class="pair"><label>이름<input required name="name" maxlength="10" placeholder="헌터 이름" value="${name}"></label><label>나이<input required name="age" type="number" min="18" max="120" value="${s.age}"></label></div>
 <label>인물 설정<textarea name="bio" maxlength="600" rows="3" placeholder="외형, 성격, 각성 전 직업 등">${esc(s.bio)}</textarea></label>
 <label>시작 무기<select name="arm">${arms.slice(0,3).map(([a,z],j)=>`<option value="${j}" ${j==s.arm?'selected':''}>${a} · ${z}</option>`).join('')}</select></label>
 <div class="pair"><button type="button" onclick="page('world')">이전</button>${next('등록하기')}</div></form>`,
 intro:()=>banner(city+' · 각성의 밤','title.png','50% 45%')+`<i>PROLOGUE</i><p>${esc(s.world)}</p><article><strong>${name}　·　${s.age}세</strong><p>${esc(s.bio)}
<span id="prose">${esc(s.prose||'단말이 짧게 진동했다. 판정표 맨 아래, 처음 보는 문장이 떠올랐다.')}</span></p>
<strong>「성장」 사용한 무기의 숙련도가 상승합니다.</strong><p>곧이어 인근 게이트의 경보가 울렸다. 나는 ${arms[s.arm][0]} 손잡이를 움켜쥐었다.</p></article>
 <button class="draft" onclick="draftAI('event',this)">✦ 인트로 AI 초안</button>
 <div class="pair"><button onclick="page('sheet')">수정</button><button class="primary" onclick="page('hub')">협회로 이동　›</button></div>`,
 hub:()=>hubBanner()+`
 ${scheduleBar()}
 ${s.job?`<article class="activeJob">
 <div class="row"><div><i>${grade()}급 · ${contract()[0]} 진행 중</i><h2>${esc(titleOfGate())}</h2></div><button id="scan" onclick="scanGate()">게이트 탐색 〉</button></div>
 <div class="row"><span>${contract()[3]}</span><small>${contract()[1]}시간 · 피로 +${contract()[2]}</small></div>
 ${riskBars()}
 <button class="primary" onclick="mission()">${s.place===1?'게이트 입장 · '+contract()[1]+'시간':'게이트 앞으로 이동'}　›</button></article>`:s.place?'<article><i>협회 의뢰 게시판</i><button onclick="moveTo(0)">협회로 이동</button></article>':board()}
 ${raidShortcut()}
 <div class="hubStatus">${crisisCard()}${rankCard()}</div>
 <section class="quickActions" aria-label="자유 행동">
 <button onclick="travel()">장소 이동</button><button onclick="chat('단말')">단말 채팅</button>
 <button onclick="social('만남')">만남</button><button onclick="social('데이트')">데이트</button>
 <button id="pauseButton" onclick="restMenu()">휴식</button>
 </section>
 <nav class="hubMenu" aria-label="헌터 메뉴">
 <button onclick="profile()">캐릭터 시트</button>
 <button onclick="smith()">장비 공방</button>
 <button class="skillEntry" onclick="skillWindow()">스킬 트리${skillBadge()}</button>
 <button id="teamButton" onclick="social()">동료 관리</button>
 <button id="summonButton" onclick="recruitDesk()">가챠</button>
 </nav>`
 }
 flow.innerHTML=top+views[key]()
 decorate(key)
 if(key==='hub'){
  updateTeamBadge()
  const header=flow.querySelector('header')
  if(devMode)header.insertAdjacentHTML('afterend','<div class="devBar"><button onclick="devPanel()">⚙ 개발자 모드</button><button onclick="toggleDeveloper()">테스트 종료</button></div>')
  else header.querySelector('button').insertAdjacentHTML('beforebegin','<button id="devHub" onclick="toggleDeveloper()" aria-label="개발자 모드" title="개발자 모드">DEV</button>')
 }
 flow.querySelector('header button[aria-label=타이틀]').insertAdjacentHTML('beforebegin','<button class="aiLaunch" onclick="aiSettings()">AI 설정</button>')
 window.scrollTo(0,back?hubY:0)
 const form=flow.querySelector('form')
 if(form){
 form.oninput=()=>{delete s.prose;for(const [field,val] of new FormData(form))s[field]=field==='arm'?Number(val):val.trim();persist()}
 form.onsubmit=event=>{event.preventDefault();form.oninput();if(!s.city||!s.world||key==='sheet'&&!s.name)return show('빈칸을 채워 주세요.');page(key==='world'?'sheet':'intro')}
 }
}
function skillBadge(){
 const {shared,mine}=artSP(state.arm)
 return shared+mine>0?'<small>'+ (shared+mine)+' SP</small>':''
}
function travel(){show('<h3>장소 이동</h3>'+places.map((a,j)=>`<button onclick="moveTo(${j})" ${j===state.place?'disabled':''}>${a}${j===state.place?' · 현재 위치':''}</button>`).join(''))}
function profile(){show(`<h3>${esc(state.name)} · ${state.age}세</h3><button class="on" onclick="records(true)">${glyph("sword")}　무기 숙련도　›</button><button onclick="appearance()">AI 외형 변경</button><button onclick="hunterFile()">${grades[hunterRank()]}급 · 협회 공적 ${state.merit}점</button><strong>성장　/　${arms[state.arm][0]}</strong><p>${esc(state.bio)}</p><h4>${esc(state.city)}</h4><p>${esc(state.world)}</p>`)}
function mission(){
 if(!state.job)return
 if(state.place!==1)return moveTo(1)
 enterGate()
}
