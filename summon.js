// Card indices are stable references for saved portraits and the recruitment log.
const candidates=[
 ['백하린','여명의 성기사','blade','SSR','백야의 성벽','shield',7,'오늘은 내가 네 새벽을 지킬게.','첫 범람의 마지막 대피조를 지킨 기사. 새벽마다 생존자들의 편지를 읽는다.'],
 ['서은월','월식의 궁수','bow','SSR','월식','burst',12,'저 달이 사라질 때, 내 화살을 따라와.','게이트 너머에서 일곱 해를 잃었다. 도시의 변화를 필름 카메라에 한 장씩 담는다.'],
 ['류설아','빙하의 명사수','bow','SR','설원의 숨결','heal',5,'눈 위엔 발자국이 둘이어야 안심이 돼.','설산 구조대 출신. 첫눈이 오면 실종된 언니를 찾아 다시 산에 오른다.'],
 ['유채린','홍련 검사','blade','SR','홍련참','attack',3,'한 곡 출래? 박자는 내 검에 맞춰.','검무를 추던 무용수. 긴장하면 발끝으로 박자를 세곤 한다.'],
 ['권시연','전류 사수','bow','SR','전격 사격','burst',8,'오차는 0.2초. 나머진 네게 맡길게.','송전탑 관리반 출신. 정전된 도시의 불빛을 되찾는 게 꿈이다.'],
 ['한새봄','숲의 추적자','bow','R','새싹의 노래','heal',3,'돌아오는 길에 꽃이 피도록 해 놨어.','식물원 게이트의 생존자. 길을 잃을 때마다 나무에 작은 이름표를 매단다.'],
 ['오유진','화력 정비사','blade','R','과열','attack',2,'고장 났어? 괜찮아, 더 세게 만들어 줄게!','정비소에서 자란 발명가. 자신의 키만 한 검을 직접 용접했다.'],
 ['문다희','서고의 수호자','blade','R','결계식','shield',3,'이 다음 장은 우리 둘이 써 볼까요?','사라진 도서관에서 금서를 지켜 낸 사서. 길에서 본 마법진까지 꼼꼼히 필사한다.'],
 ['나리안','황야 정찰병','bow','R','모래폭풍','burst',5,'길을 잃었다고? 그럼 모험이 시작된 거지.','모래바람 속에서도 길을 찾는 정찰병. 낡은 수첩에 맛집 지도를 그린다.']
].map(([name,role,style,rarity,skill,stat,bonus,line,bio])=>({name,role,style,rarity,skill,stat,bonus,line,bio}))
function talent(i){
 const a=candidates[i]
 return a.skill+' · '+({shield:'보호',heal:'회복',attack:'공격',burst:'강화 공격'})[a.stat]+' +'+a.bonus
}
const recruitRates={R:72,SR:24,SSR:4}
// Append-only indices keep disabled cards accessible in older recruitment logs.
const baseCount=candidates.length
const customPool=career.customPool??=[]
candidates.push(...customPool)
function activeCards(tier){
 return candidates.flatMap((c,i)=>!c.disabled&&(!tier||c.rarity===tier)?[i]:[])
}
function cardOdds(tier,guaranteed=false){
 const chance=guaranteed?(tier==='SSR'?100:0):recruitRates[tier]
 return +(chance/activeCards(tier).length).toFixed(3)+'%'
}
function addCandidate(person,rarity,line,existing=false){
 if(!Object.hasOwn(recruitRates,rarity))throw Error('희귀도를 확인해 주세요.')
 if(candidates.some(c=>c.name===person.name||existing&&c.ownerId&&c.ownerId===person.id))throw Error('이미 등록된 후보예요.')
 const blade=person.style==='blade'
 if(existing)person.id??=crypto.randomUUID()
 const card={name:person.name,role:person.role||'자유 헌터',style:person.style,bio:person.bio||'함께했던 시간을 소중히 여기는 헌터.',
  rarity,line:line||'기다렸어. 이제 같이 가자.',custom:true,ownerId:existing?person.id:null,
  skill:blade?'수호의 맹세':'별빛 사격',stat:blade?'shield':'burst',
  bonus:(blade?{R:3,SR:5,SSR:7}:{R:5,SR:8,SSR:12})[rarity]}
 customPool.push(card)
 return candidates.push(card)-1
}
function candidateName(i){
 const name=candidates[i].name
 const owner=cardOwner(i)
 if(owner)return owner.name
 let alias=name,n=1
 while(state.name===alias||career.contacts.some(c=>c.name===alias))alias=name+' ('+(n++)+')'
 return alias
}
function cardOwner(i){
 const id=candidates[i].ownerId
 return career.contacts.find(c=>id?c.id===id:c.card===i)
}
function drawCard(force){
 const pity=career.pity||0
 const ticket=Math.random()*100
 const tier=force==='SSR'||pity>=29||ticket<recruitRates.SSR?'SSR':ticket<recruitRates.SSR+recruitRates.SR?'SR':'R'
 const group=activeCards(tier)
 const index=Number.isInteger(force)?force:group[Math.floor(Math.random()*group.length)]
 const rarity=candidates[index].rarity
 if(force==null)career.pity=rarity==='SSR'?0:pity+1
 let c=cardOwner(index)
 const fresh=!c
 let shards=0
 if(fresh){
  c={...candidates[index],id:crypto.randomUUID(),card:index,name:candidateName(index),bond:0}
  career.contacts.push(c)
  const rank={R:0,SR:1,SSR:2}[rarity]
  Object.assign(growth(c,true),{rank,level:1+rank*5,cap:rarity==='R'?4:5})
 }else{
  const g=growth(c)
  if((g.stars||0)<5){g.stars=(g.stars||0)+1;shards=1}
  else shards=3
  career.shards=(career.shards||0)+shards
 }
 return {index,fresh,stars:c.growth.stars||0,shards,day:career.day}
}
function ticketLabel(){return devMode?'무제한':career.tickets+'장'}
function drawBatch(count,force){
 if(![1,10].includes(count)||(!devMode&&(!(career.tickets>=count)||force!=null)))return
 if(force!=null&&force!=='SSR'&&!activeCards().includes(force))return
 if(!devMode)career.tickets-=count
 const batch=Array.from({length:count},()=>drawCard(force))
 career.drawLog=[...batch.slice().reverse(),...(career.drawLog||[])].slice(0,50)
 return batch
}
function starUp(i,stay=false){
 const c=career.contacts[i],g=growth(c)
 if(!(career.shards>=3)||(g.stars||0)>=5)return
 career.shards-=3
 g.stars=(g.stars||0)+1
 persist()
 if(stay)manageAlly(i)
 else allySheet(i)
}
function starPanel(i,stay=false){
 const stars=growth(career.contacts[i]).stars||0
 const shards=career.shards||0
 return `<div class="starPanel"><div><b>돌파　${'★'.repeat(stars)}${'☆'.repeat(5-stars)}</b>
 <small>공용 조각 ${shards}개 보유</small></div>
 <button onclick="starUp(${i},${stay})" ${stars>=5||shards<3?'disabled':''}>${stars>=5?'최대 돌파':shards<3?'조각 '+(3-shards)+'개 부족':'조각 3개로 돌파'}</button>
 <small>단계마다 공격 +2 · 보호와 회복 +1${stars<5&&shards<3?'<br>중복 모집으로 조각 3개를 모으면 돌파할 수 있어요.':''}</small></div>`
}
function cardArt(i){return ['radiant','ember','dawn'][Math.floor(i/3)]
}
function cardPortrait(i){
 const art=companionArt(cardOwner(i),i)
 if(art)return portraitMarkup(art)
 if(candidates[i].custom)return poolPortrait(i)
 const src=cardArt(i)
 return `<span class="cardPortrait" data-preset="${i}" style="background-image:url(${src}.png);background-position:${i%3*50}% 0"></span>`
}
function spotlight(i,headline=''){
 const c=candidates[i]
 return `<div class="spotlight ${c.rarity}">${cardPortrait(i)}<div><b>${c.rarity}　${headline||esc(c.role)}</b><h2>${esc(candidateName(i))}</h2><span>“${esc(c.line)}”</span></div></div>`
}
function inspectCard(i){
 const c=candidates[i],owner=cardOwner(i)
 const ids=activeCards(),pos=ids.indexOf(i)
 show(`<section class="scoutDesk profileArt">
 ${owner?`<button class="manageOwned" onclick="manageAlly(${career.contacts.indexOf(owner)})">동료 관리 · 돌파　★${growth(owner).stars||0}　›</button>`:''}
 ${spotlight(i)}
 <p><strong>${c.ownerId?'보유 동료 · 중복 시 돌파':talent(i)}</strong></p><p>${esc(c.bio)}</p>
 ${owner?`<div class="row"><button onclick="allySheet(${career.contacts.indexOf(owner)})">성장 · ★${growth(owner).stars||0}</button><button class="on" onclick="joinParty(${career.contacts.indexOf(owner)})" ${growth(owner).injury===career.day?'disabled':''}>${owner===partner()?'동행 해제':'동행'}</button></div>`:''}
 <div class="row"><button onclick="inspectCard(${ids[(Math.max(0,pos)+ids.length-1)%ids.length]})">‹ 이전</button><button onclick="recruitDesk()">모집소</button><button onclick="inspectCard(${ids[(pos+1)%ids.length]})">다음 ›</button></div></section>`)
 modal.scrollTop=0
}
function drawEntry({index,fresh,stars,shards,day},j){
 const card=candidates[index]
 return `<button class="reveal ${card.rarity}" style="--delay:${j*85}ms" onclick="inspectCard(${index})">
 ${cardPortrait(index)}<span><b>${card.rarity}</b>　${esc(candidateName(index))}<small>${esc(card.role)} · DAY ${day}</small></span>
 <strong>${fresh?'신규':shards===3?'최대 ★5':'돌파 ★'+stars}${shards?'<small>조각 +'+shards+'</small>':''}</strong></button>`
}
function drawButtons(){
 return `<div class="row">${[1,10].map(n=>`<button class="on" onclick="summon(${n})" ${!devMode&&career.tickets<n?'disabled':''}>${n}회 모집 · ${devMode?'∞':n+'장'}</button>`).join('')}</div>`
}
function summon(n,force){
 const batch=drawBatch(n,force)
 if(!batch)return
 if(devMode)lastTestBatch=batch
 persist()
 page('hub')
 playRecruitment(batch,()=>showRecruitResults(batch))
}
function showRecruitResults(batch){
 const best=batch.reduce((a,b)=>recruitRates[candidates[b.index].rarity]<recruitRates[candidates[a.index].rarity]?b:a)
 show(`<section class="scoutDesk results"><h3>모집 완료　<small>남은 모집권 ${ticketLabel()}</small></h3>
 <button class="manageOwned" onclick="manageAlly(${career.contacts.indexOf(cardOwner(best.index))})">${esc(candidateName(best.index))} 관리 · 돌파　›</button>
 <div onclick="inspectCard(${best.index})">${spotlight(best.index,best.fresh?'신규 영입':'돌파 ★'+best.stars)}</div>
 ${devMode?'<div class="row"><button onclick="replayTest()">연출 다시 보기</button><button onclick="devPanel()">개발자 모드</button></div>':''}
 ${batch.map(drawEntry).join('')}
 <button class="on" onclick="recruitDesk()">모집소로</button><button onclick="social()">동료 관리</button></section>`)
 modal.scrollTop=0
}
function recruitDesk(){
 const left=30-(career.pity||0)
 show(`<section class="scoutDesk">
 <button class="manageOwned" onclick="social()">동료 관리 · 돌파　›</button>
 <div class="recruitArt"><button onclick="inspectCard(0)">${cardPortrait(0)}</button><button onclick="inspectCard(1)">${cardPortrait(1)}</button><div><b>백야와 월식</b><small>SSR　백하린　✦　서은월</small></div></div>
 <div class="row"><strong>모집권 ${ticketLabel()}</strong><small>공용 조각 ${career.shards||0}개</small></div>
 <p>최대 ${left}회 안에 SSR 확정</p>
 <progress max="30" value="${30-left}"></progress>
 <small>이야기 시작 시 10장 · 일반 게이트 공략마다 1장<br>R 72%　SR 24%　SSR 4%<br>SSR 없이 29회 모집하면 다음 1회는 SSR 확정. SSR을 뽑으면 횟수가 초기화돼요.</small>
 <p>중복 시 자동 돌파와 공용 조각 1개를 얻어요. 이미 ★5라면 조각 3개를 받아요.</p>
 <small>돌파마다 공격 +2 · 보호와 회복 +1<br>조각 3개로 원하는 동료를 한 단계 돌파할 수 있어요.</small>
 ${drawButtons()}
 ${devMode?'<button onclick="devPanel()">개발자 모드 · 지정 모집</button>':''}
 <button id="poolManage" onclick="poolMenu()">＋ 내 후보 추가 · 모집 명단 관리</button>
 <details open><summary>후보별 확률 · ${activeCards().filter(i=>cardOwner(i)).length} / ${activeCards().length}명 보유</summary>
 <small>평소 확률 기준 · 확정 모집 시 SSR ${activeCards('SSR').length}명 각 ${cardOdds('SSR',true)}<br>R은 F급, SR은 E급, SSR은 D급으로 시작해요.</small>
 <div class="cardGrid">${activeCards().map(i=>{const {rarity,role}=candidates[i];return `<button class="${rarity}" onclick="inspectCard(${i})">${cardPortrait(i)}<b>${rarity} ${cardOdds(rarity)}</b><br>${esc(candidateName(i))}<small>${esc(role)}<br>${cardOwner(i)?'보유 ★'+(cardOwner(i).growth?.stars||0):'미보유'}</small></button>`}).join('')}</div></details>
 <details><summary>최근 모집 기록 · 최대 50회</summary>${career.drawLog?.length?career.drawLog.map(e=>drawEntry(e,0)).join(''):'아직 모집 기록이 없어요.'}</details>
 </section>`)
 modal.scrollTop=0
}
