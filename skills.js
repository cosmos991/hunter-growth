// Each weapon has two basics, three cores, two tactics and one ultimate.
// The first core keeps the original weapon's special action.
const arts={
 0:['검격','달빛 베기','받아치기','연속 참격','회전 베기','완벽한 방어','검의 호흡','천공참'],
 1:['빠른 찌르기','독니','그림자 스텝','핏빛 난무','급소 찌르기','연막','암살 준비','그림자 학살'],
 2:['종베기','충격파','파쇄격','갑옷 절단','단층 베기','버티기','분노 축적','대지 분쇄'],
 5:['속사','서리 화살','틈새 관통','화살비','정밀 사격','후방 도약','조준','유성우'],
 6:['정권','연환권','흡혈 연타','폭쇄권','맥점 타격','흘리기','기혈 순환','극한난무'],
 7:['강타','낙뢰','지각 분쇄','균열 강타','천둥 울림','철벽','전장의 함성','신의 심판'],
 8:['마력탄','불씨','마력 폭발','서리 파동','연쇄 번개','마력 장막','명상','원소 대폭발']
}
const artEffects={
 0:['frost','multi','area','focus','restore','pierce'],
 1:['poison','bleed','finish','avoid','focus','finish'],
 2:['break','pierce','area','wall','focus','break'],
 5:['frost','area','pierce','avoid','focus','area'],
 6:['combo','area','stun','counter','restore','drain'],
 7:['shock','break','shock','wall','counter','stun'],
 8:['fire','frost','shock','wall','mana','area']
}
const artText={
 multi:'연속 공격 · Lv.3에서 출혈 또는 추가 타격 선택',frost:'빙결 또는 보스 무력화 +18',bleed:'3턴 출혈',area:'모든 부하에게 75% 피해',focus:'다음 공격 피해 +60%',
 restore:'최대 체력 20% 회복',pierce:'방어 50% 관통',poison:'3턴 중독',finish:'적 체력 35% 이하 피해 +60%',
 avoid:'이번 공격 회피',break:'무력화 +20',wall:'다음 턴에도 피해 50% 감소',combo:'추가 기력 +1',
 stun:'무력화 +30',counter:'공격을 받으면 공격력 80% 반격',drain:'피해량의 20% 흡혈',shock:'2턴 감전 · 공격 −25%',
 fire:'화염 피해 25% 추가',mana:'기력 4 추가 회복'
}
const keystones=[['파괴 본능','무력화 축적 +35%'],['불굴','받는 피해 12% 감소'],['마력 순환','기본 공격 기력 +1']]
const artTypes=['기본','기본','핵심','핵심','핵심','전술','전술','궁극']
const freeArts=[0,2,5]
const loadKinds=[[0,1],[2,3,4],[2,3,4],[5,6],[5,6],[7]]
const newPath=()=>({lv:[1,0,1,0,0,1,0,0],branch:{},bar:[0,2,null,5,null,null],key:-1})
function pathFor(i){
 state.paths??={}
 return state.paths[i]??=newPath()
}
function artSP(i){
 const total=3+4*hunterRank()+Object.values(career.raidStock||{}).filter(s=>s.wins>0).length+Object.keys(career.crisisBadges||{}).length+(devMode?career.devSP||0:0)
 let shared=total,mine=0
 for(const id of weaponIds){
  const path=pathFor(id),spent=path.lv.reduce((sum,v)=>sum+v,0)-freeArts.length+Number(path.key>=0)
  const local=Math.floor((1+Math.floor(Math.sqrt(xp[id]/4)))/5)
  shared-=Math.max(0,spent-local)
  if(i===id)mine=Math.max(0,local-spent)
 }
 return {shared,mine,total}
}
function requirementsMet(i,j){
 const p=pathFor(i)
 if(j===7)return p.lv.slice(2,5).some(n=>n>=3)
 if(j===6)return p.lv[5]>=2
 return true
}
function invest(i,j){
 const a=pathFor(i),sp=artSP(i)
 if(sp.shared+sp.mine<=0||!requirementsMet(i,j)||a.lv[j]>=5)return false
 a.lv[j]++
 const slot=loadKinds.findIndex((allowed,n)=>allowed.includes(j)&&a.bar[n]==null)
 if(slot>=0&&!a.bar.includes(j))a.bar[slot]=j
 persist();return true
}
function putArt(i,j,n){
 const a=pathFor(i)
 if(!loadKinds[n]?.includes(j)||!a.lv[j])return false
 const prev=a.bar.indexOf(j)
 if(prev!==-1)a.bar[prev]=a.bar[n]
 a.bar[n]=j
 persist();return true
}
function pickKey(i,key){
 const a=pathFor(i),sp=artSP(i)
 if(a.key<0&&sp.shared+sp.mine<1||!keystones[key])return false
 a.key=key;persist();return true
}
function evolveArt(i,j,b){
 const p=pathFor(i)
 if(p.lv[j]<3||![1,2].includes(b))return false
 p.branch[j]=b;persist();return true
}
function branchNames(i,j){
 if(!i&&j===3)return ['붉은 참격 · 출혈','폭풍 참격 · 1타 추가']
 if(j===5||j===6)return ['복수 · 반격 +60%','철벽 · 다음 턴 피해 절반']
 return ['파괴 · 무력화 +12','집중 · 피해 +20%']
}
function technique(i,j){
 const path=pathFor(i),level=path.lv[j],branch=path.branch[j]||0
 const plus=worn(0,i)?.art===j?2:0
 const effect=j===2?'legacy':j===0?'':artEffects[i][[1,3,4,5,6,7].indexOf(j)]
 const tactic=j===5||j===6,basic=j<2,ultimate=j===7
 const cost=[0,0,arms[i][4],3,4,0,0,6][j]
 const turns=[0,0,0,1,2,3,4,8][j]
 const hits=!i&&j===3?2+Number(branch===2):[1,6].includes(i)&&[3,7].includes(j)?3:1
 const scale=[1,.85,1,!i ? .75 : 1.65,2.2,0,0,4.5][j]
 const multiplier=scale*(1+.09*(Math.max(1,level)+plus-1))*(branch===2&&!(!i&&j===3)?1.2:1)
 const stagger=([8,10,16,18,22,0,0,35][j]+(effect==='break'?20:effect==='stun'?30:0)+(!tactic&&branch===1&&(i||j!==3)?12:0))
 const gain=basic?2+Number(i===8)+Number(effect==='combo')+Number(path.key===2):tactic?guardGain()+Number(effect==='mana')*4:0
 return {j,i,effect,level,plus,branch,cost,turns,hits,multiplier,stagger,gain,tactic,basic,ultimate,name:arts[i][j],
  text:j===2?arms[i][5]:artText[effect]||'안정적인 기력 수급'}
}
function activeArt(action=k){
 const slot=action===0?0:encounter.slot??(action===1?1:-1)
 if(action===3||slot<0&&action===2)return null
 const j=pathFor(w).bar[slot<0?1:slot]
 if(j==null)return null
 const a=technique(w,j)
 if(action===0)return a.basic?a:technique(w,pathFor(w).bar[0])
 if(action===1)return !a.basic&&!a.tactic?a:technique(w,pathFor(w).bar[1])
 return a.tactic?a:null
}
const artCd=a=>Math.max(0,(encounter.cd?.[a.ultimate?'ult':a.i+'-'+a.j]||0)-t)
function validArt(a){
 return !a||a.level>0&&a.cost<=m&&!artCd(a)
}
function artDamage(action,base){
 const a=activeArt(action)
 if(!a)return base
 let dmg=base*a.hits*a.multiplier
 if(a.j===2)dmg+=(skillDamage()-arms[w][2])*a.multiplier
 else if(action)dmg+=kit(w).skillGem
 if(a.effect==='finish'&&e<=max()*.35)dmg*=1.6
 if(a.effect==='fire')dmg*=1.25
 if(encounter.focus)dmg*=1.6
 return dmg*elementFactor(a)*(encounter.broken?1.3:1)
}
function applyArt(a,damage){
 if(!a)return
 const x=encounter
 if(a.turns){
  x.cd??={}
  x.cd[a.ultimate?'ult':a.i+'-'+a.j]=t+1+a.turns-(a.ultimate&&!e?3:0)
 }
 m=Math.min(10,m-a.cost+a.gain)
 if(a.tactic){
  if(a.effect==='restore')restoreLife(vital()*.2)
  if(a.effect==='focus')x.focus=true
  if(a.effect==='wall'||a.branch===2)x.wall=2
  return
 }
 x.focus=false
 if(a.effect==='drain')restoreLife(damage*.2)
 if(x.target>=0)return
 if(a.effect==='bleed'||!a.i&&a.j===3&&a.branch===1)x.bleed=3
 if(a.effect==='shock')x.shock=3
 if(a.effect==='poison'){x.poison=3;x.stacks=Math.max(1,x.stacks||0)}
 if(a.effect==='frost'&&stage!==2)x.freeze=2
 if(a.j===3&&!w&&worn(0,0)?.power===12){
  let extra=0
  for(let n=0;n<a.hits&&extra<3;n++)if(proc(20))extra++
  if(extra){special(12);e=Math.max(0,e-Math.ceil(damage/a.hits)*extra)}
 }
}
function artDefense(hit){
 const a=activeArt()
 if(a?.tactic&&a.effect==='avoid')return 0
 const wall=encounter.wall===1 ? .5 : 1
 const key=pathFor(w).key===1 ? .88 : 1
 return Math.ceil(hit*key*wall*(a?.tactic?1-.12*(a.level-1):1))
}
