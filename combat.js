// Preview functions never advance the encounter or roll dice.
const eliteTraits=['강인한','철갑','흡혈','재생','흉폭한','폭발','분열','광폭화']
const eliteRules=['추가 체력 +12%','방어 +18','가한 피해의 40% 회복','매 턴 체력 2% 회복','공격 +20%','사망 시 피해 15','처치 시 체력 30%의 분체 등장','체력을 잃을수록 공격 최대 +50%']
let encounter={}
const proc=p=>p>0&&Math.random()*100<p
const vital=()=>kit(w).hp
function prepareEnemy(n){
 const unit=gate()[n]
 if(!career.raid&&!career.exam&&!career.defending&&!career.line&&n<2&&unit.elite==null){
  unit.elite=proc(15)?Math.floor(Math.random()*8):-1
   prepareFormation(unit,n)
  persist()
 }
 if(unit.brain==null)unit.brain=unit.id%7
 return unit
}
function trait(){return encounter.split?-1:gate()[stage].elite??-1}
function enemyPower(raw){
 return Math.round(raw*(hasTrait(4)?1.2:hasTrait(7)?1+.5*(1-e/max()):1)*(encounter.shock ? .75 : 1)*(encounter.poison&&kit(w).sets[2]>=4 ? .85 : 1))
}
function reduceHit(base,action,a){
 const factor=action===2?Math.max(.05,.15-a.guard/100):1
 return Math.ceil(base*factor*(1-Math.min(60,a.block)/100))
}
function projected(action){
 const a=kit(w),base=artDamage(action,a.attack)
 const armor=(report().rank*4+(hasTrait(1)?18:0))*(1-Math.min(100,a.pierce+(activeArt(action)?.effect==="pierce"?50:0))/100)
 const bonus=(action?a.skill:a.normal)+(stage===2?a.boss:0)+(a.has(0)&&h<.4*a.hp?35:0)
  +(a.has(8)&&e<=max()*.2?50:0)+(a.has(2)?(encounter.chain||0)*5:0)+(encounter.luck===1?25:0)
 return Math.max(1,Math.round(base*(1+bonus/100)*100/(100+armor)))
}
function combatFlash(text,kind=''){
 historyLines.push(text)
 if(calm.matches)return
 if(kind==='evade')hunterLook.animate([{translate:'0'},{translate:'-28% 0',opacity:.35},{translate:'0'}],380)
 if(kind==='drain')hunterLook.animate([{filter:'drop-shadow(0 0 18px #ff236c)'},{filter:'none'}],650)
 const tag=document.createElement('strong')
 tag.className='combatFlash '+kind;tag.textContent=text
 tag.style.top=(15+arena.querySelectorAll('.combatFlash').length*14)+'%'
 arena.append(tag);setTimeout(()=>tag.remove(),950)
}
function restoreLife(n){
 const gain=Math.min(vital()-h,Math.round(n))
 if(gain>0){h+=gain;combatFlash('생명력 +'+gain,'drain')}
}
function special(id){combatFlash(myths[id][0],'skill')}
function attackRoll(base,a){
 const x=encounter
 x.chain=Math.min(5,(x.chain||0)+1)
 if(a.has(2)&&x.chain===2)special(2)
 if(a.has(0)&&h<a.hp*.4)special(0)
 if(a.has(8)&&e<=max()*.2)special(8)
 let damage=base
 if(proc(a.crit+(x.luck===2?25:0))||a.has(6)&&x.freeze){
  damage=Math.round(base*a.critDmg/100)
  combatFlash('치명타 '+damage)
  if(a.sets[0]>=4&&!(x.target>=0))x.bleed=3
 }
 if(proc(a.double)||a.has(1)&&proc(20)){
  damage+=projected(0)
  combatFlash('추가 참격 +'+projected(0))
 }
 if(k&&a.sets[5]>=4&&(x.casts=(x.casts||0)+1)%3===0){damage+=base;combatFlash('흑염 폭발 +'+base)}
 if(a.fire){const burn=Math.ceil(base*a.fire/100);damage+=burn;combatFlash('화염 +'+burn)}
 if(x.target>=0)return damage
 const status=n=>proc(n*(1-statusResist()/100))
 if(status(a.poison)){
  x.stacks=Math.min(a.has(7)?5:1,(x.stacks||0)+1);x.poison=3
 }
 if(status(a.bleed))x.bleed=3
 if(status(a.shock))x.shock=3
 if(!x.freeze&&status(Math.min(career.raid?12:35,a.freeze)))x.freeze=2
 return damage
}
function onHunterAction(a,actual){
 if(k>=2)encounter.chain=0
 if(k<2){
  restoreLife(actual*a.leech*(a.has(0)&&h<a.hp*.4?2:1)/100)
  if(proc(a.study))xp[w]++
  if(k===1&&a.has(4)&&proc(25)){special(4);m+=activeArt().cost}
 }
 if(proc(a.mana))m++
 m=Math.min(10,m)
}
function dodgeHit(hit,a){
 if(!hit)return 0
 if(proc(a.dodge)){combatFlash('회피','evade');return 0}
 if(proc(a.barrier)){combatFlash('보호막 −20','skill');return Math.max(0,hit-20)}
 return hit
}
function afterExchange(a,hit){
 const x=encounter
 if(e&&k===2&&a.has(5)&&hit){
  special(5);e=Math.max(0,e-Math.ceil(intent()[1]*.6))
 }
 if(e&&h&&a.sets[6]>=4&&t%5===0){combatFlash('심연의 검');e=Math.max(0,e-stats(w).attack)}
 if(e&&h&&(x.poison||x.bleed)){
  const dmg=Math.ceil(stats(w).attack*((x.poison?x.stacks*.19*(a.sets[2]>=2?1.3:1):0)+(x.bleed ? .25 : 0))*(1+a.dot/100))
  combatFlash('지속 피해 '+dmg);e=Math.max(0,e-dmg)
 }
 if(!e&&hasTrait(6)){x.split=true;e=Math.ceil(max()*.3);combatFlash('분체 출현')}
 if(!e&&hasTrait(5)){h=Math.max(0,h-15);combatFlash('폭발 −15')}
 if(!h&&a.has(3)&&!x.revived){special(3);h=Math.ceil(a.hp*.3);x.revived=true}
 if(!h){e=Math.max(e,1);return}
 if(!e&&a.has(10)){special(10);restoreLife(a.hp*.15)}
 if(e){
  if(hasTrait(2))e=Math.min(max(),e+Math.floor(hit*.4))
  if(hasTrait(3))e=Math.min(max(),e+Math.ceil(max()*.02))
  restoreLife(a.regen)
  if(a.has(11)){
   x.luck=1+Math.floor(Math.random()*3)
   combatFlash('운명의 주사위 · '+['','공격 +25%','치명 +25%','기력 +2'][x.luck])
   if(x.luck===3)m=Math.min(10,m+2)
  }
 }
 for(const key of ['shock','freeze','bleed','poison'])if(x[key])x[key]--
 if(!x.poison)x.stacks=0
}
function battleTags(){
 const x=encounter
 return [trait()>=0?'◆ '+eliteRules[trait()]:'',x.bleed?'◆ 출혈 '+x.bleed:'',x.poison?'☠ 독×'+x.stacks+' '+x.poison:'',x.shock?'ϟ 감전 '+x.shock:'',x.freeze?'❄ 빙결 '+x.freeze:''].filter(Boolean).join(' · ')
}
