// Generate a formation once per contract. Turn telegraphs only read saved state.
const instincts=['공격형','방어형','지능형','암살형','마법형','광폭형','소환형']
const gradesOfEnemy=['일반','정예','희귀','영웅']
function prepareFormation(unit,n){
 if(unit.brain!=null)return
 unit.brain=unit.id%7
 if(career.raid||career.exam||career.defending||career.line||n===2)return
 unit.tier=unit.elite>=0?1:0
 if(unit.tier&&report().rank>=1)unit.tier=proc(12)&&report().rank>=3?3:proc(30)?2:1
 unit.traits=unit.tier?[unit.elite]:[]
 while(unit.traits.length<unit.tier)unit.traits.push(randomPick(eliteTraits.map((_,i)=>i).filter(v=>!unit.traits.includes(v))))
 if(unit.tier){
  const hp=unit.hp
  unit.hp=Math.round(hp*[1,1.5,2,3][unit.tier]*(unit.traits.includes(0)?1.12:1))
 }
 const count=unit.brain===6?1:proc(24)?1+Number(report().rank>=2&&proc(45)):0
 unit.adds=Array.from({length:count},()=>randomPick(roster(report().rank).filter(id=>id!==unit.id)))
}
function beginFormation(){
 const x=encounter,u=gate()[stage]
 u.brain??=u.id%7
 x.adds??=(u.adds||[]).map(id=>({id,hp:Math.ceil(u.hp*.22)}))
 x.target??=-1;x.stagger??=0
}
function hasTrait(id){return !encounter.split&&(gate()[stage].traits?.includes(id)??trait()===id)}
function weakness(){return (gate()[stage].el+1)%4}
function artElement(a){
 if(a.effect==='frost')return 1
 if(a.effect==='shock')return 3
 if(a.effect==='fire')return 0
 if(a.effect==='poison'||a.effect==='bleed')return 2
 return worn(0,w)?.gem??gear.socket
}
function elementFactor(a){
 const el=artElement(a)
 return el===weakness()?1.3:el===gate()[stage].el ? .85 : 1
}
function decideAction(action){
 const brain=gate()[stage].brain
 if(career.raid||career.exam||career.defending)return action
 if(gate()[stage].tier===3&&t%5===0)return 7
 if(brain===0&&t%4===0)return 1
 if(brain===1&&t%4===2)return 6
 if(brain===2&&encounter.last===1&&t%2===0)return 6
 if(brain===3&&h<=vital()*.35&&t%2===0)return 1
 if(brain===4&&t%3===0)return 3
 if(brain===5&&e<max()*.35&&t%2)return 1
 if(brain===6&&t===3&&encounter.adds?.length===1)return 8
 return action
}
function breakGain(a){
 if(!a||a.tactic||encounter.target>=0||encounter.broken)return 0
 const bonus=(a.effect==='frost'&&stage===2?18:0)+([2,7].includes(w)?9:0)
 return Math.round((a.stagger+bonus)*(pathFor(w).key===0?1.35:1))
}
function dealBreak(a){
 const x=encounter
 if(!e)return false
 x.stagger=(x.stagger||0)+breakGain(a)
 if(stage===2&&x.freeze){x.freeze=0;x.stagger+=18}
 if(x.stagger<100)return false
 x.broken=2;x.stagger=0
 combatFlash('무력화 · 공격 취소','skill')
 return true
}
function enemyPhaseEnd(a,hit,action){
 const x=encounter
 if(e&&a?.tactic&&(a.effect==='counter'||a.branch===1)&&hit){
  const amount=Math.round(kit(w).attack*((a.effect==='counter' ? .8 : 0)+(a.branch===1 ? .6 : 0)))
  e=Math.max(0,e-amount);combatFlash('반격 '+amount)
 }
 if(x.wall)x.wall--
 if(x.broken)x.broken--
 if(action===8&&x.adds?.length===1&&e)x.adds.push({id:gate()[stage].id,hp:Math.ceil(max()*.2)})
 x.last=k
}
function splashRatio(a){return a.effect==='area' ? .75 : a.ultimate ? .5 : 0}
function routeDamage(a,dmg){
 const x=encounter,side=x.target>=0
 for(const [i,mob] of x.adds.entries()){
  if(mob.hp<=0)continue
  mob.hp=Math.max(0,mob.hp-Math.round(dmg*(i===x.target?1:splashRatio(a))))
  if(mob.hp===0)combatFlash(beasts[mob.id][0]+' 처치')
 }
 return side?Math.round(dmg*splashRatio(a)):dmg
}
function swarmDamage(estimate=0){
 const ratio=estimate?splashRatio(activeArt()):0
 const count=(encounter.adds||[]).filter((mob,i)=>mob.hp>Math.round(estimate*(i===encounter.target?1:ratio))).length
 return count*(3+report().rank)
}
function forecastHit(){
 const art=activeArt()
 if(encounter.stagger+breakGain(art)>=100)return 0
 const estimate=k<2?projected(k):0
 if(e<=estimate*(encounter.target>=0?splashRatio(art):1))return 0
 const raw=baseIntent()[1]+swarmDamage(estimate)
 return artDefense(incoming(raw,k,w))
}
function enemyCrit(){
 // Stable across re-renders. Ordinary enemies telegraph criticals before the action.
 const u=gate()[stage]
 return !career.raid&&!career.exam&&!career.defending&&((u.id*31+t*17+career.day*11)%100)<(4+(u.tier||0)*3)
}
function targetFoe(j){
 if(busy||j>=0&&!encounter.adds[j].hp)return
 encounter.target=j;render()
}
function inspectEnemy(){
 const unit=gate()[stage],a=activeArt()
 show(`<h3>${enemy()}</h3><strong>${stage===2?'보스':gradesOfEnemy[unit.tier||0]} · ${instincts[unit.brain??unit.id%7]}</strong>
 <p>약점 ${stone(weakness())} +30% · 저항 ${stone(unit.el)} −15%<br>방어 ${report().rank*4+(hasTrait(1)?18:0)} · 효과 저항 ${statusResist()}%<br>치명타 예고 시 위력 +30% · 부하의 협공 제외</p>
 ${(unit.traits||[]).map(i=>'<p>'+eliteTraits[i]+' · '+eliteRules[i]+'</p>').join('')}
 <p>무력화 ${encounter.stagger}/100 · 이번 기술 +${breakGain(a)}<br>100에 도달하면 이번 적 행동이 취소되고 다음 턴 피해가 30% 증가합니다. 보스 빙결은 무력화로 전환됩니다.</p>
 <p>공격 속성 · ${a&&artElement(a)>=0?stone(artElement(a)):'무속성'}<br>무기 소켓이나 장착한 마석으로 공격 속성을 바꿀 수 있어요. 기술 고유 속성이 우선합니다.</p>
 ${encounter.adds.length?'<p>부하 1명당 피해 +'+(3+report().rank)+' · 대장을 쓰러뜨리면 부하들이 도망칩니다. 동료는 대장을 공격해요.</p>':''}
 <p>${battleTags()}</p>`)
 modal.scrollTop=0
}
const statusResist=()=>stage===2?25:(gate()[stage].tier||0)*5
function drawFormation(){
 const x=encounter,u=gate()[stage]
 const side=x.adds.some(mob=>mob.hp)
 const targets=document.getElementById('targets')
 targets.innerHTML=side?`<button class="${x.target<0?'aim':''}" onclick="targetFoe(-1)">대장</button>`+x.adds.map((mob,j)=>mob.hp?`<button class="${j===x.target?'aim':''}" onclick="targetFoe(${j})">${sprite(mob.id)}${mob.hp}</button>`:'').join(''):''
 const node=document.getElementById('breakBar')
 node.style.setProperty('--progress',x.stagger+'%')
 node.innerHTML=`<span>${stage===2?'보스':gradesOfEnemy[u.tier||0]} · 약점 ${stone(weakness())}</span><span>${x.broken?'무력화 · 피해 +30%':'무력화 '+x.stagger+'/100'}　›</span>`
 node.disabled=busy
}
