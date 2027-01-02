const sigils=[
 'M3 21l6-6m-4-3 7 7M8 14 18 3l4-1-1 5-11 10',
 'M3 18Q10 4 21 3L10 13l10-5Q13 18 3 18ZM5 22l11-5',
 'M5 4l14 16m0-16L5 20M2 8l7-6m6 0 7 6M2 17l6 5m8 0 6-5',
 'M2 17Q6 7 17 2L8 14m-2 6Q13 7 22 6L11 17m1 4 9-8',
 'M12 2 8 10 2 12l7 3 3 7 3-7 7-3-6-2zM4 4l3 3m10 10 3 3',
 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6ZM12 6v11m-4-7h8',
 'M2 12q10-16 20 0-10 16-20 0ZM9 12l3-4 3 4-3 4Z',
 'M12 1l3 8 7-4-3 12H5L2 5l7 4ZM6 21h12M12 10v4',
 'M12 2 2 12l10 10 10-10ZM8 12l4-4 4 4-4 4Z',
 'M12 2 3 7l2 10 7 5 7-5 2-10ZM7 13l4 3 6-8',
 'M14 1 4 14h7l-1 9 10-13h-7Z'
]
function sigil(j){
 return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${sigils[j]}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
function skillWindow(i=state.arm){
 if(storyStorage.riftBattle)return
 modal.close()
 const y=openSubview('skills',flow.querySelector('#skillTree')?.dataset.weapon===String(i))
 const a=pathFor(i),sp=artSP(i)
 flow.innerHTML=`<section id="skillTree" data-weapon="${i}">
 <header><button onclick="page('hub')" aria-label="돌아가기">‹</button><b>스킬 트리</b><button onclick="skillHelp(${i})">SP 안내</button></header>
 <div class="pathArt"><small>AWAKENING　/　0${weaponIds.indexOf(i)+1}</small><h2>${slots[i]}의 길</h2>
 <span>숙련 Lv.${1+Math.floor(Math.sqrt(xp[i]/4))}　·　${i===state.arm?'사용 중':ownedWeapon(i)?'보유':'미보유'}</span>
 <button onclick="skillHelp(${i})">공용 <b>${sp.shared}</b>　전용 <b>${sp.mine}</b> SP</button></div>
 <div class="pathTabs">${weaponIds.map(id=>`<button aria-pressed="${id===i}" onclick="skillWindow(${id})">${['장검','단검','대검','','','장궁','권갑','망치','지팡이'][id]}</button>`).join('')}</div>
 <div class="constellation">
 <svg class="paths" viewBox="0 0 360 352" preserveAspectRatio="none"><g stroke="#386083" stroke-width="1.3" fill="none"><path d="M110 42H250M110 42 66 130H294L250 42 180 130 110 42M66 130 110 218H250L294 130M110 218 180 130 250 218 180 306 110 218"/><path stroke="#72f7ef" d="M110 42 66 130 110 218"/><circle cx="180" cy="171" r="154" stroke-dasharray="2 7"/></g></svg>
 ${a.lv.map((lv,j)=>{
 const [left,top]=[[30,12],[70,12],[18,37],[50,37],[82,37],[30,62],[70,62],[50,87]][j]
 return `<button class="pathNode ${lv?'known':''} ${a.bar.includes(j)?'slotted':''} ${j===7?'finalArt':''}" style="left:${left}%;top:${top}%" onclick="artInfo(${i},${j})"><span>${sigil(j)}<em>${lv||'+'}</em></span><b>${a.branch[j]?'✦ ':''}${arts[i][j]}</b></button>`
 }).join('')}
 </div>
 <div class="pathLabel"><strong>핵심 패시브</strong><small>한 가지 선택</small></div>
 <div class="keyRow">${keystones.map(([name],j)=>`<button aria-pressed="${a.key===j}" onclick="keyInfo(${i},${j})">${sigil(j+8)}${name}</button>`).join('')}</div>
 <div class="pathLabel"><strong>장착 기술</strong><small>${a.bar.filter(v=>v!=null).length} / 6</small></div>
 <div class="slotRow">${a.bar.map((j,n)=>`<button onclick="artInfo(${i},${j??loadKinds[n].find(q=>!a.bar.includes(q))})">${j==null?'＋':sigil(j)}<small>${artTypes[loadKinds[n][0]]}</small></button>`).join('')}</div>
 <button class="respec" onclick="resetPath(${i})">이 무기 초기화 · 20,000원</button></section>`
 window.scrollTo(0,y)
}
function skillHelp(i){
 show(`<h3>성장 각성 · 스킬 포인트</h3>기본 3 SP · 헌터 승급마다 4 SP<br>등급별 첫 레이드 토벌과 장기 사건 첫 업적마다 1 SP<br>무기 숙련 5레벨마다 해당 무기 전용 1 SP
 <p>전용 포인트를 먼저 써요. 스킬을 눌러 최대 5레벨까지 투자하고 Lv.3부터 분기를 선택하세요. 처음 배우면 빈 슬롯에 장착됩니다.</p>
 <p>장착한 무기에 맞는 기술을 사용합니다. 공격은 기력 10까지 모을 수 있고 궁극기 대기 시간은 무기를 바꿔도 유지돼요.</p>
 <p>프리셋에는 각 무기의 장착 기술과 분기가 저장됩니다. 강화 레벨은 공유합니다.</p>
 <strong>보유 자금 · ${won(career.cash)}</strong>`)
}
function resetPath(i,ok=false){
 if(!ok)return show(`<h3>${slots[i]} 스킬 초기화</h3><p>기본 기술 3개를 제외한 투자 포인트를 돌려받고 해당 무기의 분기와 프리셋 기술을 초기화합니다.</p><button onclick="resetPath(${i},true)" ${career.cash<20000?'disabled':''}>20,000원 결제 · 보유 ${won(career.cash)}</button>`)
 if(career.cash<20000)return
 career.cash-=20000;state.paths[i]=newPath()
 for(const p of bag.presets)if(p?.skills)delete p.skills[i]
 persist();skillWindow(i)
}
function changeArt(i,j,kind,value){
 const fn={train:invest,bar:putArt,branch:evolveArt}[kind]
 if(fn(i,j,value)){skillWindow(i);artInfo(i,j)}
}
function artInfo(i,j){
 const path=pathFor(i),a=technique(i,j),sp=artSP(i)
 const ready=requirementsMet(i,j),can=ready&&sp.mine+sp.shared>0&&a.level<5
 const button=(title,kind,v,on=false,off=false)=>`<button class="${on?'on':''}" onclick="changeArt(${i},${j},'${kind}',${v})" ${off?'disabled':''}>${title}</button>`
 show(`<section class="artInfo"><small>${slots[i]}　/　${artTypes[j]}　·　남은 ${sp.mine+sp.shared} SP</small>
 <h3>${sigil(j)}${a.name}　Lv.${a.level}${a.plus?' +2':''}</h3>
 <strong>${a.tactic?'방어 · 추가 경감 '+Math.max(0,12*(a.level-1))+'%':(j===2?'무기 기술':'공격')+' '+Math.round(a.multiplier*100)+'% × '+a.hits+'회'}　·　기력 ${a.cost?'−'+a.cost:'+'+a.gain}</strong>
 <p>${a.text}${a.ultimate?' · 처치 시 대기 3턴 단축':''} · 무력화 +${a.stagger} · 대기 ${a.turns}턴</p>
 ${button(!ready?j===7?'핵심 기술 하나 Lv.3 필요':'첫 전술 Lv.2 필요':a.level===5?'최대 레벨':a.level?'강화 · 1 SP':'배우기 · 1 SP','train',0,true,!can)}
 <h4>진화 분기 · Lv.3</h4>
 ${branchNames(i,j).map((label,b)=>button(label,'branch',b+1,a.branch===b+1,a.level<3)).join('')}
 <h4>전투 슬롯</h4>
 ${loadKinds.map((options,n)=>options.includes(j)?button((n+1)+'　'+(path.bar[n]===j?'장착 중':path.bar[n]!=null?arts[i][path.bar[n]]+' 교체':'장착'),'bar',n,path.bar[n]===j,!a.level):'').join('')}</section>`)
 modal.scrollTop=0
}
function keyInfo(i,j){
 const a=pathFor(i)
 show(`<h3>${keystones[j][0]}</h3>${keystones[j][1]}<button onclick="if(pickKey(${i},${j}))skillWindow(${i})" ${a.key===j||a.key<0&&artSP(i).shared+artSP(i).mine<1?'disabled':''}>${a.key===j?'선택됨':a.key<0?'해금 · 1 SP':'패시브 교체'}</button>`)
}
function chooseArt(n){
 if(busy)return
 const j=pathFor(w).bar[n]
 if(n<6&&(j==null||!validArt(technique(w,j))))return
 encounter.slot=n<6?n:-1
 k=n===7?3:n===6||n===3||n===4?2:n===0?0:1
 render()
}
function drawArts(){
 const a=pathFor(w)
 mana.textContent='기력 '+m+' / 10'
 grid.innerHTML=[...a.bar,8,9].map((j,n)=>{
  if(j==null)return `<button disabled>＋<small>${artTypes[loadKinds[n][0]]}</small></button>`
  const ability=n<6?technique(w,j):null
  const selected=n<6?encounter.slot===n||encounter.slot==null&&n===k&&n<2:!ability&&k===n-4&&encounter.slot<0
  const text=ability?artCd(ability)?artCd(ability)+'턴 대기':'기력 '+(ability.gain?'+'+ability.gain:'−'+ability.cost):n===6?'기력 +'+guardGain():'체력 +'+healValue()
  return `<button class="${selected?'on':''} ${n===5?'finisher':''}" onclick="chooseArt(${n})" ${busy||!validArt(ability)||n===7&&(!p||h===vital())?'disabled':''}>${sigil(j)}<span>${ability?.name||(n===6?'방어':'회복약 ×'+p)}<small>${text}</small></span></button>`
 }).join('')
 const chosen=activeArt()
 if(chosen&&k<2)mana.textContent='피해 '+projected(k)+'　·　기력 '+m+'/10'
 hint.textContent=chosen?(chosen.tactic?'방어 · ':projected(k)+' 피해 · ')+chosen.text+' · 무력화 +'+breakGain(chosen):k===2?'받는 피해를 줄이고 기력을 회복합니다.':'적이 공격하기 전에 체력을 회복합니다.'
 drawFormation()
}
async function playUltimate(a){
 if(calm.matches)return
 const burst=document.createElement('div')
 burst.className='ultimateBurst'
 burst.style.setProperty('--ult',['#77fcff','#ff5c87','#ffba59','','','#a0e2ff','#ff7858','#d5c2ff','#a992ff'][w])
 burst.innerHTML=`<strong>${a.name}</strong>${Array.from({length:7},(_,j)=>`<i style="--n:${j};--angle:${[30,-45,65,0,0,-20,40,85,0][w]+j*5}deg"></i>`).join('')}`
 arena.append(burst)
 await new Promise(resolve=>setTimeout(resolve,850))
 burst.remove()
}
