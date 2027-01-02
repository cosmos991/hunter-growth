// Ordinary contracts and raid runs have separate, calendar-based budgets.
const contracts=[
 ['게이트 돌파',4,30,'3구역 보스 처치','일반 제작 재료와 마석'],
 ['게이트 탐사',3,20,'탐사율 80% 이상으로 귀환','마석 원석과 가루'],
 ['게이트 방어',4,35,'15턴 동안 방어선 유지','추가 공적과 모집권 조각'],
 ['구조 임무',3,25,'5명 중 3명 이상 구조','평판과 동행 친밀도']
]
const commission=()=>state.report?.kind??0
const contract=()=>contracts[commission()]
function dailyRuns(){
 if(career.runs?.day!==career.day)career.runs={day:career.day,clears:0,attempts:0,victory:false}
 return career.runs
}
function contractSummary(){
 const [name,hours,fatigue,goal,reward]=contract()
 return `<div class="contractSummary"><b>${name}</b> · ${hours}시간 · 피로 +${fatigue}<br>${goal}<small>${reward} · ${won(gatePay(state.report.rank))}</small></div>`
}
function raidShortcut(){
 const d=dailyRuns(),rank=hunterRank(),s=raidStock(rank)
 return `<button class="raidShortcut" onclick="raidHall()"><span><b>게이트 레이드　›</b><small>${grades[rank]}급 도전권 ${s.tickets}장 · 충전 ${s.progress}/${ticketSteps[rank]}</small></span><span>일반 ${d.clears}/3<small>레이드 ${d.victory?'완료':'도전 '+d.attempts+'/2'}</small></span></button>`
}
const clearTitles=[[10,'신입 헌터'],[50,'숙련된 사냥꾼'],[100,'게이트 정복자'],[300,'균열의 지배자'],[500,'인류의 방패'],[1000,'살아있는 전설']]
const raidTitles=[[5,'거인 사냥꾼'],[20,'재앙의 천적'],[50,'군주 학살자'],[100,'신화의 시작'],[300,'초월자']]
function accomplishments(){
 const rows=(list,count)=>list.map(([n,name])=>`<button onclick="setHunterTitle('${name}')" ${count<n?'disabled':''} class="${career.title===name?'on':''}">${name} · ${n}회 ${count<n?'🔒':career.title===name?'장착 중':'장착'}</button>`).join('')
 show(`<h3>토벌 기록 · 칭호</h3><p>일반 임무 ${state.clears}회 · 평판 ${career.reputation||0}</p>${rows(clearTitles,state.clears)}<p>레이드 ${career.raids||0}회</p>${rows(raidTitles,career.raids||0)}<button onclick="setHunterTitle('')">칭호 해제</button>`)
 modal.scrollTop=0
}
function setHunterTitle(name){
 if(name&&![...clearTitles.filter(([n])=>state.clears>=n),...raidTitles.filter(([n])=>career.raids>=n)].some(([,s])=>s===name))return
 career.title=name;page('hub');accomplishments()
}
function ordinaryResult(rank){
 const d=dailyRuns(),r=Math.min(rank,hunterRank()),stock=raidStock(r)
 d.clears++
 let msg='<br>오늘 일반 임무 '+d.clears+'/3'
 if(++stock.progress>=ticketSteps[r]){
  stock.progress=0;stock.tickets++
  msg+='<br><strong>'+grades[r]+'급 레이드 도전권 +1</strong>'
 }else msg+='<br>'+grades[r]+'급 도전권 충전 '+stock.progress+'/'+ticketSteps[r]
 const badge=clearTitles.find(([n])=>n===state.clears+1)
 return msg+(badge?'<br>칭호 획득 · '+badge[1]:'')
}
function startContract(){
 if(!state.job||state.place!==1||storyStorage.riftBattle||career.raid||career.line||state.field)return
 if(dailyRuns().clears>=3)return show('<h3>오늘의 일반 임무 완료</h3>취침 후 다시 도전할 수 있어요.<button onclick="daily()">일정 보기</button>')
 const [,hours,cost]=contract()
 if(!spend(hours*60,cost))return
 if(commission()===1||commission()===3){
  state.field={step:0,score:0,stability:100,tools:2,route:Array.from({length:5},()=>roll()<.5?0:1)}
  return page('hub')
 }
 if(commission()===2)career.line={hp:100,wave:0}
 w=state.arm;persist();start(career.line?2:0)
}
const fieldSites=['붕괴한 진입로','침수된 계단','갈라진 회랑','격리 구역','균열 중심부']
function fieldScreen(){
 const f=state.field,rescue=commission()===3,done=f.step===5
 const target=rescue?3:80,unit=rescue?'명':'%',safe=f.score>=target
 const site=done?'작전 종료':fieldSites[f.step]
 const verb=rescue?'구조':'탐사',tool=rescue?'구조 로프':'탐지기'
 const low=rescue?'우회 수색':'안전 조사',high=rescue?'잔해 돌파':'심층 조사'
 const lowHint=rescue?'약한 신호는 놓쳐요':'탐사 +15%',highHint=rescue?'신호 강도와 무관하게 구조':'탐사 +25%'
 return `<section class="fieldPanel"><i>${contract()[0]} · ${grade()}급</i><h2>${esc(titleOfGate())}</h2>
 <p>${contract()[3]} · 안정도 0이면 실패</p>
 <strong>${verb} ${f.score}${unit} / ${target}${unit}　·　안정도 ${f.stability}</strong>
 <progress value="${f.score}" max="${rescue?5:100}"></progress>
 <h3>${done?'':f.step+1+' / 5　'}${site}</h3>
 ${f.last?'<small>'+f.last+'</small>':''}
 ${done?'':`<p>${rescue?(f.route[f.step]?'희미한 구조 신호. 로프나 돌파가 필요해요.':'선명한 구조 신호. 우회로로도 접근 가능해요.'):(f.route[f.step]?'마력 과부하 · 심층 조사 시 붕괴 위험이 높아요.':'마력이 안정된 구역입니다.')}</p>
 <button onclick="fieldAction(0,${f.step})">${low}<small>${lowHint} · 안정도 −6</small></button>
 <button onclick="fieldAction(1,${f.step})">${high}<small>${highHint} · 안정도 −${f.route[f.step]?38:20}</small></button>
 <button onclick="fieldAction(2,${f.step})" ${f.tools?'':'disabled'}>${tool} 사용 · ${f.tools}회 남음<small>${highHint} · 안정도 −4</small></button>`}
 ${safe||done?`<button class="primary" onclick="finishField()">${safe?'목표 달성 · 귀환':'목표 미달 · 귀환'}</button>`:''}
 <small>${rescue?'추가 구조 시 평판 상승':'100% 탐사 시 원석 추가 지급'}</small>
 <button onclick="titleScreen()">타이틀로 · 진행 저장</button></section>`
}
function fieldAction(choice,step){
 const f=state.field
 if(!f||step!==f.step||step>=5||![0,1,2].includes(choice)||choice===2&&!f.tools)return
 const hard=f.route[step],rescue=commission()===3
 const gain=rescue?Number(choice!==0||!hard):choice?25:15
 if(choice===2)f.tools--
 f.stability-=[6,hard?38:20,4][choice]
 f.score=Math.min(rescue?5:100,f.score+gain)
 f.last=fieldSites[step]+' · '+(rescue?(gain?'1명 구조':'구조 실패'):'탐사 +'+gain+'%')
 f.step++
 if(f.stability<=0)return finishField()
 page('hub')
}
function finishField(){
 const f=state.field
 if(!f)return
 const rescue=commission()===3,win=f.stability>0&&f.score>=(rescue?3:80)
 if(!win&&f.step<5&&f.stability>0)return
 let result=f.stability<=0?'안정도 소진 · 긴급 귀환':(rescue?'구조 '+f.score+'명':'탐사율 '+f.score+'%')
 if(win){
  const r=state.report.rank,pay=gatePay(r),ally=partner()
  career.cash+=pay;career.tickets++
  result+='<br>'+won(pay)+' · 모집권 +1'+creditContract(r)+ordinaryResult(r)+crisisClear()
  if(rescue){
   career.reputation=(career.reputation||0)+f.score
   result+='<br>평판 +'+f.score
   if(ally){remember(ally,'구조',f.score+'명을 함께 구했다.',1);result+='<br>동행 친밀도 +1'}
  }else{
   const el=state.gate[2].el,n=f.score===100?7:5
   gear.gems[el]+=n;gear.dust+=8+r
   result+='<br>'+stone(el)+' 원석 +'+n+' · 가루 +'+(8+r)
  }
  state.clears++
 }
 delete state.field
 if(win){state.job=false;finishMission()}
 page('hub')
 show('<h2>'+(win?'임무 완료':'임무 실패')+'</h2>'+result)
}
