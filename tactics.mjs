// Caller supplies legal actions after cooldown, range and resource checks.
// Each action has {kind,target,amount}; targets include hp,maxHp,incoming.
export function chooseAction(actor, actions, {mode='auto', order, focus}={}) {
  if(actor.hp<=0 || !actions.length) return null
  if(mode==='manual') return actions.includes(order)?order:null
  const {aggression=50, protection=50, caution=50}=actor
  function score({kind,target=actor,amount=0}) {
    const ratio=target.hp/target.maxHp
    const danger=(target.incoming||0)/target.maxHp
    const bias=mode==='tactic' && focus===kind?100:0
    switch(kind){
      case 'revive': return 400+bias
      case 'heal': return bias+protection+100*(1-ratio)+(ratio<=.3?160:0)
      case 'shield': return bias+protection+danger*300
      case 'guard': return bias+caution+danger*250
      case 'recover': return bias+(actor.mp<actor.maxMp*.25?140:0)
      case 'attack': return bias+aggression+55+Math.min(amount,target.hp)+(amount>=target.hp?60:0)
      default: return -Infinity
    }
  }
  return actions.reduce((best,action)=>!best||score(action)>score(best)?action:best,null)
}

// The roster and combat preview share the same unmodified values.
export function supportStats({rank,blade,trust=0,training={}}){
 const milestones=[2,6,16,32,60]
 const synergy=milestones.filter(n=>trust>=n).length
 const perk=key=>training.trait?.stat===key?training.trait.bonus:0
 const support=(training.supportBonus||0)
 const attack=perk('attack')+(blade?7+3*rank:9+4*rank)+synergy+(training.attack||0)
 const skill=training.skill||0
 return {attack,burst:perk('burst')+Math.round(attack*1.75)+skill+(training.awake&&!blade?10:0),shield:support+perk('shield')+(blade?20:14)+rank+synergy+skill+(training.awake&&blade?6:0),
  heal:support+perk('heal')+18+rank+synergy+skill,synergy,next:milestones[synergy]}
}

// Project the hunter's action first. Both the preview and resolution use this plan.
export function planSupport({hp,maxHp=100,attackPct=0,skillPct=0,enemyHp,hit,turn,rank,blade,trust,training,order='auto',heals=2,shieldReady=1,weakHealing=false}){
 const burst=turn%3===0
 const stats=supportStats({rank,blade,trust,training})
 const power=Math.round((burst?stats.burst:stats.attack)*(1+(attackPct+(burst?skillPct:0))/100))
 stats.heal=Math.round(stats.heal*(1+skillPct/100));stats.shield=Math.round(stats.shield*(1+skillPct/100))
 const attack={kind:'attack',amount:power,target:{hp:enemyHp},name:blade?(burst?'결계 파열':'섬광 베기'):(burst?'빙결 일제사격':'서리 화살')}
 const shield={kind:'shield',amount:Math.min(hit,stats.shield),target:{hp,maxHp,incoming:hit},name:blade?'반월 결계':'빙벽'}
 const heal={kind:'heal',amount:Math.min(maxHp-hp,weakHealing?Math.floor(stats.heal*2/3):stats.heal),target:{hp,maxHp},name:'응급 처치'}
 const trait=training?.trait
 if(trait){
  if(trait.stat==='burst'&&burst||trait.stat==='attack'&&!burst)attack.name=trait.skill
  if(trait.stat==='heal')heal.name=trait.skill
  if(trait.stat==='shield')shield.name=trait.skill
 }
 const actions=[attack,shield,heal]
 const enabled=actions.filter(a=>a.amount>0&&(a!==heal||heals>0)&&(a!==shield||shieldReady<=turn))
 const manual=enabled.find(a=>a.kind===order)
 let action=manual
 if(!action){
  if(power>=enemyHp)action=attack
  else if(hit>=hp)action=enabled.filter(a=>a!==attack).sort((a,b)=>b.amount-a.amount)[0]||attack
  else action=chooseAction({hp:100,protection:blade?58:45},enabled)
 }
 if(enemyHp<=0)action=null
 const damage=!action||action===attack&&power>=enemyHp?0:hit-(action===shield?shield.amount:0)
 return {action,actions,enabled,damage,manual:!!manual&&!!action}
}
