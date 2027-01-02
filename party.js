let support,turnPlan
function initSupport(saved){
 const ally=career.exam?null:partner()
 support=ally?{order:'auto',heals:2,shieldReady:1,...saved}:null
 turnPlan=null
 sidekick.hidden=orders.hidden=!ally
 battle.classList.toggle('duo',!!ally)
 if(!ally)return
 sidekick.className=isBlade(ally)?'blade':''
 combatSkin(sidekick,ally)
 sidekick.setAttribute('aria-label',ally.name)
}
function isBlade(c){return c.style?c.style==='blade':/검|방패|기사|전사|탱커|수호/.test(c.role||'')}
function allyProfile(c){
 const g=growth(c),stars=g.stars||0,trait=c.card==null?null:candidates[c.card]
 return {blade:isBlade(c),rank:g.rank,trust:journal(c).trust,training:{
  trait,attack:stars*2+masteryBonus(g.weapon)+giftPower(g.gift)+Math.floor((g.level-1)/4),
  supportBonus:stars,skill:masteryBonus(g.skill),awake:g.awake}}
}
function forecast(){
 if(!support)return null
 const damage=k<2&&encounter.target<0?projected(k):0,a=kit(w)
 return planSupport({...support,...allyProfile(partner()),turn:t,
  enemyHp:e-damage,hit:forecastHit(),maxHp:a.hp,attackPct:a.ally,skillPct:a.aid,hp:Math.min(a.hp,h+turnHealing()),weakHealing:penalty()===1})
}
function drawSupport(plan){
 if(!plan)return
 const {action,actions,enabled,manual}=plan
 const labels={attack:'공격',shield:'보호',heal:'회복'}
 const info=action?action.name+' · '+(action.kind==='attack'?action.amount+' 피해':action.kind==='shield'?'피해 −'+action.amount:'HP +'+action.amount):'마무리 가능 · 대기'
 orders.innerHTML=`<div class="row"><b>${esc(partner().name)}</b><span>${info}</span></div>
 <div class="commands"><button data-order="auto" aria-pressed="${!manual}">자동</button>${actions.map(a=>{
  const value=a.kind==='heal'?' ×'+support.heals:a.kind==='shield'&&t<support.shieldReady?' 대기':' '+a.amount
  return `<button data-order="${a.kind}" aria-pressed="${manual&&action===a}" ${enabled.includes(a)&&action?'':'disabled'}>${labels[a.kind]}${value}</button>`
 }).join('')}</div>`
 orders.disabled=busy
}
function command(event){
 const order=event.target.dataset.order
 if(!order||!support||busy)return
 support.order=order
 render()
}
async function resolveSupport(action){
 const {kind,amount,name}=action
 if((kind!=="attack"||t%3===0)&&kit(w).has(9)){special(9);m=Math.min(10,m+1)}
 if(kind==='attack')support.weaponUses=(support.weaponUses||0)+1
 if(kind!=='attack'||t%3===0)support.skillUses=(support.skillUses||0)+1
 if(kind==='heal'){support.heals--;h=Math.min(vital(),h+amount)}
 if(kind==='shield')support.shieldReady=t+2
 if(kind==='attack')e=Math.max(0,e-amount)
 const label=kind==='heal'?'체력 +'+amount:kind==='shield'?'피해 '+amount+' 차단':amount+' 피해'
 historyLines.push('<strong>'+esc(partner().name)+'</strong> · '+name+'　'+label)
 if(!calm.matches){
  const blade=sidekick.classList.contains('blade')
  sidekick.animate([{translate:'0'},{translate:kind==='attack'&&blade?'110% -10%':'12% -6%',filter:'brightness(1.8)',offset:.35},{translate:'0'}],420)
  if(kind==='attack'){
   const bolt=document.createElement('div')
   bolt.className='bolt'+(blade?' arc':'')
   arena.append(bolt)
   const flight=bolt.animate([{left:'45%',opacity:0},{opacity:1,offset:.25},{left:'71%',opacity:1}],180)
   await flight.finished.catch(()=>{})
   bolt.remove()
   foe.animate([{translate:'0'},{translate:'8px',filter:'brightness(2)'},{translate:'0'}],270)
  }
 }
 await effect(kind==='shield'?'guard':kind,amount,kind==='attack'?(isBlade(partner())?'#d7a3ff':'#7ceeff'):null)
 render()
}
function partyTalkButton(after){
 if(!support)return ''
 return `<button onclick="chat('${after?'전투 후':'전투 중'}',partner())">동료 대화 · ${esc(partner().name)}</button>`
}
function partyResult(location,won){
 const ally=partner()
 if(!ally)return ''
 const before=supportStats(allyProfile(ally)).synergy
 const result=rememberGate(ally,location,won)
 const after=supportStats(allyProfile(ally)).synergy
 return result+(after>before?'<p><strong>합동 Lv.'+after+' 상승!</strong> 공격 · 보호 · 회복 +1</p>':'')
}
