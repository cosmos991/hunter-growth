let requesting=false
const titleOfGate=()=>career.raid?career.raid.name:career.defending?district()+' 방어전':state.activeTitle||'폐쇄된 옥상'
function buildList(data){
 if(!Array.isArray(data)||data.length!==5)throw Error()
 const valid=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
 const triple=(a,max=3)=>Array.isArray(a)&&a.length===3&&new Set(a).size===3&&a.every(x=>valid(x,0,max))
 const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=30
 if(new Set(data.map(x=>x.name)).size!==5)throw Error()
 const bosses=[],kinds=[0,1,2,3]
 const top=ranksForBoard()[4]
 const proposed=data[4]?.monsters?.[2]
 const featuredBoss=Number.isInteger(proposed)&&unlock[proposed]===top?proposed:rankBoss(top)
 return data.map(({name,location,rank,risk,potential,monsters,elements,penalty,secret},slot)=>{
 if(!text(name)||!text(location)||!valid(rank,0,2)||!valid(risk,rank+1,rank+2)||!valid(potential,risk+1,5)||!triple(monsters,beasts.length-1)||!triple(elements)||!valid(penalty,1,3)||!valid(secret,0,3))throw Error()
 // The model supplies relative difficulty. The association sets the actual tier.
 const extraRisk=risk-rank-1, span=potential-risk
 rank=ranksForBoard()[slot]
 risk=Math.min(4,1+Math.floor(rank/2)+extraRisk)
 potential=Math.min(5,risk+span)
 const pool=roster(rank)
 monsters=monsters.map(id=>{
  const index=pool.indexOf(id)
  return pool.splice(index<0?Math.floor(roll()*pool.length):index,1)[0]
 })
 // Keep distinct bosses on the board, including a native of the highest tier.
 const featured=slot===4
 if(featured||bosses.includes(monsters[2])||monsters[2]===featuredBoss){
  const options=roster(rank).filter(id=>!bosses.includes(id)&&id!==featuredBoss)
  const boss=featured?featuredBoss:options[Math.floor(roll()*options.length)]
  const pos=monsters.indexOf(boss)
  if(pos>=0)monsters[pos]=monsters[2]
  monsters[2]=boss
 }
 bosses.push(monsters[2])
 const chance=Math.min(85,25+rank*10)
 return {name,location,report:{rank,risk,potential,penalty,secret,kind:slot?kinds.splice(Math.floor(roll()*kinds.length),1)[0]:0,chance,surge:Math.random()*100<chance},
 gate:monsters.map((id,i)=>({id,el:elements[i],hp:145+rank*42+rank*rank*7+i*(55+rank*5)+beasts[id][1]+5*Math.floor(roll()*3),power:risk-1+Math.floor(rank/2)+Math.floor(roll()*3)}))}
 })
}
function offlineList(){
 const names=['무너진 승강장','수몰된 광장','봉쇄 구역','푸른 송전탑','잿빛 고가도로','심야의 부두','침묵의 연구동','잠든 관측소']
 const triple=(a=[0,1,2,3])=>{return [0,1,2].map(()=>a.splice(Math.floor(roll()*a.length),1)[0])}
 return buildList([0,0,1,1,2].map((rank,slot)=>{
 const risk=rank+1+Math.floor(roll()*2)
 return {name:names.splice(Math.floor(roll()*names.length),1)[0],location:state.city,rank,risk,potential:Math.min(5,risk+1+Math.floor(roll()*2)),monsters:triple(roster(ranksForBoard()[slot])),elements:triple(),penalty:1+Math.floor(roll()*3),secret:Math.floor(roll()*4)}
 }))
}
function board(){
 if(state.job)return ''
 return `<article class="missionBoard"><i>협회 의뢰 게시판</i>
 ${state.board?.length&&!requesting?'<button onclick="listMissions()">받은 임무 보기　'+state.board.length+'건</button>':'<p>새 게이트 5곳을 조사할 수 있어요.</p>'}
 <button class="primary" ${requesting?'disabled':''} onclick="requestMissions()">${requesting?'임무 생성 중…':'임무 리스트 받아오기'}</button>
 <small>${requesting?'협회에서 게이트 5곳을 조사하고 있습니다.':state.board?.length?'새 목록을 받으면 미수주 의뢰가 교체됩니다.':'AI 생성 시 세계관 키워드와 공략 횟수를 사용해요.'}</small></article>`
}
async function requestMissions(){
 if(requesting||state.job)return
 requesting=true;page('hub')
 const tags=['현대','폐허','마법','학교','바다','숲','도시','사막','지하','미래','설원','중세','좀비','탑','우주','던전','균열'].filter(tag=>state.world.includes(tag))
 let list,source
 try{
 const result=await askAI('missions',{tags,clears:state.clears,hunter:hunterRank()})
 list=buildList(result.missions);source=providers[prefs.provider][0]+' 생성'
  }catch{
 let session
 try{
 const model=globalThis.LanguageModel
 const options={expectedOutputs:[{type:'text',languages:['ko']}]}
 if(!model||await model.availability(options)!=='available')throw Error()
 session=await model.create(options)
 const prompt='한국 헌터 RPG 협회 임무. 배경 '+tags.join(',')+'. 서로 다른 임무 5개를 JSON 배열로만 출력. 각 항목 형식 {"name":"정적의 승강장","location":"지하역","rank":0,"risk":1,"potential":3,"monsters":[2,0,1],"elements":[1,3,0],"penalty":2,"secret":1}. rank 순서 0 0 1 1 2. risk=rank+1, potential=risk+1. monsters는 '+beasts.map(([n],i)=>n+i).join(' ')+' 중 다른 정수 3개, 보스는 임무마다 다르게, elements는 0~3 중 다른 정수 3개, penalty 1~3, secret 0~3.'
 const output=await session.prompt(prompt,{signal:AbortSignal.timeout(20000)})
 list=buildList(JSON.parse(output.slice(output.indexOf('['),output.lastIndexOf(']')+1)))
 source='기기 AI 생성'
 }catch{list=offlineList();source='기본 생성 · AI 연결 불가'}
 finally{session?.destroy()}
 }
 requesting=false
 if(state.job)return
 state.board=list;state.source=source;delete state.selection;delete state.activeTitle;delete state.report;delete state.gate;persist()
 if(!flow.hidden&&flow.querySelector('header')&&!flow.querySelector('#smith')&&state.page==='hub'){
 if(modal.open){modal.addEventListener('close',()=>{if(!flow.hidden&&state.page==='hub'&&!flow.querySelector('#smith'))page('hub')},{once:true})}
 else {page('hub');if(state.place===0)listMissions()}
 }
}
function listMissions(){
 if(state.job||requesting)return
 show('<h3>임무 목록　<small>'+esc(state.source)+'</small></h3>'+state.board.map(({name,location,report:r,gate:g},i)=>`<button class="listing" onclick="selectMission(${i})">${sprite(g[2].id)}<span><strong>${grades[r.rank]}급</strong>　${contracts[r.kind??0][0]} · ${esc(name)}<small>${esc(location)} · 위험 ${ratedRisk(r)}/5 · ${penalties[r.penalty]}</small></span>〉</button>`).join(''))
 modal.scrollTop=0
}
function selectMission(i){
 if(state.job||requesting)return
 const job=state.board[i]
 state.gate=job.gate;state.report=job.report;state.activeTitle=job.name;state.selection=i;scanGate()
}
function acceptMission(){
 if(requesting||state.job||!state.board?.[state.selection])return
 state.job=true;state.place=0;persist();page('hub')
}
function finishMission(){
 if(state.board&&Number.isInteger(state.selection))state.board.splice(state.selection,1)
 for(const key of ['selection','activeTitle','gate','report'])delete state[key]
 persist()
}
