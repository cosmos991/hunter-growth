const beasts=[
 ['늑대',0,[0,1,2,0,1],'할퀴기','송곳니 돌진'],
 ['골렘',15,[1,2,0,1,2],'돌주먹','지면 강타'],
 ['박쥐',-15,[0,0,1,2,1],'날개 베기','초음파'],
 ['전갈',5,[1,0,2,0,1],'집게 공격','꼬리 찌르기']
]
const elements=['화염','서리','암흑','뇌전']
const colors=['#ff907d','#6edfff','#d6a1ff','#ffdc83']
const gear=state.gear??={dust:0,gems:[0,0,0,0],up:[0,0,0,0,0],armor:0,relic:-1,owned:[],drops:0}
const recipes=[
 ['증기의 인장',0,1,3,1],['흑염의 눈',0,2,6,0],['폭풍의 심장',0,3,4,0,1],
 ['월식의 거울',1,2,0,3],['눈보라의 별',1,3,0,2,1],['황혼의 고리',2,3,1,1,2]
]
const weaponsByTier=[['훈련 장검','훈련 단검','훈련 대검'],['서광의 장검','그믐 단검','낙성 대검']]
const armorNames=['경량 전투복','중갑 조끼']
const roll=()=>Math.random()
function generateGate(){
 const ids=[0,1,2,3], stones=[0,1,2,3]
 const pick=list=>list.splice(Math.floor(roll()*list.length),1)[0]
 return [0,1,2].map((stage)=>{
  const id=pick(ids),el=pick(stones)
  return {id,el,hp:145+stage*55+beasts[id][1]+5*Math.floor(roll()*3),power:Math.floor(roll()*3)}
 })
}
function gate(){
 if(!state.gate){
  state.gate=generateGate()
  if(localStorage.riftBattle){
   const saved=JSON.parse(localStorage.riftBattle)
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
function scanGate(){
 const info=gate().map(({id,el,hp},i)=>`<p>${i===2?'보스':(i+1)+'구역'}　${stone(el)} ${beasts[id][0]} · HP ${hp}<br><small>${beasts[id].slice(3).join(' / ')}　·　마석과 가루 각 ${i===2?2:1}개</small></p>`).join('')
 show('<h3>게이트 탐색</h3>'+info+(state.job?'수주한 임무의 몬스터 구성은 고정됩니다.':'<button onclick="rescan()">다른 균열 탐색</button>'))
}
function rescan(){
 if(state.job)return
 state.gate=generateGate();persist();page('hub');scanGate()
}
function spawn(){
 const {id,el}=gate()[stage]
 foe.innerHTML=sprite(id)
 foe.className=(stage===2?'boss ':'')+(id===2?'flying':'')
 foe.style.setProperty('--aura',colors[el])
}
function intent(){
 const {id,power,el}=gate()[stage],species=beasts[id]
 const action=species[2][(t-1)%5]
 if(action===2)return ['숨 고르기',0]
 return [species[3+action],(action?34+stage*5:14+stage*3)+power+(el===0?2:0)]
}
function loot(){
 const {el}=gate()[stage],qty=stage===2?2:1
 gear.gems[el]+=qty;gear.dust+=qty
 let extra=''
 if(stage===2){
  if(gear.drops<3){
   extra='<br>장비 획득 · '+weaponsByTier[1][gear.drops]+' (자동 장착)'
   gear.drops++
  }else{gear.dust+=3;extra='<br>추가 마석 가루 ×3'}
 }
 persist()
 return '<p>'+stone(el)+' 마석 ×'+qty+' · 가루 ×'+qty+extra+'</p>'
}
const item=i=>(i<3?weaponsByTier[Number(gear.drops>i)][i]:armorNames[i-3])+(gear.up[i]?' +'+gear.up[i]:'')
function stats(i=state.arm,armor=gear.armor,relic=gear.relic){
 const [,,,atk=0,def=0,mp=0]=recipes[relic]||[]
 const bonus=2*gear.up[i]+(gear.drops>i?4:0)+atk+2*Math.floor(Math.sqrt(xp[i]/4))
 return {bonus,attack:arms[i][2]+bonus,defense:def+armor*3+gear.up[3+armor],energy:Math.min(4,2-armor+mp)}
}
function incoming(hit,action,weapon){
 const base=Math.max(0,hit-stats(weapon).defense)
 if(action===2)return Math.ceil(base*.15)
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
function smith(tab=0){
 modal.close()
 const list=tab===0?[0,1,2]:[3,4]
 const rows=tab<2?list.map(i=>{
 const equipped=i<3?state.arm===i:gear.armor===i-3
 const note=i<3?arms[i][1]+' · 일반 피해 '+stats(i).attack:'피해 감소 '+((i-3)*3+gear.up[i])+' · 시작 기력 '+(5-i)
 return row(i,item(i),note,equipped,'inspectItem('+i+')')
 }).join(''):recipes.map(([name,a,b],i)=>row(5,name,stone(a)+' + '+stone(b),gear.relic===i,'inspectGem('+i+')',gear.owned.includes(i)?'보유':gear.gems[a]&&gear.gems[b]?'제작 가능':'미보유')).join('')
 flow.innerHTML=`<section id="smith">
 <header><button onclick="page('hub')" aria-label="돌아가기">‹</button>장비 공방<small>가루　<strong>${gear.dust}</strong></small></header>
 <figure><h2>장비 관리</h2></figure>
 ${summary()}
 <div class="loadout">${item(state.arm)}　/　${item(3+gear.armor)}　/　${recipes[gear.relic]?.[0]||'장신구 없음'}</div>
 <div class="tabs">${['무기','방어구','마석 조합'].map((a,i)=>`<button class="${tab===i?'on':''}" onclick="smith(${i})">${a}</button>`).join('')}</div>
 ${tab===2?'<div class="pouch">'+gear.gems.map((v,i)=>stone(i)+' '+v).join(' ')+'</div>':''}
 <div class="items">${rows}</div>
 <small>${tab===2?'서로 다른 마석 두 개를 조합해 장신구를 만드세요. 한 번에 하나만 장착할 수 있습니다.':'몬스터를 처치해 얻은 마석 가루로 +5까지 강화합니다. 보스 공략 시 장검, 단검, 대검 순으로 상위 무기를 얻으며 강화 수치는 유지됩니다.'}</small></section>`
 motes(flow.querySelector('figure'),16)
 window.scrollTo(0,0)
}
function row(i,name,note,on,action,status='비교'){
 const path=['M4 20L9 15M5 11L13 19M8 14L17 4L22 2L20 7L10 17','M3 21L7 17M4 13L11 20M7 16L10 8L21 3L16 14L9 18Z','M3 21L9 15M3 11L13 21M6 14L16 2H22V8L11 18Z','M8 3L12 7L16 3L22 7L19 12L17 10V21H7V10L5 12L2 7Z','M12 2L21 6Q21 18 12 22Q3 18 3 6Z','M12 2L21 10L12 22L3 10ZM12 2L9 10L12 22L15 10ZM3 10H21'][i]
 return `<button onclick="${action}" class="${on?'on':''}"><svg class="glyph" viewBox="0 0 24 24"><path d="${path}"/></svg><span>${name}<small>${note}</small></span><small>${on?'장착 중':status} 〉</small></button>`
}
function inspectItem(i){
 const blade=i<3,cost=gear.up[i]+1,active=blade?state.arm===i:gear.armor===i-3
 const next=blade?stats(i):stats(state.arm,i-3)
 show(`<h3>${item(i)}</h3>${summary(next)}<p>${blade?arms[i][1]+' · 피해 '+(arms[i][3]+next.bonus)+' · 기력 '+arms[i][4]:'장비의 피해 감소는 방어 행동보다 먼저 적용됩니다.'}</p>
 <button ${active?'disabled':''} onclick="equip(${i})">${active?'장착 중':'장착하기'}</button>
 <button ${cost>5||gear.dust<cost?'disabled':''} onclick="upgrade(${i})">${cost>5?'최대 강화':'강화 · '+(blade?'피해 +2':'피해 감소 +1')+'　가루 '+gear.dust+'/'+cost}</button>`)
}
function equip(i){
 if(i<3)state.arm=i
 else gear.armor=i-3
 persist();smith(i<3?0:1)
}
function upgrade(i){
 const cost=gear.up[i]+1
 if(cost>5||gear.dust<cost)return
 gear.dust-=cost;gear.up[i]++;persist();smith(i<3?0:1);inspectItem(i)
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
