// Boss pieces augment the active loadout without replacing weapons or sockets.
const bossPlans=[
 ['무기', [18,7,3,1,0], 3],
 ['갑옷', [15,6,2,1,0], 2],
 ['반지', [21,9,4,1,1], 2],
 ['목걸이',[22,10,4,1,1],1]
]
function bossPower(i,r,q){
 return q<0?0:bossPlans[i][2]+Math.floor(r/(i%2?3:2))+q
}
function bossStats(){
 const count=Array(7).fill(0),bonus=[0,0]
 for(const [i,r] of (gear.bossSlots||[]).entries()){
  if(r<0)continue
  bonus[i%2]+=bossPower(i,r,raidStock(r).items[i])
  count[r]++
 }
 for(const n of count){
  if(n>=2)bonus[0]+=3
  if(n===4)bonus[1]+=2
 }
 return bonus
}
function bossForge(rank=hunterRank(),notice=''){
 const s=raidStock(rank),[atk,def]=bossStats()
 const costs=parts=>parts.map((n,j)=>n?'<span class="'+(s.parts[j]<n?'short':'')+'">'+raidParts[j]+' '+s.parts[j]+'/'+n+'</span>':'').join(' ')
 show(`<section class="raidHall"><h3>보스 공방　<small>공격 +${atk} · 피해 감소 +${def}</small></h3>
 ${raidTabs(rank,'bossForge')}
 <strong>${raidBosses[rank][0]} 세트 · ${(gear.bossSlots||[]).filter(r=>r===rank).length}/4</strong>
 <small>기존 장비에 추가 적용 · 같은 보스 2부위 공격 +3, 4부위 피해 감소 +2 추가. 재제작 시 더 높은 품질 유지.</small>
 ${notice?'<p role="status">'+notice+'</p>':''}
 <button onclick="raidHall(${rank})">‹ 레이드 현황</button>
 ${bossPlans.map(([name,parts],i)=>{
  const q=s.items[i],active=gear.bossSlots?.[i]===rank
  return `<article><b>${name}　${qualityName(q)}</b> · ${i%2?'피해 감소':'공격'} +${bossPower(i,rank,Math.max(q,0))}${q<0?' 이상':''}
  <small>${costs(parts)}</small><div class="bossActions">
  <button onclick="makeBoss(${rank},${i})" ${parts.some((n,j)=>s.parts[j]<n)?'disabled':''}>${q<0?'제작':'재제작'}</button>
  ${q<0?'':`<button class="${active?'on':''}" onclick="wearBoss(${rank},${i})">${active?'장착 해제':'장착'}</button>`}</div></article>`
 }).join('')}
 <strong>토벌 증표 · ${s.parts[5]}개</strong>
 ${exchangeRates.map(([cost,n],i)=>`<button onclick="exchangeBoss(${rank},${i})" ${cost>s.parts[5]?'disabled':''}>증표 ${cost}개 → ${raidParts[i]} ×${n}　·　보유 ${s.parts[i]}</button>`).join('')}</section>`)
 modal.scrollTop=0
}
function makeBoss(rank,i){
 const s=raidStock(rank),[name,parts]=bossPlans[i]
 if(rank>hunterRank()||parts.some((n,j)=>s.parts[j]<n))return
 parts.forEach((n,j)=>s.parts[j]-=n)
 const q=rollQuality(),old=s.items[i]
 s.items[i]=Math.max(q,old)
 persist()
 bossForge(rank,name+' '+qualityName(q)+(q>old?' 제작 성공':' · 기존 품질 유지'))
}
function wearBoss(rank,i){
 if(rank>hunterRank()||raidStock(rank).items[i]<0)return
 const slots=gear.bossSlots??=[-1,-1,-1,-1]
 slots[i]=slots[i]===rank?-1:rank
 persist();bossForge(rank)
}
function exchangeBoss(rank,i){
 const s=raidStock(rank),[cost,n]=exchangeRates[i]
 if(rank>hunterRank()||s.parts[5]<cost)return
 s.parts[5]-=cost;s.parts[i]+=n
 persist();bossForge(rank,raidParts[i]+' +'+n+' · 증표 −'+cost)
}
