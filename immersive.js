const hubScenes=[
 ['lobby','게시판에 새 의뢰가 붙었어. 같이 살펴볼까?'],
 ['title','여기서부터는 내 옆에 있어. 준비되면 들어가자.'],
 ['rooftop','여기선 도시가 한눈에 보여. 저 멀리 빛나는 게 보이지?'],
 ['cafe','저기, 강에 노을 비치는 거 보여?\n임무 얘기는 딱 한 잔만큼만 미루자, 우리.']
]
function hubActor(c){
 if(!c)return ''
 const art=companionArt(c),layers=portraitLayers(art)
 if(layers){
  const {x,y,size}=layers.pose
  return `<div class="hubActor sharedPortrait cutout" style="background-image:url('${layers.actor}');transform:translate(${x}%,${y}%) scale(${size/100})"></div>`
 }
 return `<div class="hubActor ${!art&&c.card===0?'sunKnight':'softPortrait'}">${teamPortrait(c)}</div>`
}

document.body.insertAdjacentHTML("beforeend",`<svg style="position:fixed;inset:0 auto auto 0;width:0;height:0;pointer-events:none" width="0" height="0" aria-hidden="true"><defs><clipPath id="knightMask" clipPathUnits="objectBoundingBox"><path clip-rule="evenodd" transform="scale(.00277778 .00138889)" d="M0 201 Q13 212 32 219 L48 197 Q80 178 103 181 L85 184 Q40 165 12 184 L0 202 L0 177 Q31 153 64 164 L0 147 Q27 144 70 161 Q98 162 111 145 L91 156 L104 137 L80 141 L99 118 L81 114 L100 106 L93 101 L112 100 L116 88 L51 80 L111 75 L114 65 L88 47 L119 56 L130 39 L94 0 L140 30 L147 25 L146 0 L160 19 L177 16 L183 0 L191 17 L205 20 L218 0 L216 24 L229 30 L273 0 L240 40 L248 56 L279 45 L253 66 L255 76 L314 80 L249 89 L260 100 L238 88 Q248 107 277 115 L260 115 L278 134 L251 121 Q308 143 308 183 Q298 150 251 139 Q277 153 251 177 Q263 187 294 191 Q354 197 331 231 L355 224 L360 253 L360 720 L0 720 Z M121 81 Q126 36 177 26 L181 40 Q164 45 132 81 Z M190 26 Q236 36 245 81 L236 82 Q205 38 190 43 Z M261 149 Q267 168 250 175 Q277 166 261 149 Z M267 189 Q304 192 326 229 Q342 192 267 189 Z"/></clipPath></defs></svg>`)

function hubBanner(){
 const [image,line]=hubScenes[state.place],c=partner()
 return `<figure id="hubBanner" style="background-image:linear-gradient(0deg,#060e20ce,transparent 58%),url(${image}.png)">
 <h2>${places[state.place]}<small>${glyph("pin")}${esc(state.city)}</small></h2>
 ${c?`<button id="talkPartner" aria-label="${esc(c.name)}와 대화" onclick="chat('동행',partner())">
 ${hubActor(c)}<span class="speech"><b>${esc(c.name)}　›</b>${esc(companionCue(c,state.place,line).split('\n')[0])}</span></button>`:
 '<button class="selectPartner" onclick="social()">＋ 동료 선택</button>'}
 </figure>`
}
// Keep the banner in sync after edits without rebuilding the mission board.
document.addEventListener('close',e=>{
 const banner=flow.querySelector('#hubBanner')
 if(e.target!==modal||!banner||flow.hidden||modal.open)return
 banner.outerHTML=hubBanner()
 motes(flow.querySelector('#hubBanner'),17)
 updateTeamBadge()
},true)

