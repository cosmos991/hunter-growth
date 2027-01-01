// Existing partners retain the rank used by the old combat formula.
function growth(c,fresh=false){
 if(c.growth)return c.growth
 const starter=c.name==='윤해솔'?1:0
 const rank=fresh?starter:Math.max(starter,hunterRank())
 const cap=c.name==='윤해솔'?5:c.name==='차이준'?4:3+Math.floor(Math.random()*3)
 return c.growth={rank,cap:Math.max(rank,cap),level:1+rank*5,xp:0,weapon:0,skill:0,
  gift:null,awake:false,news:[]}
}
function allyNews(c,text){
 const g=growth(c)
 g.news.unshift({day:career.day,text})
 g.news.length=Math.min(12,g.news.length)
 g.unread=true
 remember(c,'활동',text)
}
function allyLimit(g){return 5*(g.cap+1)}
function examReady(g){return g.rank<g.cap&&g.level>=5*(g.rank+1)+1}
function xpGoal(g){return 80+10*g.level}
function masteryBonus(n){return Math.min(6,Math.floor(Math.sqrt(n/5)))}
function giftPower(gift){return gift?1+gift.rank+gift.quality:0}
function earnAlly(c,xp,weapon,skill){
 const g=growth(c),old=g.level
 g.weapon+=weapon
 g.skill+=skill
 if(g.level>=allyLimit(g))return '레벨 상한'
 g.xp+=xp
 while(g.level<allyLimit(g)&&g.xp>=xpGoal(g)){
  g.xp-=xpGoal(g)
  g.level++
 }
 if(g.level===allyLimit(g))g.xp=0
 return '경험치 +'+xp+(g.level>old?' · Lv.'+g.level+' 상승!':'')
}
function allyVictory(){
 if(!support||!partner())return ''
 const c=partner(),g=growth(c)
 g.active=career.day
 const help=g.request===career.day&&stage===2&&!career.defending
 if(help){
  delete g.request
  remember(c,'지원','함께 위험한 게이트를 돌파했다.',1,2)
  allyNews(c,'덕분에 무사히 돌아왔어. 다음엔 내가 도울게!')
 }
 const text=earnAlly(c,(stage===2?50:24)+report().rank*4+(help?60:0),support.weaponUses||0,support.skillUses||0)
 return '<p>'+esc(c.name)+' · '+text+'<br>무기 숙련 +'+(support.weaponUses||0)+' · 기술 숙련 +'+(support.skillUses||0)+(help?'<br>지원 완료 · 신뢰 +2 · 친밀도 +1':'')+'</p>'
}
// Run once at the end of the day. Taking an exam replaces the solo outing.
function allyDay(c){
 const g=growth(c)
 if(g.injury===career.day){
  delete g.injury
  allyNews(c,'치료 끝! 내일부터 다시 같이 갈 수 있어.')
  return
 }
 if(examReady(g)){
  if(Math.random()<.75){
   g.rank++
   allyNews(c,'승급 시험 통과했어! 이제 '+grades[g.rank]+'급이야.')
  }else allyNews(c,'승급 시험에서 아깝게 떨어졌어. 내일 다시 도전할게.')
  return
 }
 if(c===partner()||g.active===career.day)return
 const roll=Math.random()
 if(roll<.07){
  g.injury=career.day+1
  allyNews(c,'철수하다 다쳤어. DAY '+g.injury+' 하루만 치료받고 올게.')
 }else if(roll<.22){
  g.request=career.day+1
  allyNews(c,'혼자 가기엔 위험해. DAY '+g.request+'에 나와 동행해서 일반 게이트 한 곳을 끝까지 공략해 줄래?')
 }else{
  const team=roll<.56
  const result=earnAlly(c,team?50:36,team?4:3,2)
  allyNews(c,(team?'다른 헌터들과 파티를 맺고':'혼자')+' '+grades[g.rank]+'급 게이트를 공략했어. '+result)
 }
}
function canAwaken(c){
 const g=growth(c)
 return !g.awake&&g.level===allyLimit(g)&&journal(c).trust>=16&&c.bond>=6
}
function awakeningScene(i){
 const c=career.contacts[i]
 if(!canAwaken(c))return
 show(`<section class="growth"><small>개인 사건 · 공명</small><h3>${esc(c.name)}의 한계</h3>
 <p>${isBlade(c)?'붕괴하는 결계 너머로 아직 대피하지 못한 사람들이 보인다. 검을 쥔 손이 떨린다.':'무너진 통로 안쪽에서 구조 신호가 울린다. 마지막 화살에 맺힌 얼음이 힘없이 부서진다.'}</p>
 <p>“여기서 멈추면 또 누군가를 놓쳐. 네 힘을 조금만 빌려줄래?”</p>
 <button class="on" onclick="awakenAlly(${i})">손을 잡고 성장의 힘을 나눈다</button></section>`)
}
function awakenAlly(i){
 const c=career.contacts[i],g=growth(c)
 if(!canAwaken(c))return
 g.awake=true
 g.cap=Math.min(6,g.cap+1)
 const line=isBlade(c)?'검에서 피어난 빛이 거리를 감쌌다. 마지막 한 사람이 넘어올 때까지 결계는 흔들리지 않았다.':'화살이 닿은 자리에 얼음다리가 자라났다. 구조대가 마지막 생존자를 안고 돌아왔다.'
 remember(c,'각성',line)
 persist()
 show('<h2>각성 · '+(isBlade(c)?'불멸의 성벽':'서리의 길')+'</h2>'+line+'<p>잠재 '+grades[g.cap]+'급 · '+(isBlade(c)?'보호 +6':'강화 공격 +10')+'</p><button onclick="allySheet('+i+')">성장 기록</button>')
}
function allyGift(i,rank){
 const c=career.contacts[i],g=growth(c)
 const cost=requirements(isBlade(c)?0:1,rank),stock=gear.stock[rank]
 if(!cost.every((v,j)=>stock[j]>=v)||giftPower(g.gift)>=rank+5)return
 const gift={rank,quality:rollQuality()}
 cost.forEach((v,j)=>stock[j]-=v)
 const improved=giftPower(gift)>giftPower(g.gift)
 if(improved){
  g.gift=gift
  remember(c,'선물',grades[rank]+'급 '+(isBlade(c)?'결계검':'빙결궁')+'을 선물받았다.',1)
 }
 persist()
 allySheet(i,rank,qualityName(gift.quality)+(improved?' · 선물 완료 · 친밀도 +1':' · 기존 장비 유지'))
}
function allySheet(i,rank=hunterRank(),flash=''){
 const c=career.contacts[i],g=growth(c),blade=isBlade(c)
 const cost=requirements(blade?0:1,rank),gift=g.gift
 const canCraft=cost.every((v,j)=>gear.stock[rank][j]>=v)&&giftPower(gift)<rank+5
 const maxed=g.level===allyLimit(g)
 show(`<section class="growth">
 <button class="backToAlly" onclick="manageAlly(${i})">‹ ${esc(c.name)} 관리</button>
 <div class="roster"><div class="partyIcon ${blade?'blade':''}"></div><small>개인 성장　·　잠재 ${grades[g.cap]}급</small>
 <h3>${esc(c.name)}　${grades[g.rank]}급</h3>
 <strong>Lv.${g.level}　${maxed?'MAX':g.xp+' / '+xpGoal(g)+' XP'}</strong>
 <progress max="${xpGoal(g)}" value="${maxed?xpGoal(g):g.xp}"></progress>${allyStatsCard(c)}${c.card==null?'':'<p>'+talent(c.card)+'</p>'}${starPanel(i)}</div>
 <p>${examReady(g)?'오늘 취침 시 승급 시험 · 합격률 75%':g.rank===g.cap?'현재 잠재 등급 도달':'Lv.'+(6+5*g.rank)+'부터 매일 밤 '+grades[g.rank+1]+'급 승급 시험'}</p>
 <small>무기 ${g.weapon}회 · 공격 +${masteryBonus(g.weapon)}<br>기술 ${g.skill}회 · 강화 공격 / 보호 / 회복 +${masteryBonus(g.skill)}<br>4레벨마다 공격 +1 · 승리 시 숙련 반영 · 3턴마다 강화 공격도 기술로 집계</small>
 ${canAwaken(c)?'<button class="on" onclick="awakeningScene('+i+')">개인 사건 · 공명　›</button>':'<p>'+(g.awake?'각성 완료 · '+(blade?'불멸의 성벽':'서리의 길'):'각성 조건 · Lv.'+allyLimit(g)+' / 신뢰 16 / 친밀도 6')+'</p>'}
 <h4>전용 장비 · ${blade?'결계검':'빙결궁'}</h4>
 ${gift?grades[gift.rank]+'급 '+qualityName(gift.quality)+' · 공격 +'+giftPower(gift):'기본 장비'}
 <div class="giftRanks">${[...grades].map((v,r)=>'<button class="'+(r===rank?'on':'')+'" onclick="allySheet('+i+','+r+')">'+v+'</button>').join('')}</div>
 ${materialStrip(rank,cost)}
 <small>공격 +${rank+1} ~ ${rank+5} · 품질 무작위. 재료를 소모하고 더 강한 장비만 선물해요.</small>
 <button class="on" ${canCraft?'':'disabled'} onclick="allyGift(${i},${rank})">${grades[rank]}급 제작 후 선물</button>
 <strong>${flash}</strong>
 <button onclick="social()">동료 목록</button></section>`)
 companionSkin(modal.querySelector('.partyIcon'),c)
 modal.scrollTop=flash?modal.scrollHeight:0
}
function allyStatus(c){
 const g=growth(c)
 return grades[g.rank]+'급 · Lv.'+g.level+(g.injury===career.day?' · 오늘 부상':g.request===career.day?' · 지원 요청':examReady(g)?' · 승급 예정':'')
}
function updatesLabel(){
 const count=career.contacts.filter(c=>c.growth?.unread).length
 return '동료 소식'+(count?' · '+count:'')
}
function allyInbox(){
 const entries=career.contacts.flatMap((c,i)=>growth(c).news.map(n=>({...n,c,i}))).sort((a,b)=>b.day-a.day)
 for(const c of career.contacts)growth(c).unread=false
 persist()
 document.getElementById('allyUpdates').textContent=updatesLabel()
 show(`<section class="growth"><h3>단말 · 동료 소식</h3>
 ${entries.length?'':'<p>아직 소식이 없어요. 동행하지 않는 동료는 취침 시 각자 활동해요.</p>'}
 ${entries.map(({day,text,c,i})=>`<article><small>DAY ${day} · ${esc(c.name)}　${allyStatus(c)}</small><p>${esc(text)}</p>
 <div class="row"><button onclick="chat('단말',career.contacts[${i}])">답장</button><button onclick="allySheet(${i})">성장</button>
 ${growth(c).request===career.day&&c!==partner()&&day===career.day-1?'<button class="on" onclick="joinParty('+i+')">동행</button>':''}</div></article>`).join('')}</section>`)
 modal.scrollTop=0
}
