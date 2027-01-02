const parts8=['무기','투구','갑옷','장갑','신발','목걸이','반지','반지']
const rarityNames=['일반','고급','희귀','영웅','전설','신화']
const hues=['#c2ccdc','#6af2b9','#71c1ff','#c898ff','#ffab4e','#ff617c']
const myths=[
 ['피의 갈증','체력 40% 미만 공격 +35%, 흡혈 2배'],['그림자 분신','20%로 추가 일반 공격'],
 ['광전사의 심장','연속 공격마다 다음 공격 +5%, 최대 5회'],['시간 역행','전투당 한 번 체력 30%로 부활'],
 ['끝없는 마력','기술 사용 시 25% 확률로 기력 반환'],['복수의 칼날','방어로 피해를 받으면 원래 위력 60% 반사'],
 ['서리 군주','빙결 중인 적에게 확정 치명타'],['맹독 군주','독 최대 5중첩'],
 ['처형자','체력 20% 이하 적에게 피해 +50%'],['지휘관','동료 기술 발동 시 기력 +1'],
 ['영혼 수확','처치 시 체력 15% 회복'],['운명의 주사위','턴 종료 시 공격·치명·기력 중 하나 강화'],['무한 참격','연속 참격 1타마다 20%로 추가 참격, 최대 3회']
]
const setText=[
 ['치명타 +8%','치명타 시 출혈'],['방어 +3','반사 능력 획득'],['독 피해 +30%','중독된 적 공격 −15%'],
 ['빙결 +8%','서리 군주 획득'],['감전 +10%','추가 공격 +12%'],['화염 +25%','기술 3회마다 흑염 폭발'],['보스 피해 +30%','5턴마다 심연의 검']
]
// Eligible slot indices, minimum and maximum inclusive. Rings share index 6.
const affixBook={
 atk:['공격',3,15,'0356'],crit:['치명타',2,10,'0356'],critDmg:['치명 피해',10,40,'0356'],
 skill:['기술 피해',5,20,'0356'],normal:['일반 피해',5,20,'036'],pierce:['관통',3,15,'036'],
 boss:['보스 피해',5,25,'0356'],double:['추가 공격',2,8,'036'],leech:['흡혈',1,5,'056'],
 life:['최대 체력',5,20,'12456'],block:['피해 감소',2,8,'1245'],dodge:['회피',2,8,'146'],
 regen:['턴 회복',1,4,'1245'],guard:['방어 효율',2,8,'1234'],resist:['기력 흡수 저항',5,25,'1245'],
 barrier:['보호막',5,15,'1245'],start:['시작 기력',1,2,'145'],mana:['기력 회복',5,20,'1456'],
 potion:['회복약 효과',10,30,'1245'],study:['추가 숙련',5,15,'1346'],parts:['추가 재료',3,10,'1346'],
 gems:['추가 원석',3,10,'1346'],ally:['동료 공격',5,15,'1356'],aid:['동료 기술',5,15,'1456'],
 fire:['화염 피해',5,20,'0356'],freeze:['빙결',2,10,'0356'],shock:['감전',5,20,'0346'],
 poison:['중독',5,20,'0356'],bleed:['출혈',5,20,'036'],dot:['지속 피해',5,25,'0356']
}
const bag=gear.pack??={next:1,items:[],wear:{},arms:{},presets:[],overflow:[],shards:0}
const lookup=id=>bag.items.find(x=>x.id===id)
const worn=(s,i=state.arm)=>lookup(s?bag.wear[s]:bag.arms[i])
const randomPick=pool=>pool[Math.floor(Math.random()*pool.length)]
function rarityWeights(rank){return [40-3*rank,30+rank,18+rank,9+.7*rank,2.8+.25*rank,.2+.05*rank]}
function drawTier(r){
 let n=Math.random()*100
 return rarityWeights(r).findIndex((v,i)=>(n-=v)<0||i===5)
}
function rollOption(x){
 const pool=Object.keys(affixBook).filter(key=>affixBook[key][3].includes(String(x.slot))&&!x.mods.some(m=>m[0]===key))
 const key=randomPick(pool),[,min,max]=affixBook[key]
 return [key,min+Math.floor((max-min+1)*Math.random()**1.6)]
}
function mint(slot,r,kind,tier=drawTier(r),set=-1){
 const x={id:bag.next++,slot,r,kind,tier,set,q:1+Math.floor(Math.random()*100),up:0,mods:[],power:tier>=4?Math.floor(Math.random()*(kind===0?myths.length:12)):-1}
 if(!slot&&tier>=4)x.art=x.power===12?3:randomPick([2,3,4])
 const n=tier?[0,2,3,4,4,5][tier]:Number(proc(50))
 for(let j=0;j<n;j++)x.mods.push(rollOption(x))
 return x
}
function registerItem(x){
 if(bag.items.length<100)bag.items.push(x)
 else bag.overflow.push(x)
 return x
}
function migratePack(){
 if(bag.ready)return
 // Translate each previously retained roll once. Leave the original indices intact.
 function legacy(slot,r,kind,q,set=-1){
  const x=mint(slot,r,kind,Math.min(4,q),set)
  x.q=[20,40,60,80,100][q];x.lock=true;x.up=set<0?gear.up[kind]:0
  return registerItem(x)
 }
 for(const [kind,list] of gear.quality.entries())list.forEach((q,r)=>{
  if(q<0)return
  const slot=isWeapon(kind)?0:2,x=legacy(slot,r,kind,q)
  if(gear.tiers[kind]===r){
   if(!slot)bag.arms[kind]=x.id
   else if(kind===gear.armor+3)bag.wear[2]=x.id
  }
 })
 for(const [r,stock] of Object.entries(career.raidStock||{}))stock.items.forEach((q,j)=>{
  if(q<0)return
  const slot=[0,2,6,5][j],x=legacy(slot,+r,[state.arm,3+gear.armor,9,9][j],q,+r)
  if(gear.bossSlots?.[j]===+r){
   if(slot)bag.wear[slot]=x.id
   else bag.arms[state.arm]=x.id
  }
 })
 bag.ready=true
}
function itemLabel(x){
 const base=x.kind===9?parts8[x.slot]:slots[x.kind]
 return (x.set>=0?raidBosses[x.set][0]:series[x.r])+' '+base+(x.up?' +'+x.up:'')
}
function baseValue(x){
 const lo=[15,20,27,36,48,63,82][x.r],hi=[20,27,36,48,63,82,110][x.r]
 const raw=lo+(hi-lo)*x.q/100
 return Math.round(x.slot===0?raw*arms[x.kind][2]/17+2*x.up:x.slot===2?raw/10+x.up*.5+(x.kind===4?3:0):x.slot===1||x.slot===4?raw/5+2*x.up:raw/15+x.up)
}
function kit(i=state.arm,relic=gear.relic,socket=gear.socket){
 const a=Object.fromEntries(Object.keys(affixBook).map(k=>[k,0]))
 const powers=new Set(),sets=Array(7).fill(0)
 const gems=stoneStats(socket),blade=worn(0,i),armor=worn(2)
 let power=blade?baseValue(blade):arms[i][2]+gear.up[i]*2+(gear.drops>i?4:0)
 let defense=armor?0:gear.up[gear.armor+3]+gear.armor*3,life=100
 for(let slot=0;slot<8;slot++){
  const x=worn(slot,i)
  if(!x)continue
  if(slot===1||slot===4)life+=baseValue(x)
  else if(slot===2)defense+=baseValue(x)
  else if(slot)power+=baseValue(x)
  if(x.power>=0)powers.add(x.power)
  if(x.set>=0)sets[x.set]++
  for(const [key,n] of x.mods)a[key]+=n
  if(x.gem!=null)gems[x.gem]+=innate(x.gem,x.r)
 }
 if(sets[0]>=2)a.crit+=8
 if(sets[1]>=2)defense+=3
 if(sets[1]>=4)powers.add(5)
 if(sets[3]>=2)a.freeze+=8
 if(sets[3]>=4)powers.add(6)
 if(sets[4]>=2)a.shock+=10
 if(sets[4]>=4)a.double+=12
 if(sets[5]>=2)a.fire+=25
 if(sets[6]>=2)a.boss+=30
 const [,,,atk=0,def=0,mp=0]=recipes[relic]||[]
 a.crit=Math.min(85,5+a.crit);a.critDmg+=150;a.dodge=Math.min(40,a.dodge)
 a.block=Math.min(60,a.block);a.leech=Math.min(15,a.leech)
 const attack=Math.round((power+gems[0]+atk+2*Math.floor(Math.sqrt(xp[i]/4)))*(1+a.atk/100))
 return {...a,attack,bonus:attack-arms[i][2],defense:defense+def+gems[1],energy:Math.min(10,2-gear.armor+mp+gems[4]+a.start),
  hp:Math.round(life*(1+a.life/100)),skillGem:gems[3],healGem:gems[2],sets,has:id=>powers.has(id)}
}
function protectedItem(x){
 return x.lock||[bag,...bag.presets.filter(Boolean)].some(p=>[...Object.values(p.wear),...Object.values(p.arms)].includes(x.id))
}
function dismantle(ids,manual=false){
 const remove=bag.items.filter(x=>ids.includes(x.id)&&!protectedItem(x)&& (manual||x.tier<2&&x.set<0))
 for(const x of remove){
  bag.shards+=(x.tier+1)*(x.r+1)
  gear.stock[x.r][x.slot===0?0:1]++
  if(x.gem!=null)gear.gems[x.gem]++
 }
 bag.items=bag.items.filter(x=>!remove.includes(x))
 bag.items.push(...bag.overflow.splice(0,Math.max(0,100-bag.items.length)))
 persist()
 return remove.length
}
function rollDrop(rank,min=0){
 const slot=randomPick([0,1,2,3,4,5,6]),kind=slot===0?randomPick(weaponIds):slot===2?randomPick([3,4]):9
 const x=registerItem(mint(slot,rank,kind,Math.max(min,drawTier(rank))))
 return ' <div class="dropCard '+(x.tier>=4?'pillar':'')+'" style="--hue:'+hues[x.tier]+'">'+grades[rank]+' · '+rarityNames[x.tier]+'　'+itemLabel(x)+'　'+x.q+'%'+(bag.overflow.includes(x)?' · 임시 보관':'')+'</div>'
}
function extraLoot(rank,zone,secret){
 const a=kit(w),el=gate()[zone].el
 let s=''
 if(proc(a.parts)){gear.stock[rank][0]++;gear.stock[rank][1]++;s+='<br>추가 광석·가죽 +1'}
 if(proc(a.gems)){gear.gems[el]++;s+='<br>추가 원석 +1'}
 if(zone===2||proc(gate()[zone].elite>=0?40:5))s+=rollDrop(rank)
 if(secret&&proc(20))s+=rollDrop(rank,2)
 return s
}
