const beasts=[
 ['늑대',0,[0,1,2,0,1],'할퀴기','송곳니 돌진'],
 ['골렘',15,[1,2,0,1,2],'돌주먹','지면 강타'],
 ['박쥐',-15,[0,0,1,2,1],'날개 베기','초음파'],
 ['전갈',5,[1,0,2,0,1],'집게 공격','꼬리 찌르기'],
 ['슬라임',-20,[0,2,0,1],'점액 튀기기','몸통 박치기'],
 ['독거미',-5,[0,1,0,2],'독니','거미줄 포획'],
 ['고블린',-10,[0,0,1,0,2],'도끼질','기습 도약'],
 ['해골기사',10,[2,1,0,0,1],'방패 밀기','참수 베기'],
 ['오크',20,[1,0,2,1,0],'몽둥이질','대지 분쇄'],
 ['리치',0,[0,2,1,1,2],'영혼 탄환','망자의 손'],
 ['우두귀',25,[0,1,1,2,0],'뿔치기','광란의 도끼'],
 ['흑룡',35,[1,2,0,1,0,2],'꼬리 휩쓸기','멸망의 숨결'],
 ['가시멧돼지',10,[0,0,1,2],'엄니 밀기','가시 돌진'],
 ['철갑게',18,[2,0,1,2,1],'집게 물기','갑각 분쇄'],
 ['외눈마',-14,[0,3,2,1,0],'촉수 채찍','마안 광선'],
 ['낫사마귀',-8,[0,1,2,1,0],'낫 베기','십자 절단'],
 ['적익 하피',-12,[1,2,0,3,0],'깃털 사격','급강하'],
 ['왕관코브라',-5,[0,4,0,2,1],'독니 물기','똬리 조이기'],
 ['망령무사',6,[2,1,3,0,1],'발도','월광 참격'],
 ['고목정령',28,[4,0,2,1,2],'뿌리 휘감기','거목 내려치기'],
 ['황혼사신',-8,[3,2,1,0,4],'혼령 베기','종말의 낫'],
 ['광란곰',22,[1,0,0,2,1,2],'발톱 후리기','쌍권 강타'],
 ['수정사슴',12,[0,3,1,2,3,0],'뿔 찌르기','수정 폭쇄'],
 ['그리핀',18,[0,1,2,0,3,1],'날개 강풍','천공 낙하'],
 ['삼두견',24,[0,0,4,1,2,1],'연속 물기','삼중 포효'],
 ['사막심판관',20,[3,0,1,2,4,1],'지팡이 타격','영혼 심판'],
 ['용암거신',42,[0,1,2,3,1,2,1],'용암 주먹','화산 폭발'],
 ['공허천사',30,[3,1,2,4,0,1,2],'빛의 창','최후의 심판'],
 ['독갓버섯',-18,[0,2,5,0,1],'포자 뿜기','갓 박치기'],
 ['역병쥐',-15,[0,0,2,1,0],'앞니 베기','쥐떼 습격'],
 ['미믹',7,[2,1,0,6,2],'혀 채찍','보물함 덮치기'],
 ['가시복',4,[5,0,2,1,0],'물대포','가시 난사'],
 ['황금말벌',-10,[0,1,3,2,0],'날개 베기','맹독침'],
 ['늪두꺼비',15,[4,2,0,5,1],'진흙 뱉기','늪지 도약'],
 ['호박지기',2,[0,6,1,0,2],'낫 휘두르기','수확의 밤'],
 ['강철악어',24,[6,0,2,1,6,0],'꼬리 강타','강철 턱'],
 ['유령해파리',-9,[3,5,0,2,1,4],'촉수 채찍','심해 방전'],
 ['비늘창병',14,[1,6,2,0,1,0],'창 찌르기','역린 관통'],
 ['흑암가고일',20,[2,6,0,1,2,1],'석익 베기','성벽 붕괴'],
 ['해룡',26,[5,3,0,1,2,1],'해류 절단','해일'],
 ['태엽거신',35,[0,5,5,1,2,6],'피스톤 펀치','과부하 폭발'],
 ['백야구미호',16,[6,4,0,2,3,1],'꼬리 휩쓸기','여우불 폭풍'],
 ['불사조',28,[5,1,2,0,4,5,1],'불깃 사격','태양 낙하'],
 ['심연군주',46,[6,1,0,5,2,3,1],'마검 파동','심연의 처형']
]
const elements=['화염','서리','암흑','뇌전']
const colors=['#ff907d','#6edfff','#d6a1ff','#ffdc83']
const gear=state.gear??={dust:0,gems:[0,0,0,0],up:[0,0,0,0,0],armor:0,relic:-1,owned:[],drops:0}
// One evolving stone per element. The four raw stacks also fund legacy recipes.
gear.cutStones??=[null,null,null,null]
gear.socket??=-1
const facetNames=['공격 피해','피해 감소','회복약 효과','스킬 추가 피해','시작 기력']
const facetCount=rank=>1+Number(rank>=2)+Number(rank>=4)
const facetMax=rank=>[2+Math.floor(rank/2),1+Math.floor(rank/3),4+rank,3+rank,1]
const innate=(el,rank)=>[1+rank,1+rank,3+2*rank,2+rank][el]
function stoneStats(el=gear.socket){
 const totals=[0,0,0,0,0],gem=gear.cutStones[el]
 if(gem){
  totals[el]=innate(el,gem.rank)
  for(const {type,value} of gem.facets)totals[type]+=value
 }
 return totals
}

