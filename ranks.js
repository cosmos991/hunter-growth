const grades='FEDCBAS'
const thresholds=[0,100,350,800,1500,2500,4000]
const unlock=[0,0,0,0,0,0,0,1,2,3,4,5]
state.merit??=100*(state.clears||0)
state.kills??={}
function hunterRank(){return thresholds.findLastIndex(value=>state.merit>=value)}
function merit(rank){return 100+rank*25}
function ranksForBoard(){
 const r=hunterRank()
 return [Math.max(0,r-1),r,Math.min(6,r+1),Math.min(6,r+1),Math.min(6,r+2)]
}
function roster(rank){return unlock.flatMap((min,id)=>min<=rank?[id]:[])}
function registerKill(){
 const id=gate()[stage].id
 state.kills[id]=(state.kills[id]||0)+1
 if(stage!==2)return ''
 const before=hunterRank(),value=merit(report().rank)
 state.merit+=value
 const after=hunterRank()
 return '<br>협회 공적 +'+value+(after>before?'<div class="promotion">◆　'+grades[after]+'급 헌터 승급　◆</div>':'')
}
function rankCard(){
 const rank=hunterRank(),next=thresholds[rank+1]
 return `<button class="license" onclick="hunterFile()"><b>${grades[rank]}</b><span>헌터 등급　<small>${next?grades[rank+1]+'급까지 '+(next-state.merit)+'점':'최고 등급'}</small><progress value="${state.merit-thresholds[rank]}" max="${next?next-thresholds[rank]:1}"></progress></span><small>도감 ${Object.keys(state.kills).length}/${beasts.length}　〉</small></button>`
}
function hunterFile(){
 const rank=hunterRank()
 show(`<h3>${esc(state.name)} · ${grades[rank]}급 헌터</h3>
 <strong>협회 공적　${state.merit}점</strong>
 <div class="ladder">${thresholds.map((v,i)=>`<div class="${i===rank?'current':i<rank?'done':''}">${grades[i]}<small>${v}</small></div>`).join('')}</div>
 <p>게이트 공략 시 F급 100점부터 등급마다 25점씩 더 받아요. 기준 점수에 도달하면 자동 승급합니다.</p>
 <p>다음 임무 목록은 ${grades[ranksForBoard()[0]]}~${grades[ranksForBoard()[4]]}급으로 구성됩니다.</p>
 <button class="on" onclick="bestiary()">몬스터 도감　${Object.keys(state.kills).length} / ${beasts.length}</button>`)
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