function dramaShell(c,image,status){
 return `<section class="dramaStage" hidden style="--scene:url(${image}.png)">
 ${hubActor(c)}
 <div class="stageTop"><button id="leaveStage" aria-label="장면 닫기">‹</button>
 <div class="sceneLocation"><small>DAY ${career.day} · ${timeLabel()}</small><strong>${esc(status.location)}</strong></div>
 <div class="stageLive"></div><button id="stageHistory">대화 기록</button>
 <button id="stageMore" aria-label="장면 설정" aria-expanded="false">•••</button></div>
 <div class="stageTools" hidden>
 <button id="stageBook">성향과 기억</button>
 <button id="stageFont">글자 크기</button>
 <button id="stagePrivacy">캐릭터 숨기기</button>
 <button id="stageAI">AI 대화</button>
 <small>${esc(providers[prefs.provider][0])}에 기억, 인물 설정, 세계관 일부, 장소, 시간, 임무와 전투 상황와 최근 대화 4쌍을 전송해요.</small>
 </div>
 <section class="stageRead">
 <div class="stageName"><strong></strong><small></small><button id="stageAuto" aria-pressed="false">자동</button><button id="stageLatest">최신</button></div>
 <div class="stageText" aria-live="polite"></div>
 <div class="stageSteps"><button id="stagePrev" aria-label="이전 대사">‹</button><span></span><button id="stageNext">다음  ›</button></div>
 </section></section>`
}
// One conversation, two views. Lumen-style frames are derived from saved turns.
function sceneFrames(log,allyName,playerName){
 const frames=[]
 log.forEach(([q,a],turn)=>{
  frames.push({turn,speaker:playerName||'나',text:q,mine:true})
  for(const raw of a.split('\n')){
   const line=raw.trim()
   if(!line)continue
   const parts=splitDialogueLine(line)
   const spoken=parts&&[allyName,'협회 안내','안내원','협회 안내원'].includes(parts.name)
   const narration=/^\*[^*]+\*$/.test(line)
   frames.push({turn,speaker:spoken?parts.name:narration?'상황':allyName,
    emotion:spoken?parts.emotion:null,text:spoken?parts.speech:line,narration})
  }
 })
 return frames
}
function latestFrame(frames){
 const last=frames.at(-1)
 if(last?.turn==null)return frames.length-1
 const first=frames.findIndex(f=>f.turn===last.turn&&!f.mine)
 return first<0?frames.length-1:first
}
function setupDrama({panel,ally,log,room,opening,input,get,resize,captureThread,restoreThread,dramatic,stamp}){
 const stage=get('.dramaStage'),text=get('.stageText'),tools=get('.stageTools')
 const mode=()=>panel.classList.contains('drama')
 let frames=[],cursor=0,auto=false,timer,typing=false,animation,submitted=false
 function syncAI(){
  get('#stageAI').textContent='AI 대화 · '+(room.ai?'켜짐':'꺼짐')
  get('#stageAI').setAttribute('aria-pressed',String(room.ai))
  get('#stageAI').disabled=!!room.pending
  get('#stageAuto').disabled=!!room.pending
 }
 function stop(){
  clearTimeout(timer);auto=false
  get('#stageAuto').setAttribute('aria-pressed','false')
 }
 function schedule(){
  clearTimeout(timer)
  if(!auto||typing)return
  if(cursor===frames.length-1||text.scrollHeight>text.clientHeight+1)return stop()
  timer=setTimeout(()=>{cursor++;render()},Math.min(8000,1300+frames[cursor].text.length*50))
 }
 function finish(){
  cancelAnimationFrame(animation);typing=false
  const frame=frames[cursor]
  text.innerHTML=esc(frame.text).replace(/\*([^*\n]+)\*/g,'<em>$1</em>')
  schedule()
 }
 function render(animate=true){
  clearTimeout(timer);cancelAnimationFrame(animation)
  const frame=frames[cursor]
  const here=log[frame.turn]?.[2]||stamp
  const image=['lobby','title','rooftop','cafe','skyline'].includes(here.scene)?here.scene:stamp.scene
  stage.style.setProperty('--scene','url('+image+'.png)')
  get('.sceneLocation strong').textContent=here.location
  get('.sceneLocation small').textContent='DAY '+here.day+' · '+here.time
  stage.classList.toggle('dimmed',!!(frame.mine||frame.narration))
  get('.stageName strong').textContent=frame.speaker
  get('.stageName small').textContent=frame.mine?'':here.reward&&!frame.narration?here.reward:frame.emotion||(!frame.narration?'♡ '+(ally.bond||0):'')
  get('.stageSteps span').textContent=(cursor+1)+' / '+frames.length
  get('#stagePrev').disabled=cursor===0
  get('#stageNext').textContent=cursor===frames.length-1?'답장하기  ›':'다음  ›'
  get('#stageLatest').disabled=cursor===latestFrame(frames)
  get('#stageAuto').disabled=cursor===frames.length-1||!!room.pending
  text.scrollTop=0
  const letters=Array.from(frame.text)
  if(!animate||room.pending||calm.matches||letters.length>220)return finish()
  typing=true
  const start=performance.now()
  function reveal(now){
   const n=Math.ceil((now-start)/23)
   if(n>=letters.length)return finish()
   text.textContent=letters.slice(0,n).join('')
   animation=requestAnimationFrame(reveal)
  }
  animation=requestAnimationFrame(reveal)
 }
 function update(){
  syncAI()
  frames=sceneFrames(log,ally.name,state.name)
  const last=log.at(-1)?.[2]
  const same=last&&last.location===stamp.location&&last.context===stamp.context&&last.day===stamp.day
  if(room.pending)frames.push({speaker:ally.name,text:'답변 작성 중…'})
  else if(!frames.length||(!submitted&&dramatic&&!same))frames.push({speaker:ally.name,text:opening})
  cursor=latestFrame(frames)
  if(mode())render()
 }
 function menu(open){
  tools.hidden=!open
  get('#stageMore').setAttribute('aria-expanded',String(open))
  if(open)stop()
 }
 function change(open){
  stop();menu(false)
  if(open)captureThread()
  panel.classList.toggle('drama',open)
  stage.hidden=!open
  if(open&&frames.length)render(false)
  else if(!open){cancelAnimationFrame(animation);typing=false;restoreThread()}
  requestAnimationFrame(()=>{if(panel.open){resize();if(!open)restoreThread()}})
 }
 function jump(index){
  stop();cursor=Math.max(0,Math.min(frames.length-1,index));render()
 }
 function next(){
  stop()
  if(typing)return finish()
  if(cursor<frames.length-1)jump(cursor+1)
  else input.focus({preventScroll:true})
 }
 get('#stagePrev').onclick=()=>jump(cursor-1)
 get('#stageNext').onclick=next
 get('#stageLatest').onclick=()=>jump(latestFrame(frames))
 text.onclick=next
 get('#stageAuto').onclick=()=>{
  if(auto)return stop()
  auto=true;get('#stageAuto').setAttribute('aria-pressed','true');schedule()
 }
 get('#leaveStage').onclick=()=>panel.close()
 get('#stageHistory').onclick=()=>change(false)
 get('#dramaOpen').onclick=()=>change(true)
 get('#stageMore').onclick=()=>menu(tools.hidden)
 stage.addEventListener('click',e=>{if(!e.target.closest('.stageTools,#stageMore'))menu(false)})
 get('#stageBook').onclick=()=>{menu(false);showJournal(ally)}
 get('#stagePrivacy').onclick=e=>{
  const hidden=stage.classList.toggle('privateScene')
  get('.stageLive').hidden=hidden
  e.currentTarget.textContent=hidden?'캐릭터 보기':'캐릭터 숨기기'
  menu(false)
 }
 get('#stageFont').onclick=()=>{
  const big=panel.classList.toggle('largeText')
  get('#stageFont').textContent=big?'기본 글자 크기':'글자 크게'
  menu(false)
 }
 get('#stageAI').onclick=()=>{
  if(devMode){get('.stageTools small').textContent='개발자 모드에서는 외부 AI 호출이 꺼져 있어요.';return}
  get('#chatmode input').click();menu(false)
 }
 get('#thread').addEventListener('click',e=>{
  const line=e.target.closest('.utterance')
  if(!line)return
  const i=[...get('#thread').querySelectorAll('.utterance')].indexOf(line)
  const index=frames.findIndex(f=>f.turn===Math.floor(i/2)&&!!f.mine===line.classList.contains('mine'))
  if(index>=0){cursor=index;change(true)}
 })
 input.addEventListener('focus',()=>{stop();menu(false)})
 panel.addEventListener('keydown',e=>{
  if(!mode()||e.target.closest('textarea,input,button'))return
  if(e.key==='ArrowLeft')jump(cursor-1)
  if(e.key==='ArrowRight')next()
 })
 panel.addEventListener('cancel',e=>{if(!tools.hidden){e.preventDefault();menu(false)}})
 change(dramatic)
 return {update,syncAI,sending(){stop();submitted=true},destroy(){stop();cancelAnimationFrame(animation)}}
}