function facetChoices(gem,index){
 return facetMax(gem.rank).flatMap((max,type)=>{
  if(gem.facets.some((slot,j)=>j!==index&&slot.type===type))return []
  const values=Array.from({length:max},(_,n)=>n+1).filter(value=>gem.facets[index]?.type!==type||gem.facets[index].value!==value)
  return values.length?[{type,values}]:[]
 })
}
function rollFacet(gem,index){
 const choices=facetChoices(gem,index)
 const {type,values}=choices[Math.floor(Math.random()*choices.length)]
 return {type,value:values[Math.floor(Math.random()*values.length)]}
}
// Indexed by target rank. The first F stone is guaranteed.
const fusionChance=rank=>[100,18,20,22,24,26,28][rank]
const fusionLoss=rank=>Math.ceil(fusionCost(rank)/4)
function fusionCost(rank){return rank===0?2:2**rank}
function fuseStone(el,rank){
 if(!Number.isInteger(el)||el<0||el>=elements.length)return false
 const gem=gear.cutStones[el]||{rank:-1,facets:[]}
 if(gem.pending||rank!==gem.rank+1||rank>=7||gear.gems[el]<fusionCost(rank))return false
 if(rank>0&&Math.floor(Math.random()*100)>=fusionChance(rank)){
  gear.gems[el]-=fusionLoss(rank)
  persist()
  return false
 }
 gear.gems[el]-=fusionCost(rank)
 gem.rank=rank
 if(gem.facets.length<facetCount(rank))gem.facets.push(rollFacet(gem,gem.facets.length))
 gear.cutStones[el]=gem
 persist()
 return true
}
function cutFacet(el,index){
 const gem=gear.cutStones[el]
 if(!Number.isInteger(index)||!gem?.facets[index]||gem.pending||gear.gems[el]<1||gear.dust<gem.rank+1)return false
 gear.gems[el]--;gear.dust-=gem.rank+1
 gem.pending={index,next:rollFacet(gem,index)}
 persist()
 return true
}
function resolveFacet(el,accept){
 const gem=gear.cutStones[el]
 if(!gem?.pending)return false
 if(accept)gem.facets[gem.pending.index]=gem.pending.next
 delete gem.pending
 persist()
 return true
}
function socketStone(el){
 if(!gear.cutStones[el])return
 gear.socket=gear.socket===el?-1:el
 persist()
}
const recipes=[
 ['증기의 인장',0,1,3,1],['흑염의 눈',0,2,6,0],['폭풍의 심장',0,3,4,0,1],
 ['월식의 거울',1,2,0,3],['눈보라의 별',1,3,0,2,1],['황혼의 고리',2,3,1,1,2]
]
const weaponsByTier=[['훈련 장검','훈련 단검','훈련 대검'],['서광의 장검','그믐 단검','낙성 대검']]
const armorNames=['경량 전투복','중갑 조끼']
// Each row is an independent grade. Columns are ore, hide and boss core.
gear.stock??=Array.from({length:7},()=>[0,0,0])
gear.tiers??=Array(5).fill(-1)
// Best roll for each slot and gate grade. Pre-quality equipment retains its stats.
gear.quality??=gear.tiers.map(active=>Array.from({length:7},(_,r)=>r===active?0:-1))
const qualities=[
 ['일반',50,'#c4cfe0',0,0],
 ['고급',30,'#74f4aa',2,3],
 ['희귀',15,'#6dcaff',4,6],
 ['영웅',4,'#cf9fff',7,10],
 ['전설',1,'#ffcf64',10,15]
]
function rollQuality(){
 let ticket=Math.floor(Math.random()*100)
 return qualities.findIndex(([,chance])=>(ticket-=chance)<0)
}
function qualityAt(i,r=gear.tiers[i]){return gear.quality[i][r]??-1}
function qualityPower(i,q=qualityAt(i)){return qualities[q]?.[isWeapon(i)?3:4]??0}
function qualityName(q){return q<0?'':`<b style="color:${qualities[q][2]}">${qualities[q][0]}</b>`}
function optionName(i){return isWeapon(i)?'스킬 피해':'회복약 효과'}
function qualityTable(i){
 return '<div class="odds">'+qualities.map(([label,chance,color],q)=>
 `<div style="--hue:${color}"><b>${label}</b><span>${chance}%</span><small>+${qualityPower(i,q)}</small></div>`).join('')+'</div>'
}
const materialNames=['균열 광석','마수 가죽','게이트 핵']
const series=['강철','은빛','청월','흑요','서광','천뢰','성운']
const tierColors=['#bfccdc','#79ebbc','#6adfff','#87a8ff','#d3a2ff','#ffa875','#ffdb69']
const slots=['장검','단검','대검','경갑','중갑','장궁','건틀릿','전투 망치','마도 지팡이']
// Preserve legacy armor ids 3 and 4 when extending the weapon roster.
const weaponIds=[0,1,2,5,6,7,8]
const isWeapon=i=>weaponIds.includes(i)
const ownedWeapon=i=>isWeapon(i)&&(i<3||gear.tiers[i]>=0)
for(const i of weaponIds){
 gear.up[i]??=0
 gear.tiers[i]??=-1
 gear.quality[i]??=Array(7).fill(-1)
}
const recipesBySlot=[[3,1,1],[2,2,1],[3,2,1],[1,3,1],[2,3,1],[2,3,1],[3,3,1],[4,1,1],[2,1,2]]
const tierCost=[1,2,3,5,8,12,16]
function requirements(slot,rank){return recipesBySlot[slot].map(n=>n*tierCost[rank])}
function gearBonus(i,rank=gear.tiers[i]){
 if(rank<0)return i<3&&gear.drops>i?4:0
 return isWeapon(i)?5+rank*2:1+rank
}
function awardParts(rank,zone){
 const amounts=[1,1,Number(zone===2)]
 amounts.forEach((v,j)=>gear.stock[rank][j]+=v)
 return '<br><strong>'+grades[rank]+'급 재료</strong> · 광석 1 · 가죽 1'+(zone===2?' · 핵 1':'')
}
function craftedName(i,rank){
 return grades[rank]+'급 '+series[rank]+' '+slots[i]+(gear.up[i]?' +'+gear.up[i]:'')
}
function craftStatus(i,rank){
 if(!Number.isInteger(i)||i<0||i>=slots.length||!Number.isInteger(rank)||rank<0||rank>=7)return '잘못된 설계도'
 if(qualityAt(i,rank)===4)return '전설 보유'
 return requirements(i,rank).every((n,j)=>gear.stock[rank][j]>=n)?'제작 가능':'재료 부족'
}
function forgeItem(i,rank){
 if(craftStatus(i,rank)!=='제작 가능')return false
 const needed=requirements(i,rank)
 gear.stock[rank]=gear.stock[rank].map((n,j)=>n-needed[j])
 const q=rollQuality(),prior=qualityAt(i,rank)
 gear.quality[i][rank]=Math.max(q,prior)
 // Switch only when neither the base nor the quality bonus is reduced.
 if(rank>gear.tiers[i]&&qualityAt(i,rank)>=qualityAt(i))gear.tiers[i]=rank
 gear.lastCraft={i,rank,q,prior}
 persist()
 return true
}
function materialStrip(rank,needed){
 const shapes=['M3 17L5 8L13 3L21 10L19 19L9 21ZM5 8L12 10L13 3M12 10L9 21M12 10L21 10','M6 2Q12 7 18 2L22 6Q16 12 22 18L18 22Q12 17 6 22L2 18Q8 12 2 6ZM9 8L15 16M9 16L15 8','M12 2L21 7V17L12 22L3 17V7ZM12 6L17 12L12 18L7 12Z']
 return '<div class="materials">'+materialNames.map((name,j)=>{
  const qty=gear.stock[rank][j]
  return `<div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[j]}"/></svg><small>${name}</small><b class="${needed&&qty<needed[j]?'short':''}">${qty}${needed?' / '+needed[j]:''}</b></div>`
 }).join('')+'</div>'
}
function craftPanel(rank){
 return `<section id="plans" style="--tier:${tierColors[rank]}">
 <div class="row"><strong>제작 재료</strong><small>${grades[rank]}급 게이트에서 획득</small></div>
 <div class="tierPick">${Array.from(grades,(name,r)=>`<button aria-pressed="${r===rank}" style="--tone:${tierColors[r]}" onclick="smith(3,${r})">${name}</button>`).join('')}</div>
 ${materialStrip(rank)}
 <div class="row"><strong>${grades[rank]}급 · ${series[rank]} 설계도</strong><small>같은 등급 재료만 사용</small></div>
 <div class="items">${slots.map((_,i)=>row(i,craftedName(i,rank)+' '+qualityName(qualityAt(i,rank)),(isWeapon(i)?'공격 피해 +':'피해 감소 +')+gearBonus(i,rank),false,'inspectPlan('+i+','+rank+')',craftStatus(i,rank))).join('')}</div>
 </section>`
}
function inspectPlan(i,rank){
 const status=craftStatus(i,rank),best=qualityAt(i,rank),selected=gear.tiers[i]===rank
 const chance=qualities.slice(best+1).reduce((total,q)=>total+q[1],0)
 show(`<section class="rollPlan" style="--tier:${tierColors[rank]}">
 <h3>${craftedName(i,rank)}</h3>
 ${isWeapon(i)?'<small>'+arms[i][1]+' · '+arms[i][5]+' · 기력 '+arms[i][4]+'</small>':''}
 <small>사용 중인 등급 · ${item(i)} ${qualityName(qualityAt(i))}</small>
 <div class="row">${isWeapon(i)?'공격 피해':'피해 감소'} 보너스<strong>+${gearBonus(i)} → +${gearBonus(i,rank)}</strong></div>
 ${best<0?'':`<div class="row">${qualityName(best)}<span>${optionName(i)} +${qualityPower(i,best)}</span></div>
 <button ${selected?'disabled':''} onclick="useGrade(${i},${rank})">${selected?'현재 사용 중인 등급':'이 등급으로 변경'}</button>`}
 <div class="row">품질 확률<small>${optionName(i)} 추가량</small></div>
 ${qualityTable(i)}
 <div class="row">${grades[rank]}급 재료<small>보유 / 필요</small></div>${materialStrip(rank,requirements(i,rank))}
 <small>${best>=0?'품질 상승 확률 '+chance+'%. 같은 품질이나 낮은 품질이 나와도 재료는 소모되고 최고 품질이 유지돼요.':'제작할 때마다 품질을 뽑아요. 등급별 최고 품질을 보관하고 강화 수치와 숙련도를 공유해요.'}</small>
 <button class="on" ${status==='제작 가능'?'':'disabled'} onclick="completeCraft(${i},${rank})">${status==='제작 가능'?(best<0?'재료 소모 및 제작':'재료 소모 및 재제작'):status}</button></section>`)
 modal.scrollTop=0
}
function useGrade(i,rank){
 if(qualityAt(i,rank)<0)return
 gear.tiers[i]=rank
 persist();smith(3,rank);inspectItem(i)
}
function completeCraft(i,rank){
 if(!forgeItem(i,rank))return
 smith(3,rank)
 const {q,prior}=gear.lastCraft
 const selected=gear.tiers[i]===rank
 const equipped=isWeapon(i)?state.arm===i:gear.armor===i-3
 const improved=q>prior
 const best=Math.max(q,prior)
 const result=prior<0?'제작 성공':improved?'품질 상승':'품질 상승 실패'
 const note=!selected?'제작 탭에 보관했어요.':equipped?'장착 중인 장비에 적용했어요.':'공방에 보관했어요.'
 show(`<section class="forgeResult ${improved?'won':'miss'}" style="--hue:${qualities[best][2]};--flare:${improved?qualities[q][2]:'#ff8262'}">
 <div class="forgeStage" aria-hidden="true">${forgeArt(i,improved?q:0)}<canvas></canvas></div>
 <div class="forgeInfo" role="status">
 <h2>${result}</h2>
 <div class="forgeItem">${qualityName(best)} ${craftedName(i,rank)}</div>
 <strong>${optionName(i)} ${prior>=0&&improved?'+'+qualityPower(i,prior)+' → ':''}+${qualityPower(i,best)}</strong>
 <p>${improved?note:'이번 결과 · '+qualityName(q)+'<br>재료를 소모하고 기존 '+qualityName(best)+' 장비를 유지했어요.'}</p>
 </div></section>
 ${!selected?`<button onclick="inspectPlan(${i},${rank})">등급 비교</button>`:equipped?'':'<button onclick="equip('+i+')">바로 장착</button>'}
 ${qualityAt(i,rank)<4?`<button onclick="inspectPlan(${i},${rank})">재제작 확인</button>`:''}`)
 animateForge(modal.querySelector('.forgeStage'),improved,q)
 modal.scrollTop=0
}
const roll=()=>Math.random()
function generateGate(){
 const r=state.report=makeReport(!!storyStorage.riftBattle)
 const ids=roster(r.rank), stones=[0,1,2,3]
 const pick=list=>list.splice(Math.floor(roll()*list.length),1)[0]
 return [0,1,2].map((stage)=>{
  const id=pick(ids),el=pick(stones)
  return {id,el,hp:145+r.rank*15+stage*55+beasts[id][1]+5*Math.floor(roll()*3),power:r.risk-1+Math.floor(roll()*3)}
 })
}
function gate(){
 if(career.raid)return [null,null,career.raid.boss]
 if(career.defending)return [null,null,crisis().boss]
 if(!state.gate){
  state.gate=generateGate()
  if(storyStorage.riftBattle){
   const saved=JSON.parse(storyStorage.riftBattle)
   state.gate=state.gate.map((_,i)=>({id:0,el:i,hp:145+55*i,power:0}))
   state.gate[saved.stage].hp=Math.max(saved.e,state.gate[saved.stage].hp)
  }
  persist()
 }
 return state.gate
}
function sprite(id){return '<span aria-hidden="true" class="beast b'+id+'"></span>'}
function stone(i){return '<span style="color:'+colors[i]+'">◆ '+elements[i]+'</span>'}
function preview(){
 return '<div class="scout">'+gate().map(({id,el},i)=>`<div>${sprite(id)}<span>${i===2?'보스 · ':''}${beasts[id][0]}<br>${stone(el)}</span></div>`).join('')+'</div>'
}
const penalties=['없음','회복 억제','기력 저하','마력 누출']
const penaltyDetails=['불이익 없음','회복약 기본 회복량 45 → 30','방어 시 기력 회복 2 → 1','각 구역 시작 기력 −1']
function makeReport(legacy=false){
 const rank=legacy?0:Math.floor(roll()*3)
 const risk=1+rank+Number(!legacy&&roll()<.45)
 const potential=Math.min(5,risk+1+Number(roll()<.4))
 const chance=legacy?0:25+rank*15
 return {rank,risk,potential:legacy?risk:potential,chance,surge:roll()*100<chance,
  penalty:legacy?0:1+Math.floor(roll()*3),secret:Math.floor(roll()*4)}
}
function report(){
 if(career.raid)return career.raid.report
 if(career.defending)return crisis().report
 gate()
 if(!state.report){state.report=makeReport(true);persist()}
 return state.report
}
const grade=()=>grades[report().rank]
const penalty=()=>report().penalty
const healValue=()=>(penalty()===1?30:45)+qualityPower(3+gear.armor)+stoneStats()[2]
const guardGain=()=>penalty()===2?1:2
const initialEnergy=()=>Math.max(0,stats(w).energy-Number(penalty()===3))
const enraged=()=>!career.line&&stage===2&&t>=5&&report().surge
const surgePower=()=>3*(report().potential-report().risk)
function riskBars(){
 const r=report(),risk=ratedRisk(r),potential=Math.min(5,r.potential+hazard())
 return '<div class="risks">'+[risk,potential].map((v,j)=>`<div>${j?'잠재 위험도':'위험도'} <b>${v}/5</b><div>${[1,2,3,4,5].map(n=>'<span class="'+(n<=v?'filled':'')+'"></span>').join('')}</div></div>`).join('')+'</div>'
}
function gateSummary(){
 if(commission()!==0)return riskBars()
 return riskBars()+preview()+'<div class="modifiers"><span>디버프 · '+penalties[penalty()]+'</span><span>숨겨진 보상 · ?</span></div>'
}
function scanGate(){
 if(commission()!==0&&!career.defending&&!career.raid&&!career.exam){
  show(`<h3>${esc(titleOfGate())} · ${grade()}급</h3>${contractSummary()}${riskBars()}
  ${commission()===2?preview()+'<p>방어선 100 · 적 처치 시 손실 없음. 기술 −6, 방어 −4, 그 외 −10. 연속 방어 시 추가 손실.</p>':'<p>5개 구역 · 도구 2회 · 안정도가 0이 되기 전에 목표를 달성하고 귀환하세요.</p>'}
  ${state.job?'<button onclick="returnContract()">수주 취소 · 목록으로 반환</button>':'<button class="on" onclick="acceptMission()">임무 수주</button><button onclick="listMissions()">목록으로</button>'}`)
  modal.scrollTop=0;return
 }
 const r=report()
 const info=gate().map(({id,el,hp},i)=>`<div class="target">${sprite(id)}<div>${i===2?'보스':(i+1)+'구역'}　${stone(el)} ${beasts[id][0]}<small>${beasts[id].slice(3).concat(moveEffects.slice(3).filter((_,j)=>beasts[id][2].includes(j+3))).join(' / ')}</small></div><small>HP ${hp}</small></div>`).join('')
 show(`<section class="report"><h3>${esc(titleOfGate())}　·　${grade()}급</h3>
 ${contractSummary()}${riskBars()}
 ${hazard()?'<small>도시 경보 · 위험도 +'+hazard()+' (최대 5) · 적 공격력 +'+2*hazard()+'</small>':''}
 <p>보스전 5턴부터 ${r.chance?'광폭화 확률 '+r.chance+'% · 발동 시 공격력 +'+surgePower():'광폭화 없음'}</p>
 <strong>몬스터 구성</strong>${info}
 <p>디버프　${penalties[r.penalty]}<br><small>${penaltyDetails[r.penalty]}</small></p>
 <strong>기본 보상 · 협회 공적 +${merit(r.rank)}</strong><p>처치 시 해당 속성 마석 원석과 가루 각 1개, 보스는 각 2개<br>의뢰 보수 · ${won(gatePay(r.rank))}<br>공략 보너스 · 가루 ${3+r.rank}개<br><strong>${grade()}급 제작 재료</strong> · 광석 3 · 가죽 3 · 핵 1</p>
 <strong>숨겨진 보상　?</strong><p>보스전에서 회복약을 쓰지 않고 승리하면 발견합니다.</p></section>
 ${!battle.hidden?'전투 중에는 임무를 변경할 수 없습니다.':state.job?'<button onclick="returnContract()">수주 취소 · 목록으로 반환</button>':'<button class="on" onclick="acceptMission()">임무 수주</button><button onclick="listMissions()">목록으로</button>'}`)
 modal.scrollTop=0
}
function spawn(){
 document.getElementById('gateName').textContent=titleOfGate()
 const {id,el}=gate()[stage]
 foe.innerHTML=sprite(id)
 foe.className=(stage===2?'boss ':'')+([2,9,14,16,20,23,27,31,32,36,38,42].includes(id)?'flying':'')
 foe.style.setProperty('--aura',colors[el])
}
const moveEffects=['','','숨 고르기','기력 흡수','생명 흡수','집중 포격','기술 반격']
function monsterMove(id,turn){
 if(career.raid)return raidMove(turn)
 const pattern=beasts[id][2]
 return pattern[(turn-1)%pattern.length]
}
function resolveMonsterMove(action,hit){
 if(hit<=0)return
 if(action===3&&k!==2&&m>0){
  m--
  historyLines.push('기력 흡수 · 기력 −1')
 }
 if(action===4){
  const amount=Math.min(max()-e,Math.ceil(hit/2))
  e+=amount
  if(amount)historyLines.push('생명 흡수 · 적 체력 +'+amount)
 }
}
function intent(choice=typeof k==="number"?k:0){
 const {id,power,el}=gate()[stage],species=beasts[id]
 const action=monsterMove(id,t)
 if(action===2)return ['숨 고르기',0]
 if(action===5&&choice<2)return ['집중 포격 차단',0]
 const heavy=action===1||action===5||(action===6&&choice===1)
 const base=heavy?34+stage*5:action===3||action===4?22+stage*4:14+stage*3
 const raw=base+power+hazard()*2+(el===0?2:0)+(enraged()?surgePower():0)
 if(career.raid)return [action===1?career.raid.heavy:moveEffects[action]||species[3+action],Math.round(raw*career.raid.atk)]
 return [moveEffects[action]||species[3+action],raw]
}
function loot(){
 const {el}=gate()[stage],qty=stage===2?2:1
 gear.gems[el]+=qty;gear.dust+=qty
 let extra=registerKill()+awardParts(report().rank,stage)
 if(stage===2){
  const pay=gatePay(report().rank)
  career.cash+=pay
  career.tickets++
  extra+='<br>동료 모집권 +1장'
  extra+='<br>의뢰 보수 +'+won(pay)
  const r=report()
  extra+=ordinaryResult(report().rank)+crisisClear()
  gear.dust+=3+r.rank
  extra+='<br>추가 마석 가루 ×'+(3+r.rank)
  if(p===2){
   gear.gems[r.secret]+=2
   extra+='<br><strong>숨겨진 보상 발견</strong> · '+stone(r.secret)+' 마석 원석 ×2'
  }else extra+='<br>숨겨진 보상 미발견 · 회복약 사용'
 }
 persist()
 return '<p>'+stone(el)+' 마석 원석 ×'+qty+' · 가루 ×'+qty+extra+'</p>'
}
const item=i=>gear.tiers[i]>=0?craftedName(i,gear.tiers[i]):(i>=5?slots[i]+' · 미제작':isWeapon(i)?weaponsByTier[Number(gear.drops>i)][i]:armorNames[i-3])+(gear.up[i]?' +'+gear.up[i]:'')
function stats(i=state.arm,armor=gear.armor,relic=gear.relic,socket=gear.socket){
 const [power,shield,,,energy]=stoneStats(socket)
 const [,,,atk=0,def=0,mp=0]=recipes[relic]||[]
 const [bossAtk,bossDef]=gear.bossSlots?bossStats():[0,0]
 const bonus=bossAtk+power+2*gear.up[i]+gearBonus(i)+atk+2*Math.floor(Math.sqrt(xp[i]/4))
 return {bonus,attack:arms[i][2]+bonus,defense:bossDef+shield+def+armor*3+gear.up[3+armor]+gearBonus(3+armor),energy:Math.min(4,2-armor+mp+energy)}
}
function incoming(hit,action,weapon){
 const base=Math.max(0,hit-stats(weapon).defense)
 if(action===2)return Math.ceil(base*.15)
 if(action===1&&weapon===7)return Math.ceil(base*.5)
 if(action===1&&weapon<2)return weapon===1?0:Math.max(0,base-15)
 return base
}
function summary(next){
 const now=stats()
 return '<div class="numbers">'+[['attack','일반 피해'],['defense','피해 감소'],['energy','시작 기력']].map(([key,title])=>{
 const diff=next?next[key]-now[key]:0
 return '<div><small>'+title+'</small><b>'+now[key]+'</b>'+(diff?'<em style="color:'+(diff>0?'#62fada':'#ff94a9')+'">'+(diff>0?'+':'')+diff+'</em>':'')+'</div>'
 }).join('')+'</div>'
}
function smith(tab=0,rank=Math.max(0,gear.stock.findLastIndex(v=>v[2]>0))){
 modal.close()
 const list=tab===0?weaponIds:[3,4]
 const rows=tab===3?'':tab<2?list.map(i=>{
 if(tab===0&&!ownedWeapon(i))return row(i,slots[i],arms[i][1]+' · '+arms[i][5],false,'inspectPlan('+i+','+rank+')','제작')
 const equipped=isWeapon(i)?state.arm===i:gear.armor===i-3
 const note=isWeapon(i)?arms[i][1]+' · 일반 피해 '+stats(i).attack:'피해 감소 '+((i-3)*3+gear.up[i]+gearBonus(i))+' · 시작 기력 '+(5-i)
 return row(i,item(i)+' '+qualityName(qualityAt(i)),note,equipped,'inspectItem('+i+')')
 }).join(''):recipes.map(([name,a,b],i)=>row(9,name,stone(a)+' + '+stone(b),gear.relic===i,'inspectGem('+i+')',gear.owned.includes(i)?'보유':gear.gems[a]&&gear.gems[b]?'제작 가능':'미보유')).join('')
 flow.innerHTML=`<section id="smith">
 <header><button onclick="page('hub')" aria-label="돌아가기">‹</button>장비 공방<small>가루　<strong>${gear.dust}</strong></small></header>
 <figure><h2>장비 관리</h2></figure>
 ${summary()}
 <div class="loadout">${item(state.arm)}　/　${item(3+gear.armor)}　/　${recipes[gear.relic]?.[0]||'장신구 없음'}${gear.socket<0?'':'<br>'+stone(gear.socket)+' '+grades[gear.cutStones[gear.socket].rank]+'급 마석'}</div>
 <button class="bossLink" onclick="bossForge()">◆　보스 장비 제작 · 증표 교환　›</button>
 <button class="lookButton" onclick="appearance()">✧　AI 외형 변경　›</button>
 <div class="tabs">${['무기','방어구','마석 조합','제작'].map((a,i)=>`<button class="${tab===i?'on':''}" onclick="smith(${i})">${a}</button>`).join('')}</div>
 ${tab===2?stoneBench():''}
 ${tab===3?craftPanel(rank):'<div class="items">'+rows+'</div>'}
 <small>${tab===3?'구역마다 광석과 가죽을 하나씩 얻고, 보스에게서 핵을 하나 더 얻습니다.':tab===2?'서로 다른 마석 두 개를 조합해 장신구를 만드세요. 한 번에 하나만 장착할 수 있습니다.':'몬스터를 처치해 얻은 마석 가루로 +5까지 강화합니다. 제작 탭에서 게이트 재료로 상위 장비를 만들 수 있습니다.'}</small></section>`
 motes(flow.querySelector('figure'),16)
 window.scrollTo(0,0)
}
function row(i,name,note,on,action,status='비교'){
 const path=['M4 20L9 15M5 11L13 19M8 14L17 4L22 2L20 7L10 17','M3 21L7 17M4 13L11 20M7 16L10 8L21 3L16 14L9 18Z','M3 21L9 15M3 11L13 21M6 14L16 2H22V8L11 18Z','M8 3L12 7L16 3L22 7L19 12L17 10V21H7V10L5 12L2 7Z','M12 2L21 6Q21 18 12 22Q3 18 3 6Z','M3 3Q18 5 21 21L3 3ZM4 20L20 4M14 4H20V10','M5 13V6Q5 3 9 5V3H13V5H17V7H20V14L16 18V22H7V18L3 14V10H6M7 18H16M9 5V10M13 5V10M17 7V11','M3 20L13 10M5 6L9 2L22 15L18 19Z','M3 21L15 9M13 3L21 2L20 10L13 9ZM4 16L8 20','M12 2L21 10L12 22L3 10ZM12 2L9 10L12 22L15 10ZM3 10H21'][i]
 return `<button onclick="${action}" class="${on?'on':''}"><svg class="glyph" viewBox="0 0 24 24"><path d="${path}"/></svg><span>${name}<small>${note}</small></span><small>${on?'장착 중':status} 〉</small></button>`
}
function inspectItem(i){
 const blade=isWeapon(i),cost=gear.up[i]+1,active=blade?state.arm===i:gear.armor===i-3
 const next=blade?stats(i):stats(state.arm,i-3)
 show(`<h3>${item(i)} ${qualityName(qualityAt(i))}</h3>${summary(next)}${gear.tiers[i]<0?'':'<p>'+optionName(i)+' +'+qualityPower(i)+'</p>'}<p>${blade?arms[i][1]+' · 피해 '+(arms[i][3]+next.bonus+qualityPower(i)+stoneStats()[3])+' · 기력 '+arms[i][4]+'<br>'+arms[i][5]:'장비의 피해 감소는 방어 행동보다 먼저 적용됩니다.'}</p>
 <button ${active?'disabled':''} onclick="equip(${i})">${active?'장착 중':'장착하기'}</button>
 <button ${cost>5||gear.dust<cost?'disabled':''} onclick="upgrade(${i})">${cost>5?'최대 강화':'강화 · '+(blade?'피해 +2':'피해 감소 +1')+'　가루 '+gear.dust+'/'+cost}</button>`)
}
function equip(i){
 if(isWeapon(i)&&!ownedWeapon(i))return
 if(isWeapon(i))state.arm=i
 else gear.armor=i-3
 persist();smith(isWeapon(i)?0:1)
}
function upgrade(i){
 const cost=gear.up[i]+1
 if(cost>5||gear.dust<cost)return
 gear.dust-=cost;gear.up[i]++;persist();smith(isWeapon(i)?0:1);inspectItem(i)
}
function inspectGem(i){
 const [name,a,b,x,y,z=0]=recipes[i],owned=gear.owned.includes(i),active=gear.relic===i
 show(`<h3>${name}</h3>${summary(stats(state.arm,gear.armor,active?-1:i))}
 <p>${['피해 +'+x,'피해 감소 +'+y,'시작 기력 +'+z].filter(v=>!v.endsWith('+0')).join(' · ')}</p>
 ${owned?'':stone(a)+' '+gear.gems[a]+'/1　'+stone(b)+' '+gear.gems[b]+'/1'}
 <button ${!owned&&(!gear.gems[a]||!gear.gems[b])?'disabled':''} onclick="combine(${i})">${active?'해제하기':owned?'장착하기':'조합 후 장착'}</button>`)
}
function combine(i){
 const [,a,b]=recipes[i]
 if(!gear.owned.includes(i)){
  if(!gear.gems[a]||!gear.gems[b])return
  gear.gems[a]--;gear.gems[b]--;gear.owned.push(i)
 }
 gear.relic=gear.relic===i?-1:i;persist();smith(2)
}
