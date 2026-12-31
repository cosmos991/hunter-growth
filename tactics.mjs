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
