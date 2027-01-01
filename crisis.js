// Calendar advances only when the hunter sleeps. Board refreshes never roll an incident.
const districts=['강변 대교','중앙 환승역','북부 관측소','구도심 광장']
function newCrisis(day,number){
 return {start:day,number,element:(number-1)%4,days:0,progress:0,phase:'warning',log:['DAY '+day+'　첫 이상 파동 감지']}
}
function crisis(){
 return career.crisis??=newCrisis(career.day,1)
}
function crisisDay(){return career.day-crisis().start+1}
function district(){return districts[crisis().element]}
function breachOdds(){
 const incident=crisis(),day=crisisDay()
 if(incident.phase!=='warning'||day<2)return 0
 if(day>=6)return 100
 return Math.max(0,15+(day-2)*20-incident.progress*10)
}
function advanceCrisis(){
 const event=crisis(),odds=breachOdds()
 if(crisisDay()>=7){
  career.lastCrisis=settleCrisis()
  career.crisis=newCrisis(career.day+1,event.number+1)
  return true
 }else if(odds>0&&Math.random()*100<odds){
  event.phase='breach'
  const rank=hunterRank(),id=rankBoss(rank)
  event.boss={id,el:event.element,hp:205+rank*43,power:rank}
  event.report={risk:5,potential:5,rank,penalty:0,chance:0,surge:false}
  event.log.unshift('DAY '+(career.day+1)+'　방어선 붕괴 · 범람 발생')
 }
}
function phaseTitle(){
 return {warning:crisisDay()===1?'이상 파동':'위험도 상승',breach:'게이트 범람',prevented:'범람 저지',defended:'방어 성공'}[crisis().phase]
}
const crisisGrades=[
 [90,'S',14],[70,'A',10],[50,'B',6],[30,'C',4],[10,'D',2],[0,'F',0]
]
const crisisBadges={
 prevented:'균열 봉쇄자',defended:'도시의 방패',perfect:'개근 헌터',elite:'최정예 헌터'
}
function crisisRating(){
 const event=crisis(),days=event.days
 const bonus=event.phase==='prevented'?30:event.phase==='defended'?20:0
 const score=days*10+bonus
 const [,grade,total]=crisisGrades.find(([min])=>score>=min)
 const paid=event.paid||0
 return {days,bonus,score,grade,paid,reward:Math.max(0,total-paid)}
}
function settleCrisis(){
 const event=crisis(),rating=crisisRating()
 const badges=career.crisisBadges??={}
 const earned=[]
 function award(key){
  if(!badges[key]){
   badges[key]=event.number
   earned.push(key)
  }
 }
 if(event.phase==='prevented'||event.phase==='defended')award(event.phase)
 if(rating.days===7)award('perfect')
 if(rating.grade==='S')award('elite')
 gear.gems[event.element]+=rating.reward
 gear.dust+=rating.reward
 return {...rating,number:event.number,start:event.start,element:event.element,earned,
  phase:event.phase==='breach'?'협회 긴급 진압':phaseTitle()}
}
function stabilize(phase){
 const event=crisis()
 event.phase=phase
 event.log.unshift('DAY '+career.day+'　'+phaseTitle())
 return '<br><strong>'+phaseTitle()+'</strong> · 평가 +'+crisisRating().bonus+'점<br>남은 기간에도 매일 게이트를 공략하면 기여도가 올라요.'
}
function crisisClear(){
 const event=crisis()
 if(event.lastClear===career.day)return ''
 event.lastClear=career.day
 event.days++
 const sealing=event.phase==='warning'
 if(sealing)event.progress++
 event.log.unshift('DAY '+career.day+'　'+titleOfGate()+' 공략 · +10점')
 return '<br>도시 기여 +10점'+(sealing?' · 봉쇄 '+event.progress+'/3':'')+
  (sealing&&event.progress===3?stabilize('prevented'):'')
}
function ratingPanel(r,final=false){
 const next=crisisGrades.findLast(([min])=>r.score<min)
 return `<div class="incidentScore"><b>${r.grade}</b><div>${final?'최종':'예상'} 평가 · ${r.score}점
 <small>공략 ${r.days}일 × 10점　대응 +${r.bonus}점</small></div>
 <meter min="0" max="100" value="${r.score}"></meter>
 ${!final&&next?'<small>'+next[1]+'까지 '+(next[0]-r.score)+'점</small>':''}</div>
 <p>${final?'지급':'예상 보상'} · ${r.reward?stone(r.element??crisis().element)+' 원석 ×'+r.reward+' · 가루 ×'+r.reward:'없음'}</p>
 ${r.paid?'<small>이전 버전에서 받은 원석과 가루 각 '+r.paid+'개를 반영했어요.</small>':''}`
}
function crisisResult(){
 const r=career.lastCrisis
 show(`<section class="crisisReport"><div class="crisisArt"><small>제${r.number}차 도시 경보 · DAY ${r.start} – ${r.start+6}</small>
 <h3>${districts[r.element]} · 작전 종료</h3>${r.phase}</div>
 ${ratingPanel(r,true)}
 <h4>신규 업적</h4>${r.earned.length?r.earned.map(key=>'<p class="incidentBadge">✦　'+crisisBadges[key]+'</p>').join(''):'<small>이번 작전에서 새로 얻은 업적이 없어요.</small>'}
 <button class="on" onclick="crisisReport()">현재 사건 보기</button></section>`)
 modal.scrollTop=0
}
function crisisInfo(){
 const event=crisis()
 if(event.phase==='breach')return '긴급 방어전 · '+(8-crisisDay())+'일 남음'
 if(event.phase==='warning')return '봉쇄 '+event.progress+'/3 · 내일 범람 '+breachOdds()+'%'
 return '안정화 순찰 · DAY '+(event.start+6)+' 종료'
}
function crisisCard(){
 const event=crisis()
 return `<button id="crisisCard" class="${event.phase}" onclick="crisisReport()">
 <small>도시 경보　${crisisDay()} / 7일　·　${district()} · 예상 ${crisisRating().grade}</small>
 <b>${phaseTitle()}　›</b><span>${crisisInfo()}</span></button>`
}
function crisisReport(){
 const event=crisis(),active=event.phase==='warning',breach=event.phase==='breach'
 show(`<section class="crisisReport"><div class="crisisArt"><small>제${event.number}차 도시 경보　·　DAY ${event.start} – ${event.start+6}</small>
 <h3>${district()} · ${phaseTitle()}</h3><b>${crisisInfo()}</b></div>
 ${active?`<p>${esc(state.city)}의 ${district()} 근처에서 ${elements[event.element]} 파동이 감지됐어요. 서로 다른 3일에 게이트를 한 곳씩 공략해 범람을 막으세요.</p>
 <strong>오늘의 봉쇄　${event.lastClear===career.day?'완료':'미완료'}</strong>
 <p>2일째부터 일반 게이트 위험도 +1, 적 공격력 +2. 3일째부터 매일 아침 범람 확률이 15%, 35%, 55%, 75%로 올라요. 봉쇄 1회당 10%p 감소하며 7일째에는 미저지 시 반드시 범람해요.</p>
`:
 breach?`<p>마수가 도심에 진입했어요. 일반 게이트 위험도 +2, 적 공격력 +4. 작전 종료 전까지 우두머리를 처치해 주세요.</p>
 <div class="target">${sprite(event.boss.id)}<div>${stone(event.element)} ${beasts[event.boss.id][0]}<small>HP ${event.boss.hp} · 방어전 1전</small></div></div>
 <p>기한이 지나면 협회가 진압하고 공략 일수만 평가해요.</p>
 <button class="on" onclick="beginDefense()" ${requesting?'disabled':''}>긴급 방어전 · 2시간 / 피로 +18</button><small>진행 중인 의뢰는 그대로 유지돼요.</small>`:
 '<p>위험도와 적 공격력이 정상으로 돌아왔어요. 남은 기간에도 게이트를 공략해 도시를 지켜주세요.</p>'}
 ${ratingPanel(crisisRating())}
 <strong>DAY ${event.start+6} 취침 시 평가 확정</strong>
 <small>오늘 공략 ${event.lastClear===career.day?'완료':'미완료'} · 일반 게이트 하루 첫 공략 +10점<br>범람 저지 +30점 또는 방어 성공 +20점</small>
 <details><summary>평가 기준과 업적</summary>
 ${crisisGrades.map(([min,g,n])=>'<small>'+g+'　'+min+'점 이상 · 원석과 가루 각 '+n+'개</small>').join('')}
 <h4>업적 도감</h4>
 ${Object.entries(crisisBadges).map(([key,name])=>{
 const first=career.crisisBadges?.[key]
 const rule={prevented:'범람 저지',defended:'방어 성공',perfect:'7일 모두 공략',elite:'S 평가'}[key]
 return '<small class="'+(first?'incidentBadge':'')+'">'+(first?'✦ ':'◇ ')+name+' · '+rule+(first?' · 제'+first+'차 획득':'')+'</small>'
 }).join('')}</details>
 ${career.lastCrisis?.grade?'<button onclick="crisisResult()">지난 평가 · '+career.lastCrisis.grade+'　›</button>':''}
 <h4>사건 기록</h4>${event.log.map(line=>'<small>'+esc(line)+'</small>').join('')}
 </section>`)
 modal.scrollTop=0
}
function beginDefense(){
 if(requesting||career.defending||career.exam||crisis().phase!=='breach'||storyStorage.riftBattle||!spend(120,18))return
 career.defending=true
 w=state.arm;persist();start(2)
}
function endDefense(outcome,allyReward=""){
 if(!career.defending)return
 career.defending=false
 storyStorage.removeItem('riftBattle')
 if(outcome==='lost')career.injured=true
 const win=outcome==='won'
 if(!win)crisis().log.unshift('DAY '+career.day+(outcome==='lost'?'　방어전 패배':'　방어선에서 철수'))
 if(win){const id=crisis().boss.id;state.kills[id]=(state.kills[id]||0)+1}
 const message=win?stabilize('defended'):outcome==='lost'?'부상을 회복하고 다시 도전할 수 있어요.':'경보 기간에 다시 도전할 수 있어요.'
 if(partner())remember(partner(),'방어전',district()+(win?'에서 함께 범람을 막았다.':' 방어선에서 함께 물러났다.'))
 page('hub')
 show('<h2>'+(win?'도시 방어 성공':outcome==='lost'?'방어전 패배':'방어전 철수')+'</h2>'+message+allyReward+'<button onclick="crisisReport()">사건 기록</button>')
}
function hazard(){
 if(career.exam)return 0
 const event=crisis()
 return event.phase==='breach'?2:event.phase==='warning'&&crisisDay()>1?1:0
}
const ratedRisk=r=>Math.min(5,r.risk+hazard())
// Older saves awarded materials as soon as the threat was neutralized.
if(crisis().days==null){
 const event=crisis()
 event.days=event.progress
 event.paid=event.phase==='prevented'?10:event.phase==='defended'?6:0
}
