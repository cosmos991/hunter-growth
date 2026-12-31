function crystal(el){
 return `<svg viewBox="0 0 100 106" class="crystal" aria-hidden="true" style="color:${colors[el]}">
 <path fill="currentColor" d="M50 4L86 24L95 51L50 102L5 51L14 24Z"/>
 <path fill="#041435" opacity=".72" d="M5 51L34 49L50 102ZM86 24L95 51L65 49ZM50 4L65 49L34 49Z"/>
 <path fill="#fafcff" opacity=".72" d="M14 24L50 4L34 49ZM34 49L65 49L50 69Z"/>
 <path fill="#12234a" opacity=".44" d="M34 49L50 69L65 49L50 102ZM95 51L65 49L50 102Z"/>
 <path fill="none" stroke="white" opacity=".65" d="M50 4L86 24L95 51L50 102L5 51L14 24ZM14 24L34 49L50 4L65 49L86 24M5 51L34 49H65L95 51M34 49L50 102L65 49"/>
 <path fill="white" d="M23 9L25 22L38 24L25 26L23 39L21 26L8 24L21 22Z"/></svg>`
}
function stoneBench(){
 return `<section class="stoneBench"><div class="row"><strong>마석 합성 · 세공</strong><small>장신구와 별도로 1개 장착</small></div>
 <div class="stoneShelf">${elements.map((name,i)=>{
  const gem=gear.cutStones[i]
  return `<button style="--tone:${colors[i]}" onclick="stoneBook(${i})" class="${gear.socket===i?'worn':''}">
  ${crystal(i)}${name} ×${gear.gems[i]}<small>${gem?.pending?'결과 확인':gem?(gear.socket===i?'장착 ':'')+grades[gem.rank]+'급':gear.gems[i]>=2?'합성 가능':'미합성'}</small></button>`
 }).join('')}</div>
 <small>획득한 마석은 원석으로 사용해요. 같은 속성 2개로 시작해요. D급과 B급에서 옵션이 한 줄씩 늘어나요.</small>
 <div class="row"><strong>장신구 조합</strong><small>서로 다른 속성 원석 사용</small></div></section>`
}
const facetLabel=({type,value})=>facetNames[type]+' +'+value
function stoneBook(el,flash=false,result=''){
 const gem=gear.cutStones[el],rank=gem?.rank??-1,next=rank+1
 const pending=gem?.pending,worn=gear.socket===el,price=fusionCost(next)
 const options=gem?.facets.map((opt,j)=>`<button class="cutSlot" data-cut="${j}" ${pending?'disabled':''}>
  <span>${facetLabel(opt)}</span><small>${opt.value===facetMax(rank)[opt.type]?'최대 · ':''}세공 〉</small></button>`).join('')||''
 const totals=stoneStats(el)
 show(`<section class="stoneBook" style="--tone:${colors[el]}">
 <div class="stoneTop ${flash?'spark':result?'missed':''}">${crystal(el)}<div><small>${worn?'장착 중':gem?'보유 중':'합성 전'}</small>
 <h3>${gem?grades[rank]+'급 ':''}${elements[el]} 마석</h3>
 <span>고유 · ${facetNames[el]} +${innate(el,Math.max(rank,0))}</span></div></div>
 <div class="row"><small>${elements[el]} 원석 ×${gear.gems[el]}</small><small>마석 가루 ×${gear.dust}</small></div>
 ${result}
 ${pending?`<div class="newCut"><strong>세공 결과 · ${pending.index+1}번째 옵션</strong>
 <p>${facetLabel(gem.facets[pending.index])} → <b>${facetLabel(pending.next)}</b></p>
 <div class="pair"><button data-keep>기존 유지</button><button data-take class="on">새 옵션 적용</button></div>
 <small>재료는 이미 소모됐어요. 나중에 선택해도 결과는 그대로예요.</small></div>`:''}
 ${gem?`<div class="row"><strong>추가 옵션</strong><small>변경할 한 줄을 선택하세요</small></div>
 <div>${options}${[2,4].filter(n=>rank<n).map(n=>'<small class="locked">'+grades[n]+'급에서 추가 옵션 개방</small>').join('')}</div>
 <div class="stoneTotal">합계　${totals.map((n,j)=>n?facetNames[j]+' +'+n:'').filter(Boolean).join(' · ')}</div>
 <button data-equip class="on">${worn?'마석 해제':gear.socket<0?'마석 장착':elements[gear.socket]+' 마석과 교체'}</button>`:''}
 ${next<7?`<div class="upgradeStone"><div class="row"><b>${grades[next]}급 ${gem?'승급':'합성'}</b><small>${facetNames[el]} +${innate(el,next)} · 옵션 ${facetCount(next)}줄</small></div>
 <div class="row fusionOdds"><span>${gem?grades[rank]+' → '+grades[next]+' 승급 확률':'첫 합성 확률'}</span><b>${fusionChance(next)}%</b></div>
 <small>${gem?'성공 시 원석 '+price+'개, 실패 시 '+fusionLoss(next)+'개만 소모해요. 실패해도 등급과 옵션은 유지돼요.':'같은 속성 원석 2개로 F급 마석을 만들어요. 이후 승급 확률은 18%부터 등급마다 2%p씩 올라요.'}</small>
 <button data-fuse ${pending||gear.gems[el]<price?'disabled':''}>${elements[el]} 원석 ${price}개 필요 · ${gem?'승급 시도':'합성'}${gear.gems[el]<price?' ('+(price-gear.gems[el])+'개 부족)':''}</button></div>`:'<small>최고 등급 · 추가 옵션은 계속 세공할 수 있어요.</small>'}
 </section>`)
 modal.scrollTop=0
 const root=modal.querySelector('.stoneBook')
 function bind(attr,action){
  const btn=root.querySelector('[data-'+attr+']')
  if(btn)btn.onclick=()=>{action();smith(2);stoneBook(el,attr==='take')}
 }
 bind('equip',()=>socketStone(el))
 const fuse=root.querySelector('[data-fuse]')
 if(fuse)fuse.onclick=()=>{
  fuse.disabled=true
  const before=gear.gems[el]
  const success=fuseStone(el,next)
  const spent=before-gear.gems[el]
  const title=success?grades[next]+'급 '+(gem?'승급':'합성')+' 성공':'승급 실패 · '+grades[rank]+'급 유지'
  smith(2)
  stoneBook(el,success,spent?`<div role="status" class="fusionResult ${success?'won':'lost'}">${title}<small>원석 −${spent}개</small></div>`:'')
  if(spent)fusionShow(el,success,title)
 }
 bind('keep',()=>resolveFacet(el,false))
 bind('take',()=>resolveFacet(el,true))
 for(const btn of root.querySelectorAll('[data-cut]'))btn.onclick=()=>confirmCut(el,Number(btn.dataset.cut))
}
function confirmCut(el,index){
 const gem=gear.cutStones[el],cost=gem.rank+1
 const choices=facetChoices(gem,index)
 const ranges=choices.map(({type,values})=>`<div class="facetOdds">
  <div class="row"><span>${facetNames[type]}</span><b>${values.length===1?'고정':'각 '+Number((100/values.length).toFixed(2))+'%'}</b></div>
  <small>+${values.join(' / +')}</small></div>`)
 show(`<section class="stoneBook" style="--tone:${colors[el]}"><h3>${grades[gem.rank]}급 ${elements[el]} 마석 세공</h3>
 <strong>현재 · ${facetLabel(gem.facets[index])}</strong><div class="stoneTotal">${ranges.join('')}</div>
 <small>각 종류가 선택될 확률은 ${Number((100/choices.length).toFixed(2))}%예요. 위 수치 확률은 해당 종류가 뽑힌 뒤의 확률입니다. 다른 줄은 그대로이며 기존 옵션을 유지해도 재료는 소모돼요.</small>
 <div class="row"><span>${elements[el]} 원석 ${gear.gems[el]} / 1</span><span>가루 ${gear.dust} / ${cost}</span></div>
 <button class="on" id="payCut" ${gear.gems[el]<1||gear.dust<cost?'disabled':''}>${gear.gems[el]<1||gear.dust<cost?'재료 부족':'재료 소모 및 세공'}</button>
 <button onclick="stoneBook(${el})">마석으로 돌아가기</button></section>`)
 modal.querySelector('#payCut').onclick=()=>{if(cutFacet(el,index)){smith(2);stoneBook(el,true)}}
 modal.scrollTop=0
}

