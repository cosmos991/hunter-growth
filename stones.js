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
function stoneBook(el,flash=false){
 const gem=gear.cutStones[el],rank=gem?.rank??-1,next=rank+1
 const pending=gem?.pending,worn=gear.socket===el,price=fusionCost(next)
 const options=gem?.facets.map((opt,j)=>`<button class="cutSlot" data-cut="${j}" ${pending?'disabled':''}>
  <span>${facetLabel(opt)}</span><small>${opt.value===facetMax(rank)[opt.type]?'최대 · ':''}세공 〉</small></button>`).join('')||''
 const totals=stoneStats(el)
 show(`<section class="stoneBook" style="--tone:${colors[el]}">
 <div class="stoneTop ${flash?'spark':''}">${crystal(el)}<div><small>${worn?'장착 중':gem?'보유 중':'합성 전'}</small>
 <h3>${gem?grades[rank]+'급 ':''}${elements[el]} 마석</h3>
 <span>고유 · ${facetNames[el]} +${innate(el,Math.max(rank,0))}</span></div></div>
 <div class="row"><small>${elements[el]} 원석 ×${gear.gems[el]}</small><small>마석 가루 ×${gear.dust}</small></div>
 ${pending?`<div class="newCut"><strong>세공 결과 · ${pending.index+1}번째 옵션</strong>
 <p>${facetLabel(gem.facets[pending.index])} → <b>${facetLabel(pending.next)}</b></p>
 <div class="pair"><button data-keep>기존 유지</button><button data-take class="on">새 옵션 적용</button></div>
 <small>재료는 이미 소모됐어요. 나중에 선택해도 결과는 그대로예요.</small></div>`:''}
 ${gem?`<div class="row"><strong>추가 옵션</strong><small>세공 시 최고 수치 확률 ${highRollChance(rank)}%</small></div>
 <div>${options}${[2,4].filter(n=>rank<n).map(n=>'<small class="locked">'+grades[n]+'급에서 추가 옵션 개방</small>').join('')}</div>
 <div class="stoneTotal">합계　${totals.map((n,j)=>n?facetNames[j]+' +'+n:'').filter(Boolean).join(' · ')}</div>
 <button data-equip class="on">${worn?'마석 해제':gear.socket<0?'마석 장착':elements[gear.socket]+' 마석과 교체'}</button>`:''}
 ${next<7?`<div class="upgradeStone"><div class="row"><b>${grades[next]}급 ${gem?'승급':'합성'}</b><small>${facetNames[el]} +${innate(el,next)} · 옵션 ${facetCount(next)}줄</small></div>
 <small>${gem?'현재 마석에 같은 등급의 마석 하나를 합쳐요. 필요한 재료는 원석으로 자동 합성하고, 기존 옵션은 모두 보존해요.':'합성하면 고유 능력과 무작위 추가 옵션 한 줄을 얻어요. 여러 수치 중 가장 높은 값이 나올 확률은 F급 18%부터 등급마다 2%p씩 올라요.'}</small>
 <button data-fuse ${pending||gear.gems[el]<price?'disabled':''}>${elements[el]} 원석 ${price}개 소모 · ${gem?'승급':'합성'}${gear.gems[el]<price?' ('+(price-gear.gems[el])+'개 부족)':''}</button></div>`:'<small>최고 등급 · 추가 옵션은 계속 세공할 수 있어요.</small>'}
 </section>`)
 modal.scrollTop=0
 const root=modal.querySelector('.stoneBook')
 function bind(attr,action){
  const btn=root.querySelector('[data-'+attr+']')
  if(btn)btn.onclick=()=>{action();smith(2);stoneBook(el,attr==='fuse'||attr==='take')}
 }
 bind('equip',()=>socketStone(el))
 bind('fuse',()=>fuseStone(el,next))
 bind('keep',()=>resolveFacet(el,false))
 bind('take',()=>resolveFacet(el,true))
 for(const btn of root.querySelectorAll('[data-cut]'))btn.onclick=()=>confirmCut(el,Number(btn.dataset.cut))
}
function confirmCut(el,index){
 const gem=gear.cutStones[el],cost=gem.rank+1
 const choices=facetChoices(gem,index)
 const ranges=choices.map(({type,values,high})=>`<div class="facetOdds">
  <div class="row"><span>${facetNames[type]}</span><b>+${values.at(-1)} · ${high===100?'고정':high+'%'}</b></div>
  ${values.length>1?'<small>+'+values.slice(0,-1).join(' / +')+' · 각각 '+Number(((100-high)/(values.length-1)).toFixed(2))+'%</small>':''}</div>`)
 show(`<section class="stoneBook" style="--tone:${colors[el]}"><h3>${grades[gem.rank]}급 ${elements[el]} 마석 세공</h3>
 <strong>현재 · ${facetLabel(gem.facets[index])}</strong><div class="stoneTotal">${ranges.join('')}</div>
 <small>각 종류가 선택될 확률은 ${Number((100/choices.length).toFixed(2))}%예요. 위 수치 확률은 해당 종류가 뽑힌 뒤의 확률입니다. 다른 줄은 그대로이며 기존 옵션을 유지해도 재료는 소모돼요.</small>
 <div class="row"><span>${elements[el]} 원석 ${gear.gems[el]} / 1</span><span>가루 ${gear.dust} / ${cost}</span></div>
 <button class="on" id="payCut" ${gear.gems[el]<1||gear.dust<cost?'disabled':''}>${gear.gems[el]<1||gear.dust<cost?'재료 부족':'재료 소모 및 세공'}</button>
 <button onclick="stoneBook(${el})">마석으로 돌아가기</button></section>`)
 modal.querySelector('#payCut').onclick=()=>{if(cutFacet(el,index)){smith(2);stoneBook(el,true)}}
 modal.scrollTop=0
}
