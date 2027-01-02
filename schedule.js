const timeLabel=()=>String(Math.floor(career.minute/60)).padStart(2,'0')+':'+String(career.minute%60).padStart(2,'0')
function scheduleBar(){
 return `<button id="schedule" onclick="daily()"><strong>DAY ${career.day}　${timeLabel()}</strong><span>${career.injured?'부상 · ':''}피로 ${career.fatigue}/100</span><small>일정 〉</small></button>`
}
function sleep(){
 const settled=advanceCrisis()
 for(const c of career.contacts||[])allyDay(c)
 Object.assign(career,{day:career.day+1,minute:420,fatigue:0,injured:false,trained:false})
 state.place=0
 page('hub')
 if(settled)crisisResult()
}
function daily(){
 show(`<h3>${career.day}일차 · ${timeLabel()}</h3><strong>피로 ${career.fatigue} / 100　${career.injured?'부상 · 호텔 또는 취침':'정상'}</strong>
 <p>이동 30분 · 일반 임무 3~4시간 · 레이드 6시간 · 시험 2시간<br>23시 전에 마칠 수 있는 활동을 선택하세요.</p>
 <button onclick="train()" ${career.trained||career.injured?'disabled':''}>${career.trained?'오늘 훈련 완료':arms[state.arm][0]+' 훈련 · 숙련 +6'}<small>2시간 · 피로 +15 · 하루 한 번</small></button>
 <button onclick="restMenu()">휴식 선택<small>집 · 호텔 · 함께 쉬기 · 잠깐 쉬기</small></button>
 <small>도시 경보 · ${crisisDay()===7?'오늘 취침 시 정산 · 예상 '+crisisRating().grade:crisisInfo()}</small>
 <button class="on" onclick="sleep()">취침 · 다음 날 07:00<small>피로와 부상 회복 · 협회 복귀 · 의뢰 유지</small></button>`)
}
function spend(minutes,effort){
 const why=career.minute+minutes>1380?'23시를 넘기게 돼요.':effort&&career.injured?'부상을 회복해야 해요.':career.fatigue+effort>100?'피로가 너무 높아요.':''
 if(why){
  show('<h3>휴식 필요</h3>'+why+'<button onclick="restMenu()">휴식 선택</button><button onclick="daily()">일정 보기</button><button class="on" onclick="sleep()">다음 날 아침까지 취침</button>')
  return false
 }
 career.minute+=minutes;career.fatigue+=effort
 return true
}
function moveTo(i){if(i!==state.place&&!spend(30,0))return;state.place=i;page('hub')}
function rest(){if(spend(60,0)){career.fatigue=Math.max(0,career.fatigue-25);page('hub')}}
function train(){
 if(career.trained||!spend(120,15))return
 career.trained=true;xp[state.arm]+=6;storyStorage.hunterXP=JSON.stringify(xp)
 page('hub');show('<h3>훈련 완료</h3>'+arms[state.arm][0]+' 숙련 +6 · Lv.'+(1+Math.floor(Math.sqrt(xp[state.arm]/4))))
}
function enterGate(){
 startContract()
}
const examiner=()=>[7,8,9,10,11,11][hunterRank()]
function examInfo(){
 const rank=hunterRank()
 if(!eligible())return
 show(`<h3>${grades[rank+1]}급 승급 시험</h3><div class="specimen">${sprite(examiner())}<strong>${beasts[examiner()][0]} · HP ${250+rank*80}</strong></div>
 <p>모의 보스를 쓰러뜨리세요. 회복약은 한 병, 5턴부터 광폭화합니다. 실패하면 재응시할 수 있어요.</p>
 <small>2시간 · 피로 +20 · 모의전은 부상과 전리품 없음</small>
 ${state.job?' <p>수주한 임무를 완료하면 응시할 수 있어요.</p>':state.place?'<button onclick="moveTo(0)">협회로 이동</button>':'<button class="on" onclick="beginExam()">시험 시작</button>'}`)
}
function beginExam(){
 if(!eligible()||state.job||state.place||requesting||!spend(120,20))return
 const rank=hunterRank()
 career.exam=true
 state.activeTitle=grades[rank+1]+'급 승급 시험'
 state.report={rank:rank+1,penalty:0,risk:3,potential:5,chance:100,surge:true}
 state.gate=[null,null,{id:examiner(),el:rank%4,hp:250+rank*80,power:rank}]
 w=state.arm;persist();start(2)
}
function finishExam(passed){
 if(passed){career.rank++;career.qualified=0;career.raidWins=0;career.legacyExam=false}
 career.exam=false
 delete state.report;delete state.activeTitle;delete state.gate;delete state.selection
 storyStorage.removeItem('riftBattle');persist()
 page('hub')
 show(passed?'<h2>승급 성공</h2><div class="promotion">◆ '+grades[hunterRank()]+'급 헌터 ◆</div>새 임무 목록에 등급이 반영됩니다.':'<h2>시험 종료</h2>승급 조건은 유지됩니다. 준비되면 다시 도전하세요.')
}

function returnContract(){
 if(!state.job||!battle.hidden||storyStorage.riftBattle)return
 state.job=false
 for(const key of ['selection','activeTitle','gate','report'])delete state[key]
 page('hub')
}
