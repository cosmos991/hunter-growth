const customArt=JSON.parse(storyStorage.riftPortraits||'{}')
function poolPortrait(i){
 const card=candidates[i]
 return `<span class="cardPortrait defaultPortrait"><span class="${card.style}"></span></span>`
}
async function portraitData(file){
 if(!file?.size)return ''
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,560/image.width,1120/image.height)
 canvas.width=Math.max(1,Math.round(image.width*scale))
 canvas.height=Math.max(1,Math.round(image.height*scale))
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 const sourceScale=Math.min(1,1024/image.width,1536/image.height)
 const original={width:Math.round(image.width*sourceScale),height:Math.round(image.height*sourceScale)}
 image.close()
 const data=canvas.toDataURL('image/webp',.87)
 if(!devMode)try{
  original.id=await portraitDigest(file)
  const id=await portraitDigest(await(await fetch(data)).blob())
  localStorage.setItem('liveOriginal.'+storyId+'.'+id,JSON.stringify(original))
 }catch{}
 return data
}
function poolToggle(index){
 const c=candidates[index]
 if(!c?.custom)return
 c.disabled=!c.disabled
 persist()
 poolMenu()
}
function poolMenu(){
 const available=career.contacts.flatMap((c,i)=>c.card==null&&!candidates.some(a=>a.name===c.name||a.ownerId&&a.ownerId===c.id)?[i]:[])
 show(`<section class="scoutDesk"><h3>내 모집 명단</h3>
 <p>새 후보는 뽑아야 영입돼요. 등록한 후보는 이 이야기에서만 등장해요.</p>
 <div class="row"><button class="on" onclick="companionSheet({},true)">직접 만들기</button>
 <button onclick="generateAlly(this,true)">AI 후보 생성</button></div>
 <small>AI 생성 시 도시·세계관·동료 이름을 전송해요. 카드 이미지는 브라우저에만 저장돼요.</small>
 <p role="status"></p>
 ${available.length?`<form id="addOwned"><h4>보유 동료 추가</h4><small>다시 뽑으면 기존 동료가 돌파해요. 현재 등급과 능력은 그대로 유지돼요.</small>
 <select name="owner" aria-label="보유 동료">${available.map(i=>`<option value="${i}">${esc(career.contacts[i].name)}</option>`).join('')}</select>
 ${poolFields()}<p role="status"></p><button>명단에 등록</button></form>`:''}
 <h4>등록한 후보 · ${customPool.length}명</h4>
 <small>제외해도 영입 기록과 돌파는 유지돼요. 기본 9명은 항상 포함돼요.</small>
 ${customPool.map(({disabled,rarity},n)=>{
 const i=n+baseCount
 return `<div class="poolRow ${rarity}">${cardPortrait(i)}<span>${esc(candidateName(i))}<small>${rarity} · ${disabled?'제외됨':cardOdds(rarity)}</small></span><button onclick="poolToggle(${i})">${disabled?'다시 포함':'제외'}</button></div>`
 }).join('')}
 <button class="on" onclick="recruitDesk()">모집소로</button></section>`)
 modal.scrollTop=0
 const form=modal.querySelector('#addOwned')
 if(form)form.onsubmit=event=>{
  event.preventDefault()
  const owner=career.contacts[form.elements.owner.value]
  saveCandidate(form,owner,true)
 }
}
function poolFields(){
 return `<label>모집 희귀도<select name="rarity" onchange="previewOdds(this)">
 ${['R','SR','SSR'].map(t=>`<option>${t}</option>`).join('')}</select></label>
 <small class="oddsHint">등록 후 R 한 명당 ${+(72/(activeCards('R').length+1)).toFixed(3)}%</small>
 <label>등장 대사<input name="line" maxlength="64" placeholder="기다렸어. 이제 같이 가자."></label>
 <label>카드 일러스트 · 선택 사항<input name="portrait" type="file" accept="image/png,image/jpeg,image/webp"></label>
 <small>세로 1:2 권장 · 미등록 시 전투 외형 사용</small>`
}
function previewOdds(el){
 const tier=el.value,count=activeCards(tier).length+1
 el.form.querySelector('.oddsHint').textContent='등록 후 '+tier+' 한 명당 '+ +(recruitRates[tier]/count).toFixed(3)+'%'+(tier==='SSR'?' · 확정 시 '+ +(100/count).toFixed(3)+'%':'')
}
async function saveCandidate(form,person,owned=false){
 const notice=form.querySelector('[role=status]'),button=form.querySelector('button')
 if(button.disabled)return
 button.disabled=true
 let i
 try{
  const image=await portraitData(form.elements.portrait.files[0])
  if(!form.isConnected||!modal.open)return
  if(owned&&!person.style)person.style=isBlade(person)?'blade':'bow'
  i=addCandidate(person,form.elements.rarity.value,form.elements.line.value.trim(),owned)
  if(image){
   customArt[i]=image
   storyStorage.riftPortraits=JSON.stringify(customArt)
  }
  persist()
 }catch(error){
  if(i!=null){
   customPool.pop();candidates.pop()
   delete customArt[i]
   try{storyStorage.riftPortraits=JSON.stringify(customArt)}catch{}
  }
  notice.textContent=error.name==='QuotaExceededError'?'저장 공간이 부족해요. 이미지 없이 시도해 주세요.':error.name==='Error'?error.message:'이미지를 읽을 수 없어요.'
  button.disabled=false
  return
 }
 inspectCard(i)
}
