const grades='FEDCBAS'
const thresholds=[0,1200,5700,16500,33300,62100,102600]
const requiredClears=[12,36,72,96,144,180]
const requiredMastery=[3,8,14,20,26,32]
const unlock=[0,0,0,0,0,0,0,1,2,3,4,5]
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
function hunterRank(){return career.rank}
function merit(rank){return 100+rank*25}
function ranksForBoard(){
 const r=hunterRank()
 return [Math.max(0,r-1),r,Math.min(6,r+1),Math.min(6,r+1),Math.min(6,r+2)]
}
function roster(rank){return unlock.flatMap((min,id)=>min<=rank?[id]:[])}
function criteria(){
 const r=hunterRank()
 if(r===6)return []
 return [['누적 공적',state.merit,thresholds[r+1]],[grades[r]+'급 이상 공략 · 승급 후',career.qualified,requiredClears[r]],['최고 무기 숙련도',1+Math.floor(Math.sqrt(Math.max(...xp)/4)),requiredMastery[r]]]
}
function eligible(){return hunterRank()<6&&criteria().every(([,v,n])=>v>=n)}
function registerKill(){
 const id=gate()[stage].id
 state.kills[id]=(state.kills[id]||0)+1
 if(stage!==2)return ''
 const value=merit(report().rank)
 state.merit+=value
 if(report().rank>=hunterRank())career.qualified++
 return '<br>협회 공적 +'+value+(eligible()?'<br>승급 시험 응시 가능':'')
}
function rankCard(){
 const rank=hunterRank(),next=thresholds[rank+1]
 const progress=next?criteria().reduce((sum,[,v,n],i)=>sum+Math.min(1,i===0?(v-thresholds[rank])/(n-thresholds[rank]):i===2?(v-1)/(n-1):v/n),0)/3:1
 return `<button class="license" onclick="hunterFile()"><b>${grades[rank]}</b><span>헌터 등급　<small>${next?eligible()?'시험 응시 가능':grades[rank+1]+'급 준비 '+Math.floor(progress*100)+'%':'최고 등급'}</small><progress value="${progress}" max="1"></progress></span><small>도감 ${Object.keys(state.kills).length}/${beasts.length}　〉</small></button>`
}
function hunterFile(){
 const rank=hunterRank()
 show(`<h3>${esc(state.name)} · ${grades[rank]}급 헌터</h3>
 <strong>협회 공적　${state.merit}점</strong>
 <div class="ladder">${thresholds.map((v,i)=>`<div class="${i===rank?'current':i<rank?'done':''}">${grades[i]}<small>${v}</small></div>`).join('')}</div>
 ${rank===6?'최고 등급입니다. 무기 숙련도는 계속 성장합니다.':`
 <strong>${grades[rank+1]}급 승급 조건</strong>
 ${criteria().map(([a,v,n])=>`<p class="row">${a}<span style="color:${v>=n?'#67faca':'#ecdbac'}">${v} / ${n}</span></p>`).join('')}
 <p>세 조건을 채우면 협회에서 모의 보스전에 도전할 수 있어요. 승급 후에도 공적과 숙련도는 유지돼요.</p>
 <button class="on" onclick="examInfo()" ${eligible()?'':'disabled'}>${grades[rank+1]}급 승급 시험</button>`}
 <p>다음 임무 목록 · ${grades[ranksForBoard()[0]]}~${grades[ranksForBoard()[4]]}급</p>
 <button onclick="bestiary()">몬스터 도감　${Object.keys(state.kills).length} / ${beasts.length}</button>`)
 modal.scrollTop=0
}
function bestiary(){
 show('<h3>몬스터 도감　<small>토벌 기록 '+Object.keys(state.kills).length+' / '+beasts.length+'</small></h3><div class="book">'+beasts.map(([name],id)=>`<button onclick="inspectBeast(${id})">${sprite(id)}${name}<small>${grades[unlock[id]]}급 이상 · ${state.kills[id]||0}회</small></button>`).join('')+'</div><button onclick="hunterFile()">헌터 등급 보기</button>')
 modal.scrollTop=0
}
function inspectBeast(id){
 const [name,,pattern,normal,heavy]=beasts[id]
 show(`<div class="specimen">${sprite(id)}<h3>${name}</h3><strong>${grades[unlock[id]]}급 이상　·　토벌 ${state.kills[id]||0}회</strong></div>
 <p>공격 순서 · ${pattern.length}턴마다 반복</p>${pattern.map((n,i)=>`<div class="row move"><small>0${i+1} 턴</small><span style="color:${['#c1ddff','#ff93ab','#74fadc'][n]}">${[normal,heavy,'숨 고르기'][n]}</span></div>`).join('')}<button onclick="bestiary()">도감으로</button>`)
 modal.scrollTop=0
}
