let bagFilter=-1,bagOrder=0,workTab=0,workGrade=0
const bySlot=['공격','체력','방어','공격','체력','공격','공격','공격']
function pieceIcon(x){
 const paths=['M4 20L10 14M4 12L12 20M8 14L18 3H21V6L10 16','M4 19V10Q12 -4 20 10V19L15 21V14L19 11H5L9 14V21Z','M3 5L12 2L21 5V11Q21 18 12 22Q3 18 3 11Z M12 3V21','M6 20L3 10L7 12V5H10V3H14V5H18V8H21L18 20Z M6 17H18','M9 3H19V16L21 21H3V17L10 13Z M10 7H18','M3 3L12 14L21 3M8 17L12 13L16 17L12 22Z','M5 14A7 7 0 1 0 19 14A7 7 0 1 0 5 14 M8 5L12 2L16 5L12 9Z']
 return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[x.slot]}"/></svg>`
}
let selectedSlot=0
function gearArt(x){
 const k=x.kind===9?[0,7,8,10,11,12,13+(x.id%2||0)][x.slot]:[0,1,2,8,9,3,4,5,6][x.kind]
 return `<i aria-hidden="true" class="gearArt" style="background-position:${k%4*100/3}% ${Math.floor(k/4)*100/3}%"></i>`
}
function pieceCard(x){
 return `<button class="piece relicCell" style="--hue:${hues[x.tier]}" onclick="pieceInfo(${x.id})">
 ${gearArt(x)}<em>${x.lock?'◆ ':''}${inUse(x)?'장착':grades[x.r]+'급'}</em>
 <b>${itemLabel(x)}</b><small>${rarityNames[x.tier]} · ${x.q}%</small></button>`
}
function armoryHeader(tab){
 return `<header><button onclick="page('hub')" aria-label="돌아가기">‹</button>장비 공방
 <button class="wallet" onclick="workMenu()"><span>가루 ${gear.dust}</span><span>파편 ${bag.shards}</span></button>
 <button onclick="workMenu()" aria-label="공방 메뉴">⋯</button></header>
 <div class="tabs">${['장비','가방 '+bag.items.length,'마석','제작'].map((name,i)=>`<button class="${tab===i?'on':''}" onclick="${i===1?'openSlot(-1)':'warehouse('+i+')'}">${name}</button>`).join('')}</div>`
}
function workMenu(){
 show(`<h3>장비 공방</h3><p>가방 ${bag.items.length}/100 · 마석 가루 ${gear.dust} · 파편 ${bag.shards}</p>
 <button onclick="buildSheet()">상세 능력치</button><button onclick="presetMenu()">장비 · 스킬 프리셋</button>
 <button onclick="training()">기본 장비</button><button onclick="bossForge()">보스 세트 제작 · 증표 교환</button>
 <button onclick="heroArtMenu()">공방 일러스트 변경</button><button onclick="appearance()">AI 전투 외형 변경</button>
 <button onclick="lootGuide()">드롭 확률 · 가공과 전투 안내</button>`)
}
function heroStudio(){
 const url=portraitFiles.get(customArt.armoryHero?.originalId)?.url
 if(url)openPortraitStudio(state.name||'주인공',url,-1,'장비 공방으로')
}
function heroArtMenu(){
 show(`<h3>공방 일러스트</h3><p>투명 배경의 전신 그림을 추천해요. 전투 이미지는 그대로 유지됩니다.</p>
 <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="주인공 일러스트" onchange="changeHero(this)">
 <p role="status"></p>${portraitFiles.has(customArt.armoryHero?.originalId)?'<button onclick="heroStudio()">라이브 정밀 조정</button>':''}${customArt.armoryHero?'<button onclick="changeHero(null)">기본 일러스트로 복원</button>':''}`)
}
async function changeHero(input){
 if(input&&!input.files.length)return
 const status=modal.querySelector('[role=status]')
 let data
 if(input)input.disabled=true
 try{
  data=input?await portraitData(input.files[0]):null
  if(!status.isConnected||!modal.open){if(data)releasePortrait(data);return}
  savePortraitKey('armoryHero',data)
  data=null
  warehouse(0)
 }catch(err){if(data)releasePortrait(data);status.textContent=err.message;if(input)input.disabled=false}
}
function gearSlot(s){
 const x=worn(s),basic=s===0?state.arm:s===2?gear.armor+3:null
 const name=parts8[s]+(s>=6?' '+(s-5):'')
 const up=x?x.up:gear.up[basic]
 return `<button class="gearSlot" aria-label="${name} ${x?itemLabel(x):basic!=null?item(basic):'미장착'}" aria-pressed="${s===selectedSlot}" data-slot="${s}" style="--hue:${x?hues[x.tier]:basic!=null?'#84bafa':'#466486'}" onclick="selectGear(${s})">
 ${x||basic!=null?gearArt(x||{kind:basic}):pieceIcon({slot:Math.min(6,s)})+'<small>'+name+'</small>'}
 ${up?'<em>+'+up+'</em>':''}</button>`
}
function selectGear(s){
 selectedSlot=s
 flow.querySelectorAll('.gearSlot').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.slot===s))
 flow.querySelector('.gearDetail').outerHTML=gearDetail()
}
function gearDetail(){
 const s=selectedSlot,x=worn(s),k=s===0?state.arm:s===2?3+gear.armor:null
 const slot=Math.min(s,6),label=parts8[s]+(s>=6?' '+(s-5):'')
 const affixes=x?.mods.slice(0,2).map(([key,n])=>affixBook[key][0]+' +'+modValue(key,n))||[]
 const info=x?'pieceInfo('+x.id+')':k!=null?'training()':'openSlot('+slot+')'
 return `<div class="gearDetail" style="--hue:${x?hues[x.tier]:'#93d5ff'}">
 <button class="gearRead" onclick="${info}">
 ${x||k!=null?gearArt(x||{kind:k}):pieceIcon({slot})}
 <span><strong>${x?itemLabel(x):k!=null?item(k):label+' 미장착'}</strong>
 <small>${x?grades[x.r]+'급 · '+rarityNames[x.tier]+'　'+bySlot[slot]+' +'+baseValue(x):k!=null?'기본 '+label+' · 기본 장비 변경':'가방에서 장비 선택'}</small>
 ${x?`<small>품질 ${x.q}%<i style="--q:${x.q}%"></i></small>`:''}</span>›</button>
 <div class="gearMods">${affixes.length?affixes.map(v=>'<span>✦ '+v+'</span>').join('')+(x.mods.length>2?' 외 '+(x.mods.length-2)+'개':''):x?'추가 옵션 없음 · 장비를 눌러 가공하기':'제작 시 품질과 추가 옵션이 무작위로 결정돼요.'}</div>
 <div class="gearActions"><button onclick="openSlot(${slot})">장비 ${x||k!=null?'교체':'선택'}</button>
 ${x?`<button onclick="processItem(${x.id},'quick')" ${x.up>=10||gear.dust<=x.up?'disabled':''}>${x.up>=10?'최대 강화':'강화　·　가루 '+(x.up+1)}</button>`:
 '<button onclick="warehouse(3)">장비 제작</button>'}</div></div>`
}
function armoryView(){
 const a=kit(),url=portraitFiles.get(customArt.armoryHero?.originalId)?.url
 return `<div class="armoryStage">
 <button class="heroStand ${url?'custom':''}" aria-label="공방 일러스트 변경" onclick="heroArtMenu()">${url?`<span class="sharedPortrait" style="background-image:url('${url}')"></span>`:''}</button>
 <div class="hubLive"></div>
 ${[[0,1,2,3],[5,6,7,4]].map(slots=>'<div class="gearRail">'+slots.map(gearSlot).join('')+'</div>').join('')}
 <div class="armPresets"><button onclick="presetMenu()">프리셋</button>${[0,1,2].map(i=>`<button class="${bag.presets[i]?'saved':''}" onclick="${bag.presets[i]?'presetAction('+i+',1)':'presetMenu()'}">${i+1}</button>`).join('')}</div></div>
 <button class="armStats" onclick="buildSheet()">${[['⚔','공격',a.attack],['⬡','방어',a.defense],['♥','체력',a.hp],['✧','치명',a.crit+'%']].map(([icon,name,v])=>`<span><i>${icon}</i> ${name}<b>${v}</b></span>`).join('')}</button>
 ${gearDetail()}`
}

