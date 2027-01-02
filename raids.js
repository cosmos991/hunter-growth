// id references a combat sprite and attack vocabulary, never a normal bestiary kill.
const raidBosses=[
 ['펜리크',0,2,2,1.05,'늑대왕','달빛 포효'],
 ['바르곤',13,1,2.3,1.1,'철갑왕','철갑 분쇄'],
 ['아라네',5,2,2.6,1.15,'독거미 여왕','맹독 그물'],
 ['크리오스',23,1,3,1.2,'빙결 군주','빙하 낙하'],
 ['라이젠',24,3,3.5,1.25,'폭풍의 뇌조','뇌전 폭풍'],
 ['카르디온',11,0,4,1.3,'흑염룡','흑염 브레스'],
 ['모르가스',43,2,5,1.4,'심연의 군주','심연 절단']
]
const raidParts=['일반 부위','고급 부위','희귀 부위','보스 핵','보스 영혼','토벌 증표']
const raidRates=[[100,3,5],[75,1,3],[40,1,2],[15,1,1],[5,1,1],[100,1,1]]
const exchangeRates=[[1,5],[2,3],[3,2],[7,1],[15,1]]
function raidDrops(random=Math.random){
 return raidRates.map(([chance,min,max])=>random()*100<chance?min+Math.floor(random()*(max-min+1)):0)
}
function raidSpec(rank){
 const [name,id,el,hpScale,atk,type,heavy]=raidBosses[rank]
 const hp=Math.round((255+rank*52+rank*rank*7+beasts[id][1]+5)*hpScale)
 const phases=rank===6?[75,50,25]:rank>=3?[70,30]:[50]
 return {rank,name,type,heavy,atk,phases,boss:{id,el,hp,power:rank+1+Math.min(14,3*rank)},
 report:{rank,risk:Math.min(5,rank+2),potential:5,chance:0,penalty:0,surge:false},phase:0}
}
// Spend the closest eligible grade first, only on victory.
function raidTicket(rank){
 for(let i=rank;i<=hunterRank();i++)if(raidStock(i).tickets>0)return i
 return -1
}
function raidBlocked(rank){
 const d=dailyRuns()
 if(!Number.isInteger(rank)||rank<0||rank>hunterRank())return '헌터 등급이 부족해요.'
 if(career.exam||career.raid||career.defending||career.line||state.field||storyStorage.riftBattle||requesting)return '진행 중인 활동이 있어요.'
 if(d.victory)return '오늘 토벌 완료 · 내일 다시 도전하세요.'
 if(d.attempts>=2)return '오늘 도전 횟수를 모두 사용했어요.'
 if(raidTicket(rank)<0)return grades[rank]+'급 레이드 도전권이 필요해요.'
 if(career.injured)return '먼저 부상을 치료하세요.'
 if(career.minute>1020)return '17시까지 입장할 수 있어요.'
 if(career.fatigue>50)return '피로를 50 이하로 낮춰 주세요.'
 return ''
}
function raidTabs(rank,fn){
 return '<div class="raidTabs">'+Array.from(grades,(g,i)=>`<button class="${rank===i?'on':''}" ${i>hunterRank()?'disabled':''} onclick="${fn}(${i})">${g}</button>`).join('')+'</div>'
}
function raidHall(rank=hunterRank()){
 const a=raidSpec(rank),s=raidStock(rank),d=dailyRuns(),blocked=raidBlocked(rank)
 show(`<section class="raidHall"><h3>게이트 레이드 <small>오늘 ${d.attempts}/2회 도전 · ${+d.victory}/1회 성공</small></h3>
 ${raidTabs(rank,'raidHall')}
 <div class="raidCover">${sprite(a.boss.id)}<div><small>${grades[rank]}급 · ${a.type}</small><h3>${a.name}</h3>${stone(a.boss.el)} · HP ${a.boss.hp}<br>${a.phases.length+1}페이즈 · 공격 ×${a.atk} · 위력 +${a.boss.power}</div></div>
 <p>${a.heavy}에 주의하세요. 체력 ${a.phases.join(' · ')}%에서 공격 순서가 바뀌어요. 강공격을 방어하면 보스 체력의 3%를 반격합니다.</p>
 <strong>도전권 ${s.tickets}장　·　충전 ${s.progress}/${ticketSteps[rank]}</strong>
 <progress value="${s.progress}" max="${ticketSteps[rank]}"></progress>
 <small>${rank===hunterRank()?'현재 등급 이상':grades[rank]+'급'} 일반 임무를 완료하면 충전돼요. 성공 시에만 1장 차감합니다. 부족하면 가장 가까운 상위 도전권을 사용해요. 일반 의뢰는 유지돼요.</small>
 <button class="on" onclick="beginRaid(${rank})" ${blocked?'disabled':''}>${raidTicket(rank)>rank?grades[raidTicket(rank)]+'급 도전권 사용 · ':''}토벌 시작 · 6시간 / 피로 50 / 회복약 4</button>
 <small>${blocked||'실패·철수 시 시간과 피로, 도전 횟수는 돌아오지 않아요.'}</small>
 <button onclick="bossForge(${rank})">전용 장비 제작 · 증표 교환　›</button>
 <details><summary>토벌 ${s.wins}회 · 독립 드롭 확률</summary>${raidRates.map(([pct,min,max],i)=>`<p class="row">${raidParts[i]}<span>${pct}% · ${min===max?min:min+'~'+max}개</span></p>`).join('')}</details>
 <button onclick="accomplishments()">누적 실적과 칭호</button></section>`)
 modal.scrollTop=0
}
function beginRaid(rank){
 if(raidBlocked(rank)||!spend(360,50))return
 dailyRuns().attempts++
 career.raid={...raidSpec(rank),ticket:raidTicket(rank)}
 w=state.arm;persist();start(2)
}
function raidMove(turn){
 const a=career.raid
 const patterns=[[0,2,1,2,0,5],[1,0,5,2,1,2],[0,6,1,2,3,5],[1,5,3,1,2,6]]
 const pattern=patterns[a.phase]
 return pattern[(turn-1+a.rank)%pattern.length]
}
function raidTurn(action){
 const a=career.raid
 if(h&&e&&k===2&&action===1){
  const riposte=Math.ceil(max()*.03)
  e=Math.max(0,e-riposte)
  historyLines.push('강공격 반격 · '+riposte+' 피해')
 }
 while(e>0&&e*100<=max()*a.phases[a.phase]){
  a.phase++
  persist()
  historyLines.push('<strong>PHASE '+(a.phase+1)+'</strong> · 패턴 변화')
 }
}
function endRaid(outcome,allyReward=''){
 const a=career.raid
 if(!a)return
 const win=outcome==='won',s=raidStock(a.rank),d=dailyRuns()
 let result='도전권 유지 · 오늘 남은 도전 '+(2-d.attempts)+'회'
 if(win){
  const drops=raidDrops()
  drops.forEach((n,i)=>s.parts[i]+=n)
  const paid=raidStock(a.ticket)
  d.victory=true;s.wins++;paid.tickets--
  career.raids=(career.raids||0)+1
  if(a.rank===hunterRank())career.raidWins=(career.raidWins||0)+1
  const title=raidTitles.find(([n])=>n===career.raids)
  result=(s.wins===1?'<strong>최초 토벌 · 공용 SP +1</strong><br>':'')+'<strong>'+a.name+' 전리품</strong><p>'+drops.map((n,i)=>n?raidParts[i]+' ×'+n:'').filter(Boolean).join(' · ')+'</p>'+grades[a.ticket]+'급 도전권 −1 · 보유 '+paid.tickets+'장'+(title?'<br>칭호 획득 · '+title[1]:'')
 }
 state.arm=w
 if(win&&gear.pack)result+=rollDrop(a.rank)+rollDrop(a.rank)
 if(outcome==='lost')career.injured=true
 if(partner())remember(partner(),'레이드',a.name+(win?' 토벌 성공':' 토벌 중 철수'),0,win?2:0)
 delete career.raid
 storyStorage.removeItem('riftBattle')
 page('hub')
 show('<h2>'+a.name+(win?' 토벌 성공':outcome==='lost'?' 토벌 실패':' 토벌 철수')+'</h2>'+result+allyReward+'<button onclick="bossForge('+a.rank+')">전용 장비 제작</button><button onclick="raidHall('+a.rank+')">레이드 현황</button>')
}
// The line shares the ordinary turn engine. Replacements give no individual loot.
function lineTurn(){
 const line=career.line
 const loss=e===0?0:k===2?(line.guarded?12:4):k===1?6:10
 line.guarded=k===2
 line.hp=Math.max(0,line.hp-loss)
 historyLines.push('방어선 내구도 '+line.hp+' / 100 · −'+loss)
 if(!e){
  const id=gate()[stage].id
  state.kills[id]=(state.kills[id]||0)+1
 }
 if(!h||!line.hp||t>=15)return endLine(!!h&&line.hp>0)
 if(!e){
  line.wave++
  stage=(stage+1)%3;if(gear.pack)encounter={revived:encounter.revived,cd:encounter.cd,adds:[],stagger:0,target:-1};e=max();spawn()
  historyLines.push(enemy()+' 증원')
 }
 t++;busy=false;k=0;if(gear.pack)encounter.slot=0;turnPlan=null;persist();render()
}
function endLine(win){
 if(!career.line)return
 let reward='시간과 피로를 소모했어요. 의뢰는 유지됩니다.'
 if(win){
  const r=report().rank,pay=gatePay(r)
  career.cash+=pay
  career.fragments=(career.fragments||0)+1
  const bonus=career.fragments>=3
  if(bonus)career.fragments-=3
  career.tickets+=bonus?2:1
  state.merit+=50
  reward='내구도 '+career.line.hp+' · '+won(pay)+'<br>모집권 +1 · 조각 +1 ('+(bonus?'3개 교환 · 모집권 +1':career.fragments+'/3')+')'+creditContract(r)+' · 방어 보너스 +50'+ordinaryResult(r)+crisisClear()+allyVictory()+partyResult(titleOfGate(),true)
  state.clears++;state.job=false;finishMission()
 }else if(!h)career.injured=true
 state.arm=w
 delete career.line
 storyStorage.removeItem('riftBattle')
 page('hub');show('<h2>게이트 방어 '+(win?'성공':'종료')+'</h2>'+reward)
}
