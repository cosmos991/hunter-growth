// Calendar advances only when the hunter sleeps. Board refreshes never roll an incident.
const districts=['강변 대교','중앙 환승역','북부 관측소','구도심 광장']
function newCrisis(day,number){
 return {start:day,number,element:(number-1)%4,progress:0,phase:'warning',log:['DAY '+day+'　첫 이상 파동 감지']}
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
  career.lastCrisis={number:event.number,phase:event.phase==='breach'?'협회 긴급 진압 · 추가 보상 없음':phaseTitle()}
  career.crisis=newCrisis(career.day+1,event.number+1)
 }else if(odds>0&&Math.random()*100<odds){
  event.phase='breach'
  const rank=hunterRank(),id=roster(rank).at(-1)
  event.boss={id,el:event.element,hp:205+rank*43,power:rank}
  event.report={risk:5,potential:5,rank,penalty:0,chance:0,surge:false}
  event.log.unshift('DAY '+(career.day+1)+'　방어선 붕괴 · 범람 발생')
 }
}
function phaseTitle(){
 return {warning:crisisDay()===1?'이상 파동':'위험도 상승',breach:'게이트 범람',prevented:'범람 저지',defended:'방어 성공'}[crisis().phase]
}
function weeklyReward(prevented){
 const event=crisis(),n=prevented?10:6
 event.phase=prevented?'prevented':'defended'
 gear.gems[event.element]+=n
 gear.dust+=n
 event.log.unshift('DAY '+career.day+'　'+phaseTitle()+' · 보상 지급')
 return '<br><strong>'+phaseTitle()+'</strong> · '+stone(event.element)+' 원석 ×'+n+' · 가루 ×'+n
}
function crisisClear(){
 const event=crisis()
 if(event.phase!=='warning'||event.lastClear===career.day)return ''
 event.lastClear=career.day
 event.progress++
 event.log.unshift('DAY '+career.day+'　'+titleOfGate()+' 봉쇄')
 return '<br>도시 봉쇄 작전 · '+event.progress+'/3'+(event.progress===3?weeklyReward(true):'')
}
function crisisInfo(){
 const event=crisis()
 if(event.phase==='breach')return '긴급 방어전 · '+(8-crisisDay())+'일 남음'
 if(event.phase==='warning')return '봉쇄 '+event.progress+'/3 · 내일 범람 '+breachOdds()+'%'
 return '안정화 완료 · DAY '+(event.start+7)+' 다음 사건'
}
function crisisCard(){
 const event=crisis()
 return `<button id="crisisCard" class="${event.phase}" onclick="crisisReport()">
 <small>도시 경보　${crisisDay()} / 7일　·　${district()}</small>
 <b>${phaseTitle()}　›</b><span>${crisisInfo()}</span></button>`
}
function crisisReport(){
 const event=crisis(),active=event.phase==='warning',breach=event.phase==='breach'
 show(`<section class="crisisReport"><div class="crisisArt"><small>제${event.number}차 도시 경보　·　DAY ${event.start} – ${event.start+6}</small>
 <h3>${district()} · ${phaseTitle()}</h3><b>${crisisInfo()}</b></div>
 ${active?`<p>${esc(state.city)}의 ${district()} 근처에서 ${elements[event.element]} 파동이 감지됐어요. 서로 다른 3일에 게이트를 한 곳씩 공략해 범람을 막으세요.</p>
 <strong>오늘의 봉쇄　${event.lastClear===career.day?'완료':'미완료'}</strong>
 <p>2일째부터 일반 게이트 위험도 +1, 적 공격력 +2. 3일째부터 매일 아침 범람 확률이 15%, 35%, 55%, 75%로 올라요. 봉쇄 1회당 10%p 감소하며 7일째에는 미저지 시 반드시 범람해요.</p>
 <small>저지 보상 · ${stone(event.element)} 원석 10개와 가루 10개</small>`:
 breach?`<p>마수가 도심에 진입했어요. 일반 게이트 위험도 +2, 적 공격력 +4. 작전 종료 전까지 우두머리를 처치해 주세요.</p>
 <div class="target">${sprite(event.boss.id)}<div>${stone(event.element)} ${beasts[event.boss.id][0]}<small>HP ${event.boss.hp} · 방어전 1전</small></div></div>
 <p>진압 보상 · 원석 6개와 가루 6개<br>기한이 지나면 협회가 진압하며 추가 보상은 없어요.</p>
 <button class="on" onclick="beginDefense()" ${requesting?'disabled':''}>긴급 방어전 · 2시간 / 피로 +18</button><small>진행 중인 의뢰는 그대로 유지돼요.</small>`:
 '<p>도시 경보가 해제됐어요. 게이트 위험도와 적 공격력이 정상으로 돌아왔습니다.</p>'}
 <h4>사건 기록</h4>${event.log.map(line=>'<small>'+esc(line)+'</small>').join('')}
 ${career.lastCrisis?'<small>지난 경보 · '+career.lastCrisis.phase+'</small>':''}
 </section>`)
 modal.scrollTop=0
}
function beginDefense(){
 if(requesting||career.defending||career.exam||crisis().phase!=='breach'||storyStorage.riftBattle||!spend(120,18))return
 career.defending=true
 w=state.arm;persist();start(2)
}
function endDefense(outcome){
 if(!career.defending)return
 career.defending=false
 storyStorage.removeItem('riftBattle')
 if(outcome==='lost')career.injured=true
 const win=outcome==='won'
 if(!win)crisis().log.unshift('DAY '+career.day+(outcome==='lost'?'　방어전 패배':'　방어선에서 철수'))
 const message=win?weeklyReward(false):outcome==='lost'?'부상을 회복하고 다시 도전할 수 있어요.':'경보 기간에 다시 도전할 수 있어요.'
 if(partner())remember(partner(),'방어전',district()+(win?'에서 함께 범람을 막았다.':' 방어선에서 함께 물러났다.'))
 page('hub')
 show('<h2>'+(win?'도시 방어 성공':outcome==='lost'?'방어전 패배':'방어전 철수')+'</h2>'+message+'<button onclick="crisisReport()">사건 기록</button>')
}
function hazard(){
 if(career.exam)return 0
 const event=crisis()
 return event.phase==='breach'?2:event.phase==='warning'&&crisisDay()>1?1:0
}
const ratedRisk=r=>Math.min(5,r.risk+hazard())
crisis()
