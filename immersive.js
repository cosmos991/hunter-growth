const hubScenes=[
 ['lobby','게시판에 새 의뢰가 붙었어. 같이 살펴볼까?'],
 ['title','여기서부터는 내 옆에 있어. 준비되면 들어가자.'],
 ['rooftop','여기선 도시가 한눈에 보여. 저 멀리 빛나는 게 보이지?'],
 ['cafe','저기, 강에 노을 비치는 거 보여?\n임무 얘기는 딱 한 잔만큼만 미루자, 우리.']
]
function hubMission(){
 if(state.job)show(`<h3>${grade()}급 · ${esc(titleOfGate())}</h3>${gateSummary()}
 <button id="scan" onclick="scanGate()">게이트 탐색</button>
 <button class="on" onclick="mission()">${state.place===1?'게이트 입장 · 4시간':'게이트 앞으로 이동'}</button>`)
 else show(state.place?'<h3>협회 의뢰 게시판</h3><button onclick="moveTo(0)">협회로 이동 · 30분</button>':board())
 modal.scrollTop=0
}
function hubActor(c){
 if(!c)return ''
 const art=companionArt(c),layers=portraitLayers(art)
 if(layers){
  const {x,y,size}=layers.pose
  return `<div class="hubActor sharedPortrait cutout" style="background-image:url('${layers.actor}');transform:translate(${x}%,${y}%) scale(${size/100})"></div>`
 }
 return `<div class="hubActor ${!art&&c.card===0?'sunKnight':'softPortrait'}">${teamPortrait(c)}</div>`
}
function immersiveHub(){
 const c=partner(),[image,line]=hubScenes[state.place]
 const buttons=[
  ['sword',state.job?'진행 임무':'임무 수주','hubMission()'],['pin','장소 이동','travel()'],['home','휴식','restMenu()','pauseButton'],['chat','단말',"chat('단말')"],
  ['gear','장비 공방','smith()'],['card','캐릭터 시트','profile()'],['meet','동료 관리','social()','teamButton'],['gacha','가챠','recruitDesk()','summonButton']
 ]
 flow.dataset.page='hub'
 flow.innerHTML=`<section id="immersive" style="background-image:url(${image}.png)">
 <svg width="0" height="0" aria-hidden="true"><defs><clipPath id="knightMask" clipPathUnits="objectBoundingBox"><path clip-rule="evenodd" transform="scale(.00277778 .00138889)" d="M0 201 Q13 212 32 219 L48 197 Q80 178 103 181 L85 184 Q40 165 12 184 L0 202 L0 177 Q31 153 64 164 L0 147 Q27 144 70 161 Q98 162 111 145 L91 156 L104 137 L80 141 L99 118 L81 114 L100 106 L93 101 L112 100 L116 88 L51 80 L111 75 L114 65 L88 47 L119 56 L130 39 L94 0 L140 30 L147 25 L146 0 L160 19 L177 16 L183 0 L191 17 L205 20 L218 0 L216 24 L229 30 L273 0 L240 40 L248 56 L279 45 L253 66 L255 76 L314 80 L249 89 L260 100 L238 88 Q248 107 277 115 L260 115 L278 134 L251 121 Q308 143 308 183 Q298 150 251 139 Q277 153 251 177 Q263 187 294 191 Q354 197 331 231 L355 224 L360 253 L360 720 L0 720 Z M121 81 Q126 36 177 26 L181 40 Q164 45 132 81 Z M190 26 Q236 36 245 81 L236 82 Q205 38 190 43 Z M261 149 Q267 168 250 175 Q277 166 261 149 Z M267 189 Q304 192 326 229 Q342 192 267 189 Z"/></clipPath></defs></svg>
 ${hubActor(c)}
 <header class="hubHead">
 <div><button class="hubClock" onclick="daily()">DAY ${career.day}　·　${timeLabel()}　·　${career.injured?'부상':'피로 '+career.fatigue}</button>
 <button class="hubPlace" onclick="travel()">${places[state.place]} ﹀</button></div>
 <div class="hubLive"></div>
 <button class="orb" aria-label="단말" onclick="chat('단말')">${glyph('chat')}</button>
 <button class="orb" id="openActions" aria-label="자유 행동" aria-expanded="false" aria-controls="actions"><svg class="glyph" viewBox="0 0 24 24"><path d="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z"/></svg></button>
 </header>
 <div class="hubTalk">
 ${state.job||requesting?'<button class="jobShortcut" onclick="hubMission()">'+(requesting?'임무 생성 중…':esc(titleOfGate())+'  ›')+'</button>':''}
 <div class="hubSpeaker"><button id="speaker"></button><button id="talkMode"></button><button id="history">${glyph('chat')} 대화 기록</button></div>
 <div class="hubLine" aria-live="polite"></div>
 <div class="hubReplies"></div>
 <form id="hubSend"><input autocomplete="off" maxlength="500" aria-label="메시지"><button aria-label="전송">${glyph('send')}</button></form>
 </div>
 <div class="hubShade" hidden></div>
 <section id="actions" hidden aria-label="자유 행동">
 <div class="hubRow"><strong>자유 행동</strong><button class="closeActions" aria-label="메뉴 닫기">×</button></div>
 <div class="hubGrid">${buttons.map(([icon,title,fn,id])=>`<button ${id?'id="'+id+'"':''} onclick="${fn}"><span>${glyph(icon)}</span>${title}</button>`).join('')}</div>
 <div class="hubLinks"><button onclick="social('만남')">만남</button><button onclick="social('데이트')">데이트</button><button onclick="daily()">일정 · 취침</button><button onclick="hunterFile()">${grades[hunterRank()]}급 · 도감</button></div>
 <button class="incident" onclick="crisisReport()">◇　${phaseTitle()}　·　${crisisDay()} / 7일 <span>사건 보기　›</span></button>
 <div class="hubLinks"><button onclick="aiSettings()">AI 설정</button><button onclick="titleScreen()">타이틀</button>${devMode?'<button onclick="devPanel()">개발자 모드</button>':''}<button id="devHub" onclick="toggleDeveloper()">${devMode?'테스트 종료':'개발자 모드'}</button></div>
 </section></section>`
 const root=flow.querySelector('#immersive'),get=s=>root.querySelector(s)
 const sheet=get('#actions'),toggle=get('#openActions'),shade=get('.hubShade')
 function menu(open){
  sheet.hidden=shade.hidden=!open
  get('.hubTalk').inert=open
  toggle.setAttribute('aria-expanded',String(open))
  if(open){sheet.scrollTop=0;get('.closeActions').focus({preventScroll:true})}
  else toggle.focus({preventScroll:true})
 }
 toggle.onclick=()=>menu(sheet.hidden)
 shade.onclick=()=>menu(false)
 sheet.addEventListener('click',e=>{if(e.target.closest('button'))menu(false)},true)
 root.onkeydown=e=>{if(e.key==='Escape'&&!sheet.hidden)menu(false)}
 updateTeamBadge()
 if(get('#teamButton').classList.contains('hasNews'))toggle.classList.add('news')
 const context=c?'동행':'단말'
 chat(context,c,({room,speaker,log,send,reply,greeting})=>{
  if(room.arrival==null)room.arrival=state.place
  const input=get('#hubSend input'),text=get('.hubLine'),mode=get('#talkMode')
  input.placeholder=c?speaker+'에게 말하기…':'협회에 물어보기…'
  input.value=room.draft
  input.oninput=()=>room.draft=input.value
  get('#history').onclick=()=>chat(context,c)
  mode.onclick=()=>{
   if(room.ai){room.ai=false;draw();return}
   if(devMode)return show('<h3>테스트 대화</h3><p>개발자 모드에서는 외부 AI 호출이 꺼져 있어요. 추천 답변으로 대화를 체험할 수 있어요.</p>')
   show(`<h3>AI 대화 · ${esc(providers[prefs.provider][0])}</h3>
   <p>${c?'동료 기억, 캐릭터 시트, 주인공 이름, 세계관 일부, ':''}현재 상태와 최근 대화 4쌍을 메시지와 함께 전송해요. 추천 답변도 API 사용량에 포함돼요.</p>
   <button class="on" id="enableHubAI">이 대화에서 AI 켜기</button><button onclick="aiSettings()">모델 및 API 설정</button>`)
   modal.querySelector('#enableHubAI').onclick=()=>{room.ai=true;modal.close()}
  }
  get('#speaker').onclick=()=>c?manageAlly(career.contacts.indexOf(c)):social()
  const choices=c?(state.place===3?['조금 더 있다 가자','사진 한 장 찍을까?']:['오늘은 어때?','우리 사이','기억나?']):['동료 선택','임무','상태']
  for(const choice of choices){
   const b=document.createElement('button')
   b.textContent=choice
   b.onclick=()=>choice==='동료 선택'?social():send(choice)
   get('.hubReplies').append(b)
  }
  function draw(){
   if(!root.isConnected)return
   get('#speaker').textContent=speaker+(c?'  ♡ '+c.bond:'')
   mode.textContent=room.ai?'AI ON':'AI OFF'
   mode.title=room.ai?'AI 대화 끄기':'AI 대화 설정'
   text.innerHTML=reply(room.pending?'답변 작성 중…':(room.arrival===state.place&&log.at(-1)?.[1])||(c?line:greeting))
   text.scrollTop=0
   for(const el of root.querySelectorAll('.hubReplies button,#hubSend button,#hubSend input,#talkMode'))el.disabled=!!room.pending
  }
  for(const other of conversations.values())delete other.hubDraw
  room.hubDraw=draw
  get('#hubSend').onsubmit=e=>{
   e.preventDefault()
   const q=input.value.trim()
   if(!q||room.pending)return
   input.value=room.draft=''
   send(q)
  }
  draw()
 })
 window.scrollTo(0,0)
 fitHub()
}
function fitHub(){
 const hub=document.getElementById('immersive'),v=window.visualViewport
 if(!hub||!v)return
 hub.classList.toggle('keyboard',v.height<480)
 hub.style.height=v.height+'px'
 hub.style.top=v.offsetTop+'px'
}
window.visualViewport?.addEventListener('resize',fitHub)
window.visualViewport?.addEventListener('scroll',fitHub)
document.addEventListener('close',e=>{
 if(!flow.hidden&&flow.querySelector('#immersive')&&!document.querySelector('dialog[open]')&&
 (e.target===modal||e.target.id==='comms'))immersiveHub()
},true)
