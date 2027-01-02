// Material costs per boss. Old saves also store a quality per piece.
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
 if(gear.pack)return setForge(rank,notice)
}
function makeBoss(rank,i){
 if(gear.pack)return createPiece([0,2,6,5][i],[state.arm,gear.armor+3,9,9][i],rank,i)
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