// Resolve and persist before the reveal. Visual effects never use loot RNG.
function fusionShow(el,success,title){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const scene=document.createElement('dialog')
 scene.className='fusionScene '+(success?'win':'fail')
 scene.style.setProperty('--tone',colors[el])
 scene.style.setProperty('--burst',success?colors[el]:'#ff7656')
 scene.innerHTML=`<div class="fusionSpace" aria-hidden="true">
 <div class="fusionRing"></div><div class="fusionRing inner"></div>
 <div class="twin left">${crystal(el)}</div><div class="twin right">${crystal(el)}</div>
 <div class="shock"></div><div class="core">${crystal(el)}</div>
 <div class="flare"></div></div><strong>${title}</strong><small>터치하여 계속</small>`
 scene.setAttribute('aria-label',title)
 document.body.append(scene)
 const space=scene.querySelector('.fusionSpace')
 for(let n=0;n<38;n++){
  const spark=document.createElement('i')
  space.append(spark)
  const theta=n*2.4,radius=64+(n*37)%110
  const dx=radius*Math.cos(theta),dy=radius*Math.sin(theta)
  spark.animate([0,.25,.5,.75,1].map(u=>({
   opacity:1-u*u,
   transform:'translate('+dx*u+'px,'+(dy*u+(success?-30:150)*u*u)+'px) rotate('+(theta+(success?0:u*5))+'rad) scale('+(1-u*.65)+')'
  })),{delay:590+n%5*12,duration:560+n%8*66,fill:'both',easing:'ease-out'})
 }
 const timer=setTimeout(()=>scene.close(),1950)
 scene.onclick=()=>scene.close()
 scene.onclose=()=>{clearTimeout(timer);scene.remove()}
 scene.showModal()
}
