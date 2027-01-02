// Adapted from cosmos991/lumen public/dialogue.js
// One parser for speaker detection and display; dialogue punctuation stays in the speech.
function splitDialogueLine(line){
 const match=String(line).match(/^\s*(?:\*\*)?([^:：|｜\n]{1,40}?)(?:\*\*)?\s*([:：|｜])\s*(.*)$/);
 if(!match)return null;
 const name=match[1].trim();if(!name||/^[-\s]+$/.test(name))return null;
 let speech=match[3],emotion=null;
 if(['|','｜'].includes(match[2])){
  const separator=speech.search(/[|｜]/);
  if(separator>=0){const label=speech.slice(0,separator).trim();if(label.length&&label.length<=40&&!/^["'“”‘’]/.test(label)){emotion=label;speech=speech.slice(separator+1).trimStart()}}
 }
 return {name,speech,emotion};
}

let lastFight
const conversations=new Map()
function chatLine(text,mine=false,speaker="협회 안내"){
 const marked=s=>esc(s).replace(/\*([^*\n]+)\*/g,'<em>$1</em>')
 const parts=text.split('\n').map(line=>{
  const parsed=!mine&&splitDialogueLine(line)
  if(!parsed||![speaker,'협회 안내','안내원','협회 안내원'].includes(parsed.name))return marked(line)
  return (parsed.emotion?'<small>'+esc(parsed.emotion)+'</small> ':'')+marked(parsed.speech)
 })
 return '<div class="utterance'+(mine?' mine':'')+'">'+(mine?'':'<b>'+esc(speaker)+'</b>')+'<p>'+parts.join('<br>')+'</p></div>'
}

function chat(context,ally,inline){
 if(ally&&!ally.id){ally.id=crypto.randomUUID();persist()}
 const key=ally?'ally:'+ally.id:context
 const speaker=ally?.name||'협회 안내'
 const reply=text=>chatLine(text,false,speaker)
 const active=context==='전투 중',after=context==='전투 후',field=active||after
 const weapon=field?w:state.arm
 const status={context,location:field?titleOfGate():context==='휴식'?'루프톱 카페':places[state.place],mission:state.job?titleOfGate():null,weapon:arms[weapon][0],
  ...(active?{enemy:enemy(),hp:h,enemyHP:e,turn:t}:after?lastFight:{fatigue:career.fatigue,injured:career.injured})}
 if(ally)Object.assign(status,{allyStatus:allyStatus(ally),latestActivity:growth(ally).news[0],player:state.name,world:state.world.slice(0,350)})
 const room=conversations.get(key)||{draft:JSON.parse(storyStorage.riftDrafts||'{}')[key]||'',ai:false}
 conversations.set(key,room)
 const log=state.chats[key]??=[]
 const place=esc(status.location)
 const intro=active?status.enemy+' 출현 · '+t+'턴':after?status.result+' · '+status.turn+'턴':state.job?'진행 중 · '+status.mission:'수주한 임무가 없습니다.'
 if(ally&&active)status.support=forecast()?.action?.name||'대기'
 const battleReply=active?'이번 턴엔 '+status.support+' 준비할게. '+status.enemy+' 체력은 '+status.enemyHP+' 남았어.':after?(h?'좋아, '+status.enemy+' 상대하느라 고생했어.':'일단 물러나자. 부상부터 치료해야겠어.'):''
 const greeting=ally&&field?battleReply:ally?(context==='데이트'?'오늘은 어디부터 가 볼까?':'왔어? 오늘은 무슨 일이야?'):active?'교신 연결됐습니다. 현재 체력과 적의 상태를 확인해 드릴게요.':after?(h?'무사하셔서 다행이에요. 전투 기록을 확인할까요?':'부상이 확인됐어요. 호텔에서 쉬거나 집에서 푹 주무세요.'):'안녕하세요, '+(state.name||'헌터')+' 님. 무엇을 확인할까요?'
 const scene=field?'skyline':context==='휴식'?'cafe':['lobby','title','rooftop','cafe'][state.place]
 const dramatic=ally&&context!=='단말'
 const opening=!dramatic||field?greeting:context==='휴식'?'우리 조금만 더 얘기하다 갈까?':context==='데이트'?greeting:companionCue(ally,state.place,hubScenes[state.place][1])
 const stamp={scene,context,location:status.location,day:career.day,time:typeof timeLabel==='function'?timeLabel():''}
 async function send(q){
  if(!q||room.pending)return
  let answer=/체력|상태|전투/.test(q)?field?intro+' · 헌터 '+status.hp+' HP · '+status.enemy+' '+status.enemyHP+' HP':'피로 '+career.fatigue+' / 100 · '+(career.injured?'부상':'정상'):
   /위치|어디/.test(q)?state.city+' · '+status.location:
   /무기|숙련/.test(q)?status.weapon+' · 사용 '+xp[weapon]+'회':
   /임무|게이트|의뢰/.test(q)?field?status.location+' · '+intro:status.mission?status.mission+' 의뢰 진행 중입니다. 게이트 앞에서 입장하세요.':'협회에서 임무 리스트를 받아 수주하세요.':
   '자동 안내에서는 임무, 위치, 무기, 상태를 확인할 수 있어요. 자유 대화는 AI를 켜 주세요.'
  const offlineHint='자유 대화를 하려면 AI를 켜 주세요.'
  if(ally)answer=field&&/전황|전투|체력|작전/.test(q)?battleReply:/기억|약속/.test(q)?recall(ally):/소개/.test(q)?ally.bio||'우린 같이 쉬었던 사이잖아.':/사이/.test(q)?'우린 '+relation(ally)+'야. 같이 공략한 게이트가 '+journal(ally).clears+'개나 돼.':/안녕/.test(q)?'반가워, '+state.name+'! 오늘 컨디션은 어때?':offlineHint
  if(ally&&!field){
   if(q==='조금 더 있다 가자')answer=career.minute>=1140?'좋아. 조금만 더 야경을 보고 가자.':'좋아. 잠깐 더 쉬었다 가자.'
   if(q==='사진 한 장 찍을까?')answer='그럼 같이 찍자. 조금만 더 이쪽으로 와 봐.'
   if(q==='오늘은 어때?')answer=career.injured?'네 부상이 걱정돼. 오늘은 푹 쉬자.':'좋아. 이렇게 너랑 잠깐 숨 돌릴 시간도 있고.'
  }
  const profile=ally&&talkProfile(ally)
  let reaction=ally?localReaction(ally,q,context):'neutral'
  if(profile&&reaction!=='neutral')answer=reaction==='warmth'?profile.warmLine:profile.trustLine
  if(ally&&!field&&reaction==='neutral'&&answer===offlineHint){
   if(/임무|의뢰|게이트/.test(q))answer=status.mission?status.mission+'에 갈 준비 중이야. 장비는 다 챙겼어?':'아직 받은 의뢰가 없어. 협회 게시판을 확인해 볼까?'
   else if(/어디|장소/.test(q))answer=context==='단말'?'단말에 찍힌 네 위치는 '+status.location+'인데, 맞아?':'여긴 '+status.location+'. 조금 더 머물까?'
   else if(/피로|상태|다쳤/.test(q))answer=career.injured?'다친 채로 무리하지 말자. 호텔에서 치료받는 건 어때?':career.fatigue>=80?'얼굴이 많이 지쳐 보여. 쉬어 가자.':'아직은 괜찮아. 너는 어때?'
  }
  let success=true,reward
  if(room.ai){
   room.pending=q;room.draw?.()
   const history=log.slice(-4).map(pair=>pair.slice(0,2).map(line=>line.slice(0,ally?135:230)))
   try{
    const snapshot=ally?talkSituation(ally,status,stamp,opening,log):status
    if(ally)snapshot.ally=memoryContext(ally,q)
    const payload={q,status:snapshot,history}
    let data=JSON.stringify(payload)
    while(ally&&data.length>6500&&history.length){history.shift();data=JSON.stringify(payload)}
    if(ally&&data.length>6500){
     snapshot.ally.notes=snapshot.ally.notes.slice(0,2)
     snapshot.ally.memories=snapshot.ally.memories.slice(0,2)
     data=JSON.stringify(payload)
    }
    const result=await askAI('chat',{partner:!!ally,input:data})
    answer=result.text
    if(ally)reaction=result.reaction||'neutral'
   }
   catch(err){success=false;answer=(aiErrors.missing===err.message?err.message:'AI 연결 실패')+' · '+answer}
   finally{room.pending=null}
  }
  if(success&&ally){
   reward=rememberTalk(ally,context,status.location,q,reaction,stamp.day)
   refreshRelations()
  }
  log.push(ally?[q,answer,{...stamp,reward}]:[q,answer]);if(log.length>50)log.shift()
  persist();room.draw?.()
 }
 if(inline)return inline({room,log,speaker,reply,send,greeting})
 // The browser can scroll the page and the underlying dialog independently
 // while focusing the composer or returning focus as the keyboard closes.
 const origin={x:window.scrollX,y:window.scrollY,view:flow.firstElementChild,
  parent:modal.open?modal.firstElementChild:null,top:modal.scrollTop}
 const panel=document.createElement('dialog')
 panel.id='comms'
 panel.setAttribute('aria-label',context+' 대화')
 panel.innerHTML=`${ally?dramaShell(ally,scene,status):''}<div class="commsBar"><button aria-label="대화 닫기" autofocus>‹</button><div><b>${esc(speaker)}</b><small>${context} · 연결됨</small></div>${ally?'<button id="bookLink">기억</button><button id="dramaOpen">장면 보기</button>':''}<button id="compact" aria-pressed="false">본문 확대</button></div>
 <div class="chatScene" style="background-image:linear-gradient(transparent,#071021f7),url(${scene}.png)">
 <small>DAY ${career.day}　 ${timeLabel()}</small><strong>${glyph('pin')} ${place}</strong><span ${ally?'data-relation="'+career.contacts.indexOf(ally)+'"':''}>${esc(intro)}</span></div>
 <div id="thread" role="log" aria-label="대화 기록"></div>
 <div class="compose">
 <div class="suggest">${(ally&&field?['전황','기억나?','우리 사이']:dramatic&&scene==='cafe'?['조금 더 있다 가자','사진 한 장 찍을까?']:ally?['안녕','기억나?','우리 사이','자기소개']:field?['체력','전투 기록','무기']:['임무','위치','무기','상태']).map(v=>'<button>'+v+'</button>').join('')}</div>
 <label id="chatmode"><input type="checkbox" ${room.ai?'checked':''}> ${providers[prefs.provider][0]} · ${ally?'기억·인물 설정·세계관 일부·장소·시간·임무와 전투 상황':'현재 상태'}와 최근 대화 4쌍 전송</label>
 <form id="send"><button type="button" aria-label="행동 묘사 삽입">✧</button><textarea rows="1" maxlength="500" aria-label="메시지" placeholder="대화 또는 *행동* 입력"></textarea><button aria-label="전송">${glyph('send')}</button></form></div>`
 document.body.append(panel)
 const get=s=>panel.querySelector(s)
 let stage
 const thread=get('#thread'),form=get('form'),input=get('textarea'),toggle=get('input')
 if(ally){
  const portrait=document.createElement('div')
  portrait.className='chatAlly'+(isBlade(ally)?' blade':'')
  companionSkin(portrait,ally)
  get('.chatScene').append(portrait)
  get('#bookLink').onclick=()=>showJournal(ally)
  refreshRelations()
 }
 // null follows new messages. A numeric offset means the reader scrolled up.
 function captureThread(){
  if(!thread.clientHeight)return
  room.readTop=thread.scrollHeight-thread.clientHeight-thread.scrollTop<=4?null:Math.max(0,thread.scrollTop)
 }
 function restoreThread(){
  if(thread.clientHeight)thread.scrollTop=room.readTop??thread.scrollHeight
 }
 thread.addEventListener('scroll',captureThread)
 function resize(){
  input.style.height='auto'
  input.style.height=input.scrollHeight+'px'
  if(room.draft!==input.value){
   room.draft=input.value
   try{
    const drafts=JSON.parse(storyStorage.riftDrafts||'{}')
    if(room.draft)drafts[key]=room.draft
    else delete drafts[key]
    storyStorage.riftDrafts=JSON.stringify(drafts)
   }catch{input.title='저장 공간이 부족해 이 탭에서만 초안을 보관해요.'}
  }
 }
 function viewport(){
  const v=window.visualViewport
  panel.style.height=(v?.height||innerHeight)+'px'
  panel.style.top=(v?.offsetTop||0)+'px'
  panel.classList.toggle('short',panel.clientHeight<520)
  restoreThread()
 }
 function draw(){
  thread.innerHTML=log.map(([q,a,meta])=>chatLine(q,true)+reply(a)+(meta?.reward?'<small class="rapportNotice">'+esc(meta.reward)+'</small>':'')).join('')+
   (room.pending?chatLine(room.pending,true)+'<span class="typing">답변 작성 중…</span>':!log.length?reply(opening):'')
  for(const control of panel.querySelectorAll('.suggest button,form button,textarea'))control.disabled=!!room.pending
  restoreThread()
  stage?.update()
 }
 if(ally)stage=setupDrama({panel,ally,log,room,opening,input,get,resize,captureThread,restoreThread,dramatic,stamp})
 room.draw=draw
 panel.onclose=()=>{
  window.visualViewport?.removeEventListener('resize',viewport)
  window.visualViewport?.removeEventListener('scroll',viewport)
  if(room.draw===draw)delete room.draw
  stage?.destroy()
  panel.remove()
  function restoreOrigin(){
   if(document.querySelector('#comms[open]')||origin.view!==flow.firstElementChild)return
   if(origin.parent&&modal.open&&origin.parent===modal.firstElementChild)modal.scrollTop=origin.top
   if(window.scrollY!==origin.y||window.scrollX!==origin.x)
    window.scrollTo({left:origin.x,top:origin.y,behavior:'instant'})
  }
  restoreOrigin()
  requestAnimationFrame(restoreOrigin)
 }
 get('.commsBar button').onclick=()=>panel.close()
 get('#compact').onclick=event=>{
  captureThread()
  const on=panel.classList.toggle('compact')
  event.currentTarget.textContent=on?'배경 보기':'본문 확대'
  event.currentTarget.setAttribute('aria-pressed',String(on))
  restoreThread()
 }
 input.value=room.draft
 input.oninput=resize
 toggle.onchange=()=>{room.ai=toggle.checked;stage?.syncAI()}
 form.querySelector('button').onclick=()=>{
  const start=input.selectionStart,end=input.selectionEnd
  if(input.value.length>498)return
  input.setRangeText('*'+input.value.slice(start,end)+'*',start,end)
  input.focus({preventScroll:true});input.setSelectionRange(start+1,end+1);resize()
 }
 input.onkeydown=ev=>{
  if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing&&ev.keyCode!==229){
   ev.preventDefault();form.requestSubmit()
  }
 }
 for(const button of panel.querySelectorAll('.suggest button'))button.onclick=()=>{
  input.value=button.textContent;resize();input.focus({preventScroll:true})
 }
 form.onsubmit=async event=>{
  event.preventDefault()
  const q=input.value.trim()
  if(!q||room.pending)return
  room.readTop=null
  input.value='';resize();stage?.sending()
  await send(q)
 }
 panel.showModal()
 window.visualViewport?.addEventListener('resize',viewport)
 window.visualViewport?.addEventListener('scroll',viewport)
 viewport();resize();draw()
}
