const state=JSON.parse(localStorage.riftStory||'null')||{
 page:'world',city:'서울',world:'첫 게이트가 열린 지 10년. 도시 곳곳의 균열에서 마수가 쏟아진다. 헌터의 능력은 각성하는 순간 결정되며, 이후에는 바뀌지 않는다.',
 name:'',age:22,bio:'',arm:0,place:0,job:false,clears:0,chats:{}
}
const places=['헌터 협회','게이트 앞','전망대']
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function persist(){localStorage.riftStory=JSON.stringify(state)}
function page(key){
 modal.close();home.hidden=battle.hidden=true;flow.hidden=false
 state.page=key;persist()
 const s=state, city=esc(s.city),name=esc(s.name)
 const banner=(title,img='lobby.png',pos='center')=>`<figure style="background-image:linear-gradient(transparent 40%,#071024ed),url(${img});background-position:${pos}"><h2>${title}</h2></figure>`
 const top=`<header><i>◆　${{world:'01 / 03',sheet:'02 / 03',intro:'03 / 03',hub:grades[hunterRank()]+'급　'+name}[key]}</i><button onclick="titleScreen()" aria-label="타이틀">⌂</button></header>`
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
 <label>시작 무기<select name="arm">${arms.map(([a,z],j)=>`<option value="${j}" ${j==s.arm?'selected':''}>${a} · ${z}</option>`).join('')}</select></label>
 <div class="pair"><button type="button" onclick="page('world')">이전</button>${next('등록하기')}</div></form>`,
 intro:()=>banner(city+' · 각성의 밤','title.png','50% 45%')+`<i>PROLOGUE</i><p>${esc(s.world)}</p><article><strong>${name}　·　${s.age}세</strong><p>${esc(s.bio)}
<span id="prose">${esc(s.prose||'단말이 짧게 진동했다. 판정표 맨 아래, 처음 보는 문장이 떠올랐다.')}</span></p>
<strong>「성장」 사용한 무기의 숙련도가 상승합니다.</strong><p>곧이어 인근 게이트의 경보가 울렸다. 나는 ${arms[s.arm][0]} 손잡이를 움켜쥐었다.</p></article>
 <button class="draft" onclick="draftAI('event',this)">✦ 인트로 AI 초안</button>
 <div class="pair"><button onclick="page('sheet')">수정</button><button class="primary" onclick="page('hub')">협회로 이동　›</button></div>`,
 hub:()=>banner(places[s.place],['lobby.png','title.png','lobby.png'][s.place],['center','center 34%','left'][s.place])+`
 <div class="row"><strong>${glyph("pin")}${city}</strong><small>게이트 공략　${s.clears}회</small></div>
 ${scheduleBar()}${rankCard()}
 ${s.job?`<article><i>진행 중　 /　${grade()}급</i><div class="row"><h2>${esc(titleOfGate())}</h2><button id="scan" onclick="scanGate()">게이트 탐색 〉</button></div>
 ${gateSummary()}
 <button class="primary" onclick="mission()">${s.place===1?'게이트 입장 · 4시간':'게이트 앞으로 이동'}　›</button></article>`:s.place?'<article><i>협회 의뢰 게시판</i><button onclick="moveTo(0)">협회로 이동</button></article>':board()}
 <div class="row"><strong>자유 행동</strong><button id="pauseButton" onclick="restMenu()">☾　휴식</button></div>
 <div class="pair"><button onclick="travel()">장소 이동</button><button onclick="chat('단말')">단말 채팅</button></div>
 <div class="pair"><button onclick="social('만남')">만남</button><button onclick="social('데이트')">데이트</button></div>
 <nav><button onclick="smith()">장비 공방</button><button onclick="profile()">캐릭터 시트</button><button onclick="records()">무기 숙련도</button></nav>`
 }
 flow.innerHTML=top+views[key]()
 decorate(key)
 flow.querySelector('header button').insertAdjacentHTML('beforebegin','<button class="aiLaunch" onclick="aiSettings()">AI 설정</button>')
 window.scrollTo(0,0)
 const form=flow.querySelector('form')
 if(form){
 form.oninput=()=>{delete s.prose;for(const [field,val] of new FormData(form))s[field]=field==='arm'?Number(val):val.trim();persist()}
 form.onsubmit=event=>{event.preventDefault();form.oninput();if(!s.city||!s.world||key==='sheet'&&!s.name)return show('빈칸을 채워 주세요.');page(key==='world'?'sheet':'intro')}
 }
}
function travel(){show('<h3>장소 이동</h3>'+places.map((a,j)=>`<button onclick="moveTo(${j})" ${j===state.place?'disabled':''}>${a}${j===state.place?' · 현재 위치':''}</button>`).join(''))}
function profile(){show(`<h3>${esc(state.name)} · ${state.age}세</h3><button onclick="hunterFile()">${grades[hunterRank()]}급 · 협회 공적 ${state.merit}점</button><strong>성장　/　${arms[state.arm][0]}</strong><p>${esc(state.bio)}</p><h4>${esc(state.city)}</h4><p>${esc(state.world)}</p>`)}
function mission(){
 if(!state.job)return
 if(state.place!==1)return moveTo(1)
 enterGate()
}
function social(context){show('<h3>'+context+'</h3>아직 등록된 동료가 없습니다.')}
function chat(context){
 const log=state.chats[context]??=[]
 show(`<strong>${context} · 협회 안내</strong><label id="chatmode"><input type="checkbox"> ${providers[prefs.provider][0]}로 대화 · 최근 대화 4쌍 및 현재 상태 전송</label><div id="thread"></div><form id="send"><input maxlength="180" required placeholder="임무, 위치, 무기, 체력" aria-label="메시지"><button aria-label="전송">${glyph("send")}</button></form>`)
 function draw(){
 thread.innerHTML='<p>임무, 위치, 무기 또는 체력을 입력해 주세요.</p>'+log.map(([q,a])=>'<p class="mine">'+esc(q)+'</p><p>'+esc(a)+'</p>').join('')
 thread.scrollTop=thread.scrollHeight
 }
 draw()
 const aiToggle=modal.querySelector('#chatmode input')
 const form=modal.querySelector('#send')
 aiToggle.onchange=()=>form.querySelector('input').placeholder=aiToggle.checked?'자유롭게 질문하세요':'임무, 위치, 무기, 체력'
 form.onsubmit=async event=>{
 event.preventDefault()
 const input=event.target.elements[0],q=input.value.trim()
 if(!q)return
 const active=context==='전투 중'
 let answer=/체력|상태/.test(q)?active?'헌터 '+h+' HP · 적 '+e+' HP':'현재 전투 중이 아닙니다.':
 /위치|어디/.test(q)?state.city+' · '+(active?titleOfGate():places[state.place]):
 /무기|숙련/.test(q)?arms[active?w:state.arm][0]+' · 사용 '+xp[active?w:state.arm]+'회':
 /임무|게이트|의뢰/.test(q)?active?titleOfGate()+' 구역 '+(stage+1)+'/3 · '+enemy():state.job?titleOfGate()+' 의뢰 진행 중입니다. 게이트 앞에서 입장하세요.':'협회에서 임무 리스트를 받아 수주하세요.':
 '자동 안내는 임무, 위치, 무기, 체력 질문에 답할 수 있어요.'
 if(aiToggle.checked){
  const status={context,location:active?titleOfGate():places[state.place],mission:state.job?titleOfGate():null,weapon:arms[active?w:state.arm][0],hp:active?h:null,enemy:active?enemy():null,enemyHP:active?e:null}
  const history=log.slice(-4).map(pair=>pair.map(line=>line.slice(0,250)))
  input.disabled=form.querySelector('button').disabled=true
  const pending=document.createElement('p')
  pending.textContent='답변 작성 중…';thread.append(pending);thread.scrollTop=thread.scrollHeight
  try{answer=(await askAI('chat',{input:JSON.stringify({status,history,q})})).text}
  catch{answer='AI 연결 실패 · '+answer}
  finally{input.disabled=form.querySelector('button').disabled=false}
 }
 log.push([q,answer]);if(log.length>50)log.shift();persist();input.value='';if(form.isConnected)draw()
 }
}