function openSlot(s){bagFilter=s;warehouse(1)}
function inUse(x){return Array.from({length:8},(_,i)=>worn(i)).includes(x)}
function inventoryView(){
 const list=bag.items.filter(x=>bagFilter<0||x.slot===bagFilter).sort((a,b)=>(bagOrder===0?b.tier-a.tier:bagOrder===1?b.r-a.r:0)||b.id-a.id)
 return `<div class="workRow"><select aria-label="부위" onchange="openSlot(+this.value)">${['전체',...parts8.slice(0,7)].map((name,i)=>`<option value="${i-1}" ${bagFilter===i-1?'selected':''}>${name}</option>`).join('')}</select>
 <select aria-label="정렬" onchange="bagOrder=+this.value;warehouse(1)">${['희귀도순','등급순','최신순'].map((name,i)=>`<option value="${i}" ${bagOrder===i?'selected':''}>${name}</option>`).join('')}</select><button onclick="scrapView()">일괄 분해</button></div>
 ${bag.overflow.length?'<small>임시 보관 '+bag.overflow.length+'개 · 빈칸이 생기면 순서대로 이동합니다.</small>':''}
 ${list.length?'<div class="pieceGrid">'+list.map(x=>pieceCard(x)).join('')+'</div>':'<p>이 부위의 장비가 없어요. 제작 탭에서 원하는 부위를 만들어 보세요.</p>'}`
}
function workshopView(r){
 const plans=[...weaponIds.map(i=>[0,i]),[2,3],[2,4],...[1,3,4,5,6].map(s=>[s,9])]
 return `<section id="plans"><div class="tierPick">${Array.from(grades,(g,i)=>`<button style="--tone:${tierColors[i]}" aria-pressed="${i===r}" onclick="warehouse(3,${i})">${g}</button>`).join('')}</div>
 ${materialStrip(r)}<small>제작할 때마다 품질 1~100%와 옵션을 새로 뽑습니다.</small>
 <div class="pieceGrid">${plans.map(([s,i])=>`<button class="piece" style="--hue:${tierColors[r]}" onclick="blueprint(${s},${i},${r})">${gearArt({slot:s,kind:i})}<span><small>${canPay(gear.stock[r],bill(s,i,r))?'제작 가능':'재료 부족'}</small>${i===9?parts8[s]:slots[i]}</span></button>`).join('')}</div></section>`
}
function warehouse(tab=workTab,r=workGrade,notice=''){
 const same=tab===workTab
 workGrade=r
 if(tab===2)return smith(2)
 workTab=tab
 const y=openSubview("smith",same)
 modal.close()
 flow.innerHTML=`<section id="smith" class="armory ${tab===0?'equipped':''}">
 ${armoryHeader(tab)}
 ${tab===0?armoryView():`<div class="workBody">
 ${notice?'<strong role="status">'+notice+'</strong>':''}
 ${tab===1?inventoryView():workshopView(r)}
 <button class="bossLink" onclick="bossForge()">◆　보스 세트 제작 · 증표 교환　›</button>
 <button onclick="lootGuide()">장비 드롭 확률 · 가공과 전투 안내　›</button></div>`}</section>`
 window.scrollTo(0,y)
}
function buildSheet(){
 const a=kit()
 show('<h3>빌드 상세 · 시작 기력 '+a.energy+'</h3>'+Object.keys(affixBook).filter(key=>a[key]).map(key=>'<p class="row">'+affixBook[key][0]+'<b>'+modValue(key,a[key])+'</b></p>').join('')+
 myths.map(([name,desc],i)=>a.has(i)?'<p><strong>'+name+'</strong> · '+desc+'</p>':'').join('')+
 a.sets.map((n,i)=>n?'<p>'+raidBosses[i][0]+' '+n+'/4 · '+setText[i].join(' / ')+'</p>':'').join('')+
 '<small>치명타 최대 85% · 회피 40% · 피해 감소 60% · 흡혈 15%. 같은 고유 능력은 한 번 적용됩니다.</small>')
}
function training(){
 show('<h3>기본 장비</h3><p>현재 장비는 가방에 남아요.</p>'+slots.slice(0,5).map((name,i)=>`<button onclick="useBasic(${i})">${name} · ${i<3?arms[i][1]:i===3?'경량':'방어 +3, 기력 −1'}</button>`).join(''))
}
function useBasic(i){
 if(i<3){delete bag.arms[i];state.arm=i}
 else{delete bag.wear[2];gear.armor=i-3}
 persist();warehouse(0)
}
function presetMenu(){
 show('<h3>장비 · 스킬 프리셋</h3><small>등록된 장비는 분해할 수 없어요. 저장하면 해당 번호를 덮어씁니다.</small>'+[0,1,2].map(i=>`<h4>${i+1} · ${bag.presets[i]?slots[bag.presets[i].arm]:'비어 있음'}</h4><div class="workRow">${['저장','적용','삭제'].map((v,j)=>`<button onclick="presetAction(${i},${j})" ${j&&!bag.presets[i]?'disabled':''}>${v}</button>`).join('')}</div>`).join(''))
}
function presetAction(i,j){
 if(!j)bag.presets[i]={skills:structuredClone(state.paths||{}),arm:state.arm,armor:gear.armor,arms:{...bag.arms},wear:{...bag.wear},relic:gear.relic,socket:gear.socket}
 else if(j===1){
  const p=bag.presets[i]
  for(const [id,saved] of Object.entries(p.skills||{})){
   const path=pathFor(+id)
   path.bar=saved.bar.slice();path.branch={...saved.branch}
   if(path.key>=0&&saved.key>=0)path.key=saved.key
  }
  bag.arms={...p.arms};bag.wear={...p.wear};state.arm=p.arm
  Object.assign(gear,{armor:p.armor,relic:p.relic,socket:p.socket})
 }else bag.presets[i]=null
 persist();warehouse(0);if(j!==1)presetMenu()
}
const canPay=(stock,cost)=>cost.every((n,j)=>stock[j]>=n)
function bill(s,i,r){return i===9?[2,2,1].map(n=>n*tierCost[r]):requirements(i,r)}
function blueprint(s,i,r){
 const cost=bill(s,i,r)
 show(`<h3>${grades[r]}급 ${i===9?parts8[s]:slots[i]}</h3>
 ${s===0?'<p>'+arms[i][1]+' · '+arms[i][5]+'</p>':''}
 ${materialStrip(r,cost)}
 <p>${rarityWeights(r).map((v,j)=>'<span style="color:'+hues[j]+'">'+rarityNames[j]+' '+Number(v.toFixed(2))+'%</span>').join(' · ')}</p>
 <small>일반 0~1줄 · 고급 2줄 · 희귀 3줄 · 영웅 4줄<br>전설 4줄 · 신화 5줄 · 전설 이상 고유 능력 1개</small>
 <button class="on" onclick="createPiece(${s},${i},${r})" ${bag.items.length>=100||!canPay(gear.stock[r],cost)?'disabled':''}>${bag.items.length>=100?'가방 공간 부족':'제작하기'}</button>`)
}
function createPiece(s,i,r,boss=-1){
 const raid=boss>=0,stock=raid?raidStock(r).parts:gear.stock[r],cost=raid?bossPlans[boss][1]:bill(s,i,r)
 if(bag.items.length>=100||!canPay(stock,cost)||raid&&r>hunterRank())return
 const x=mint(s,r,i,drawTier(r),raid?r:-1)
 cost.forEach((n,j)=>stock[j]-=n)
 registerItem(x);persist();warehouse(workTab,workGrade)
 pieceInfo(x.id,'제작 완료',true)
}
function modValue(key,n){return n+(['regen','start'].includes(key)?'':'%')}
function describe(x){
 if(!x)return '<small>기본 장비 또는 빈 슬롯</small>'
 return `<section class="statCard" style="--hue:${hues[x.tier]}">
 ${gearArt(x)}<small>${grades[x.r]}급 · ${rarityNames[x.tier]} · 품질 ${x.q}% · #${x.id}</small>
 <h3>${itemLabel(x)}</h3><b>${bySlot[x.slot]} +${baseValue(x)}</b>
 ${x.mods.map(([key,n],j)=>'<div class="row">'+affixBook[key][0]+(x.enchant===j?' ✦':'')+'<strong>+'+modValue(key,n)+'</strong></div>').join('')}
 ${x.art!=null?'<strong>'+arts[x.kind][x.art]+' Lv. +2</strong>':''}
 ${x.power>=0?'<p>◆ '+myths[x.power].join(' · ')+'</p>':''}
 ${x.set>=0?'<p>2세트 · '+setText[x.set][0]+'<br>4세트 · '+setText[x.set][1]+'</p>':''}
 ${x.hole?x.gem==null?'◇ 빈 소켓':stone(x.gem)+' · '+facetNames[x.gem]+' +'+innate(x.gem,x.r):''}</section>`
}
function pieceInfo(id,msg='',flash=false){
 const x=lookup(id)
 if(!x)return
 const s=x.slot,active=inUse(x)
 const action=(label,cmd)=>'<button onclick="'+cmd+'">'+label+'</button>'
 const equip=slot=>action(slot===6?'반지 1':slot===7?'반지 2':'장착','wearPiece('+id+','+slot+')')
 show(`<section class="detail">
 ${msg?'<strong role="status">'+msg+'</strong>':''}
 ${flash?`<div class="newPiece ${x.tier>=4?'pillar':''}" style="--flare:${hues[x.tier]};--hue:${hues[x.tier]}"><canvas></canvas>${gearArt(x)}</div>`:''}
 ${describe(x)}
 <div class="workRow">${active?'<button onclick="removePiece('+id+')">해제</button>':equip(s)+(s===6?equip(7):'')}
 ${action(x.lock?'잠금 해제':'잠금','lockPiece('+id+')')+action('가공','processView('+id+')')}</div>
 ${!active?'<details open><summary>착용 장비 비교</summary>'+describe(worn(s))+(s===6?describe(worn(7)):'')+'</details>':''}
 ${x.slot===0&&bag.arms[x.kind]===id&&!active?action('교체 무기 등록 해제','removePiece('+id+')'):''}
 ${protectedItem(x)?'<small>잠금·장착·교체 무기·프리셋 장비 분해 불가</small>':action('분해','scrapView('+id+')')}
 ${x.set>=0?action('보스 공방으로','bossForge('+x.r+')'):''}</section>`)
 modal.scrollTop=0
 if(flash)animateForge(modal.querySelector('.newPiece'),true,Math.min(4,x.tier))
}
function wearPiece(id,s){
 const x=lookup(id)
 if(!x||x.slot!==Math.min(6,s)||s>7)return
 if(s===0){bag.arms[x.kind]=id;state.arm=x.kind}
 else{
  for(const key in bag.wear)if(bag.wear[key]===id)delete bag.wear[key]
  bag.wear[s]=id
  if(s===2)gear.armor=x.kind-3
 }
 selectedSlot=s
 persist();warehouse(0)
}
function removePiece(id){
 const x=lookup(id)
 if(!x)return
 if(x.slot===0){
  delete bag.arms[x.kind]
  if(state.arm===x.kind&&x.kind>=5)state.arm=0
 }else{
  for(const key in bag.wear)if(bag.wear[key]===id)delete bag.wear[key]
  if(x.slot===2)gear.armor=0
 }
 persist();warehouse(0)
}
function lockPiece(id){const x=lookup(id);x.lock=!x.lock;persist();warehouse();pieceInfo(id)}
function scrapView(id){
 const items=bag.items.filter(x=>!protectedItem(x)&&(id?x.id===id:x.tier<2&&x.set<0&&(bagFilter<0||bagFilter===x.slot)))
 show('<h3>장비 분해 · '+items.length+'개</h3><p>'+(id?describe(items[0]):'현재 필터의 일반·고급만 분해합니다. 세트와 보호 중인 장비는 남아요.')+'</p><p>파편 +'+items.reduce((n,x)=>n+(x.tier+1)*(x.r+1),0)+' · 제작 재료와 소켓 원석 회수</p><button id="salvage" '+(items.length?'':'disabled')+'>분해 확정 · 되돌릴 수 없음</button>')
 modal.querySelector('#salvage').onclick=()=>{const n=dismantle(items.map(x=>x.id),!!id);warehouse(1,workGrade,n+'개 분해 완료')}
}
function processView(id,note=''){
 const x=lookup(id),cost=x.up+1
 const cmd=(label,type,index,off)=>`<button onclick="processItem(${id},'${type}',${index})" ${off?'disabled':''}>${label}</button>`
 show(`<h3>장비 가공 · 가루 ${gear.dust} / 파편 ${bag.shards}</h3>
 ${describe(x)}<strong>${note}</strong>
 ${cmd(x.up>=10?'최대 강화':'강화 +'+cost+' · 가루 '+cost,'up',0,x.up>=10||gear.dust<cost)}
 ${cmd('품질 재련 · 파편 3 · 더 높은 수치 유지','quality',0,x.q>=100||bag.shards<3)}
 ${x.mods.length?'<h4>마법 부여 · 파편 2</h4><small>누른 줄이 즉시 교체되고 이후에도 그 줄만 바꿀 수 있습니다.</small>':''}
 ${x.mods.map(([key,n],j)=>cmd(affixBook[key][0]+' +'+modValue(key,n)+' 교체','roll',j,bag.shards<2||x.enchant!=null&&x.enchant!==j)).join('')}
 ${!x.hole?cmd('소켓 뚫기 · 파편 5','hole',0,bag.shards<5):x.gem!=null?cmd('원석 회수','out',0,false):elements.map((name,j)=>cmd(name+' 원석 1 · '+facetNames[j]+' +'+innate(j,x.r),'in',j,!gear.gems[j])).join('')}
 <button onclick="pieceInfo(${id})">‹ 장비 상세</button>`)
 modal.scrollTop=0
}
function processItem(id,type,j){
 const x=lookup(id)
 if(!x)return
 let note=''
 if((type==='up'||(type==='quick'&&worn(selectedSlot)===x))&&x.up<10&&gear.dust>x.up){gear.dust-=++x.up;note='강화 성공'}
 else if(type==='quality'&&x.q<100&&bag.shards>=3){
  const q=1+Math.floor(Math.random()*100)
  bag.shards-=3;note='재련 '+q+'% · '+(q>x.q?'품질 상승':'기존 품질 유지');x.q=Math.max(x.q,q)
 }else if(type==='roll'&&x.mods[j]&&bag.shards>=2&&(x.enchant==null||x.enchant===j)){
  bag.shards-=2;x.enchant=j;x.mods[j]=rollOption(x);note=affixBook[x.mods[j][0]][0]+' 부여'
 }else if(type==='hole'&&!x.hole&&bag.shards>=5){bag.shards-=5;x.hole=true}
 else if(type==='in'&&x.hole&&x.gem==null&&gear.gems[j]>0){gear.gems[j]--;x.gem=j}
 else if(type==='out'&&x.gem!=null){gear.gems[x.gem]++;delete x.gem}
 else return
 persist();warehouse()
 if(type!=='quick')processView(id,note)
 if(note==='강화 성공'&&typeof document!=='undefined'){
  const el=type==='quick'?flow.querySelector('.gearDetail'):modal.querySelector('.statCard')
  if(!el)return
  el.classList.add('forgeGlow')
  el.insertAdjacentHTML('beforeend','<b role="status" class="boostNote">✦ 강화 성공　+'+x.up+'</b>')
  setTimeout(()=>{el.querySelector('.boostNote')?.remove();el.classList.remove('forgeGlow')},1150)
 }
}
function setForge(rank,notice){
 const stock=raidStock(rank),name=raidBosses[rank][0]
 show(`<section class="raidHall"><h3>보스 공방 · ${name}</h3>${raidTabs(rank,'bossForge')}
 <strong>${kit().sets[rank]} / 4 부위 장착</strong><small>2세트 · ${setText[rank][0]}<br>4세트 · ${setText[rank][1]}</small>
 <p>무기와 갑옷은 현재 장착한 종류로 제작됩니다. 품질과 옵션은 매번 달라요.</p>
 <button onclick="raidHall(${rank})">‹ 레이드 현황</button>
 ${notice?'<p role="status">'+notice+'</p>':''}
 ${bossPlans.map(([label,cost],i)=>`<article>${i<2?slots[i?3+gear.armor:state.arm]:label}
 <small>${cost.map((n,j)=>n?`<span class="${stock.parts[j]<n?'short':''}">${raidParts[j]} ${stock.parts[j]}/${n}</span>`:'').join(' ')}</small>
 <button onclick="makeBoss(${rank},${i})" ${canPay(stock.parts,cost)&&bag.items.length<100?'':'disabled'}>${bag.items.length>=100?'가방 가득 참':'세트 제작'}</button></article>`).join('')}
 <strong>토벌 증표 · ${stock.parts[5]}개</strong>
 ${exchangeRates.map(([cost,n],i)=>`<button onclick="exchangeBoss(${rank},${i})" ${cost>stock.parts[5]?'disabled':''}>증표 ${cost}개 → ${raidParts[i]} ×${n} · 보유 ${stock.parts[i]}</button>`).join('')}</section>`)
 modal.scrollTop=0
}
function lootGuide(){
 show(`<h3>장비 획득과 가공</h3>
 <p>돌파 임무에서 일반 적의 장비 드롭 확률은 5%예요. 1·2구역에서 15%로 만나는 정예는 40%예요. 보스는 1개, 레이드는 2개를 반드시 줍니다.</p>
 <p>돌파 보스전에서 회복약을 아끼면 숨겨진 보상에 20% 확률로 희귀 이상 장비가 추가돼요. 세트 장비는 보스 공방에서 만들어요.</p>
 <p>가방이 꽉 차면 전리품이 임시 보관되고 분해하면 빈칸으로 옮겨져요. 일반과 고급은 일괄 분해할 수 있어요.</p>
 <h4>옵션과 소켓</h4>
 <p>강화에는 마석 가루를, 재련과 마법 부여에는 분해 파편을 사용해요. 소켓에는 원석 하나를 넣고 빼며 세공 마석과 별도로 적용해요.</p>
 <p>빙결은 다음 행동을 막고, 감전은 공격을 25% 낮춰요. 출혈과 중독은 3턴 동안 피해를 줍니다. 적의 방어는 등급마다 4씩 증가하고 관통으로 줄일 수 있어요.</p>
 <p>전투 버튼의 피해는 치명타나 추가 공격이 터지기 전의 기본값이에요. 정예의 특성과 남은 상태 이상은 턴 옆에서 확인하세요.</p>`)
 modal.scrollTop=0
}
