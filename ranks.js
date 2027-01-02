const grades='FEDCBAS'
const thresholds=[0,1200,5700,16500,33300,62100,102600]
const requiredClears=[12,36,72,96,144,180]
const requiredMastery=[3,8,14,20,26,32]
const unlock=[0,0,0,0,0,0,0,1,2,3,4,5,0,0,1,1,2,2,3,3,4,2,3,4,5,5,6,6,0,0,0,1,1,1,2,2,3,3,4,4,5,5,6,6]
state.merit??=100*(state.clears||0)
state.kills??={}
// Legacy saves have no per-rank history. Carry over their rank and progress fraction.
if(!state.career){
 const old=[0,100,350,800,1500,2500,4000]
 const rank=old.findLastIndex(v=>state.merit>=v)
 const fraction=rank===6?0:(state.merit-old[rank])/(old[rank+1]-old[rank])
 state.career={rank,qualified:Math.floor(fraction*(requiredClears[rank]||0)),day:1,minute:420,fatigue:0,injured:false,exam:false}
 state.merit=rank===6?thresholds[6]+state.merit-old[6]:Math.round(thresholds[rank]+fraction*(thresholds[rank+1]-thresholds[rank]))
}
const career=state.career
career.tickets??=10
const requiredRaids=[1,3,5,8,12,20]
const ticketSteps=[3,4,5,5,6,6,7]
function raidStock(rank){
 const stocks=career.raidStock??={}
 return stocks[rank]??={progress:0,tickets:0,wins:0,parts:[0,0,0,0,0,0],items:[-1,-1,-1,-1]}
}
function migrateRaids(){
 if(career.raidWins!=null)return
 const rank=hunterRank(),stock=raidStock(rank),prior=career.qualified||0
 stock.tickets=Math.floor(prior/ticketSteps[rank])
 stock.progress=prior%ticketSteps[rank]
 career.raidWins=0
 career.legacyExam=rank<6&&criteria().slice(0,3).every(([,v,n])=>v>=n)
}
function hunterRank(){return career.rank}
function merit(rank){return 100+rank*25}
function ranksForBoard(){
 const r=hunterRank()
 return [Math.max(0,r-1),r,Math.min(6,r+1),Math.min(6,r+1),Math.min(6,r+2)]
}
function roster(rank){return unlock.flatMap((min,id)=>min<=rank?[id]:[])}
function rankBoss(rank){
 const choices=roster(rank).filter(id=>unlock[id]===rank)
 return choices[Math.floor(roll()*choices.length)]
}
function criteria(){
 const r=hunterRank()
 if(r===6)return []
 return [['누적 공적',state.merit,thresholds[r+1]],[grades[r]+'급 이상 공략 · 승급 후',career.qualified,requiredClears[r]],['최고 무기 숙련도',1+Math.floor(Math.sqrt(Math.max(...xp)/4)),requiredMastery[r]],[grades[r]+'급 레이드 토벌'+(career.legacyExam?' · 기존 자격 인정':''),career.raidWins||0,career.legacyExam?0:requiredRaids[r]]]
}
function eligible(){return hunterRank()<6&&criteria().every(([,v,n])=>v>=n)}
function registerKill(){
 const id=gate()[stage].id
 state.kills[id]=(state.kills[id]||0)+1
 if(stage!==2)return ''
 return creditContract(report().rank)
}
function creditContract(rank){
 const value=merit(rank)
 state.merit+=value
 if(rank>=hunterRank())career.qualified++
 return '<br>협회 공적 +'+value+(eligible()?'<br>승급 시험 응시 가능':'')
}
function rankCard(){
 const rank=hunterRank(),next=thresholds[rank+1]
 const progress=next?criteria().reduce((sum,[,v,n],i)=>sum+Math.min(1,i===0?(v-thresholds[rank])/(n-thresholds[rank]):i===2?(v-1)/(n-1):n?v/n:1),0)/4:1
 return `<button class="license" onclick="hunterFile()"><b>${grades[rank]}</b><span>헌터 등급<small>${next?eligible()?'시험 응시 가능':grades[rank+1]+'급 준비 '+Math.floor(progress*100)+'%':'최고 등급'}</small><progress value="${progress}" max="1"></progress></span><small>공략 ${state.clears}회 · 도감 ${Object.keys(state.kills).length}/${beasts.length}</small></button>`
}
function hunterFile(){
 const rank=hunterRank()
 show(`<h3>${esc(state.name)} · ${grades[rank]}급 헌터</h3>
 <strong>협회 공적　${state.merit}점</strong>
 <div class="ladder">${thresholds.map((v,i)=>`<div class="${i===rank?'current':i<rank?'done':''}">${grades[i]}<small>${v}</small></div>`).join('')}</div>
 ${rank===6?'최고 등급입니다. 무기 숙련도는 계속 성장합니다.':`
 <strong>${grades[rank+1]}급 승급 조건</strong>
 ${criteria().map(([a,v,n])=>`<p class="row">${a}<span style="color:${v>=n?'#67faca':'#ecdbac'}">${v} / ${n}</span></p>`).join('')}
 <p>네 조건을 채우면 협회에서 모의 보스전에 도전할 수 있어요. 승급 후에도 공적과 숙련도는 유지돼요.</p>
 <button class="on" onclick="examInfo()" ${eligible()?'':'disabled'}>${grades[rank+1]}급 승급 시험</button>`}
 <p>다음 임무 목록 · ${grades[ranksForBoard()[0]]}~${grades[ranksForBoard()[4]]}급</p>
 <button onclick="accomplishments()">실적 · 칭호 ${esc(career.title||"")}</button>
 <button onclick="bestiary()">몬스터 도감　${Object.keys(state.kills).length} / ${beasts.length}</button>`)
 modal.scrollTop=0
}
function bestiary(filter=-1){
 const entries=beasts.map((_,id)=>id).filter(id=>filter<0||unlock[id]===filter)
 const seen=entries.filter(id=>state.kills[id]).length
 show(`<h3>몬스터 도감　<small>토벌 기록 ${seen} / ${entries.length}</small></h3>
 <div class="bookTabs">${['전체',...grades].map((label,i)=>`<button class="${filter===i-1?'on':''}" onclick="bestiary(${i-1})">${label}</button>`).join('')}</div>
 <div class="book">${entries.map(id=>`<button onclick="inspectBeast(${id},${filter})">${sprite(id)}${beasts[id][0]}<small>${grades[unlock[id]]}급 이상 · ${state.kills[id]||0}회</small></button>`).join('')}</div>
 <button onclick="hunterFile()">헌터 등급 보기</button>`)
 modal.scrollTop=0
}
function inspectBeast(id,filter=-1){
 const [name,,pattern,normal,heavy]=beasts[id]
 show(`<div class="specimen">${sprite(id)}<h3>${name}</h3><strong>${grades[unlock[id]]}급 이상　·　토벌 ${state.kills[id]||0}회</strong></div>
 ${pattern.includes(3)?'<p>기력 흡수 · 피격 시 기력 1 감소. 방어하거나 피해를 전부 막으면 무효.</p>':''}
 ${pattern.includes(4)?'<p>생명 흡수 · 실제로 받은 피해의 절반만큼 적이 회복해요. 소수점은 올림.</p>':''}
 ${pattern.includes(5)?'<p>집중 포격 · 일반 공격이나 기술로 끊으면 피해를 받지 않아요.</p>':''}
 ${pattern.includes(6)?'<p>기술 반격 · 기술을 쓰면 강공격으로 맞받아쳐요. 일반 공격으로 대응하세요.</p>':''}
 <p>공격 순서 · ${pattern.length}턴마다 반복</p>${pattern.map((n,i)=>`<div class="row move"><small>0${i+1} 턴</small><span style="color:${['#c1ddff','#ff93ab','#74fadc','#ffda94','#d7acff','#ffa969','#fa9ed0'][n]}">${moveEffects[n]||[normal,heavy][n]}</span></div>`).join('')}<button onclick="bestiary(${filter})">도감으로</button>`)
 modal.scrollTop=0
}
