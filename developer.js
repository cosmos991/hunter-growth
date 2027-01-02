let lastTestBatch,devPick=0
function toggleDeveloper(){
 const url=new URL(location.href)
 if(devMode)url.searchParams.delete('dev')
 else url.searchParams.set('dev','1')
 location.replace(url)
}
function startDeveloper(){
 document.body.classList.add('testing')
 document.getElementById('storyList').hidden=true
 document.getElementById('devStart').textContent='테스트 종료'
 state.name||='테스트 헌터'
 state.place=0
 if(career.exam){
  delete state.gate;delete state.report;delete state.activeTitle
  career.exam=false
 }
 delete career.raid;delete career.line;delete state.field
 career.defending=false
 const scene=new URLSearchParams(location.search).get('scene')
 if(scene==='cafe'||scene==='association'){
  if(!cardOwner(0))drawCard(0)
  career.partner=cardOwner(0).id
  if(scene==='cafe'){state.place=3;career.minute=1122}
  else career.minute=480
  return page('hub')
 }
 page('hub')
 devPanel()
}
function devPanel(message=''){
 if(!devMode)return
 const cards=activeCards()
 if(!cards.includes(devPick))devPick=cards[0]
 const others=career.contacts.flatMap((c,i)=>c.card==null?[i]:[])
 show(`<section class="devTools">
 <div class="row"><h3>개발자 모드</h3><button onclick="toggleDeveloper()">테스트 종료</button></div>
 <small>저장본 복사 · 외부 AI 꺼짐<br>새로고침하거나 종료하면 테스트 변경 사항이 사라져요.</small>
 <div id="devNotice" role="status">${esc(message)}</div>
 <h4>동료 모집　<span>모집권 ∞</span></h4>
 <div class="row"><button onclick="summon(1)">일반 1회</button><button onclick="summon(10)">일반 10회</button></div>
 <div class="row"><button class="gold" onclick="summon(1,'SSR')">SSR 확정 1회</button><button class="gold" onclick="summon(10,'SSR')">SSR 확정 10회</button></div>
 <div class="devChoice"><div id="devFace"></div><div><label for="devSelect">지정 동료</label>
 <select id="devSelect" onchange="pickTestCard(Number(this.value))">${cards.map(i=>`<option value="${i}" ${devPick===i?'selected':''}>${candidates[i].rarity} · ${esc(candidateName(i))}</option>`).join('')}</select>
 <small id="devInfo"></small></div></div>
 <div class="row"><button class="on" onclick="summon(1,devPick)">지정 뽑기</button><button onclick="testMax()">★5 돌파</button></div>
 <div class="row"><button onclick="replayTest(true)">지정 연출만 보기</button><button onclick="replayTest()" ${lastTestBatch?'':'disabled'}>직전 연출 재생</button></div>
 <small>확정·지정 뽑기는 천장 횟수를 유지해요. 미보유 동료는 ★5 돌파 시 바로 영입돼요.</small>
 <button onclick="poolMenu()">＋ 내 모집 후보 관리</button>
 ${others.length?`<div class="row"><select id="devOther" aria-label="기타 보유 동료">${others.map(i=>`<option value="${i}">${esc(career.contacts[i].name)}</option>`).join('')}</select><button onclick="testMax(Number(document.getElementById('devOther').value))">보유 동료 ★5</button></div>`:''}
 <button onclick="career.devSP=80;skillWindow()">스킬 트리 · 테스트 SP 80</button>
 <h4>장비 테스트</h4><button onclick="testGrant('loadout')">전설 7부위 · 신화 무기 · 가공 재료 지급</button>
 <h4>레이드 테스트</h4>
 <button onclick="testGrant('raid')">현재 등급 도전권 · 보스 재료 지급</button>
 <button onclick="raidHall()">레이드 열기</button>
 <h4>재화와 재료</h4>
 <div class="row"><button onclick="testGrant('cash')">100만 원</button><button onclick="testGrant('stone')">마석 세트</button><button onclick="testGrant('stock')">제작 재료</button></div>
 <small>속성별 원석 1,000개와 가루 5,000개 · 전 등급 재료 각 500개</small>
 <div class="row"><button onclick="social()">동료 관리</button><button onclick="modal.close();smith()">장비 공방</button></div>
 </section>`)
 pickTestCard(devPick)
 modal.scrollTop=0
}
function pickTestCard(i){
 devPick=i
 const owner=cardOwner(i)
 document.getElementById('devFace').innerHTML=cardPortrait(i)
 document.getElementById('devInfo').textContent=owner?'보유 · ★'+(owner.growth?.stars||0):'미보유'
}
function replayTest(selected=false){
 if(!devMode)return
 const batch=selected?[{index:devPick,fresh:true,stars:0}]:lastTestBatch
 if(!batch)return
 modal.close()
 playRecruitment(batch,()=>devPanel('연출 재생 완료 · 획득 및 소모 없음'),true)
}
function testMax(other){
 if(!devMode)return
 if(other==null&&!cardOwner(devPick))drawBatch(1,devPick)
 const c=other==null?cardOwner(devPick):career.contacts[other]
 growth(c).stars=5
 page('hub')
 devPanel(c.name+' · ★5 돌파 완료')
}
function testGrant(type){
 if(!devMode)return
 let message
 if(type==='loadout'){
  if(bag.items.length>92)return devPanel('가방 8칸이 필요해요.')
  for(let i=0;i<8;i++)registerItem(mint(Math.min(6,i),hunterRank(),i===0?state.arm:i===2?3:9,i?4:5))
  gear.dust+=200;bag.shards+=100;gear.gems=gear.gems.map(v=>v+8);message='가방에 장비 8개와 가공 재료 지급 완료'
 }else if(type==='raid'){
  const stock=raidStock(hunterRank())
  stock.tickets+=3;stock.parts=stock.parts.map(n=>n+100)
  message='도전권 +3 · 전용 재료와 증표 +100'
 }else if(type==='cash'){
  career.cash+=1000000
  message='잔액 '+won(career.cash)
 }else if(type==='stone'){
  gear.gems=gear.gems.map(n=>n+1000)
  gear.dust+=5000
  message='속성별 원석 +1,000 · 가루 +5,000'
 }else if(type==='stock'){
  gear.stock=gear.stock.map(row=>row.map(n=>n+500))
  message='F~S급 제작 재료 각 +500'
 }else return
 persist()
 document.getElementById('devNotice').textContent=message
 modal.scrollTop=0
}
