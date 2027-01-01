// The base scene includes the hunter in its leftmost 827 x 827 square.
const looks=JSON.parse(storyStorage.riftLooks||'{}')
const imageModels={gemini:'gemini-2.5-flash-image',openai:'gpt-image-1.5'}
let renderedLook,editing=false
function renderLook(i){
 const url=looks[i]
 if(renderedLook===url)return
 renderedLook=url
 document.getElementById('hunterLook').style.backgroundImage=url?'url("'+url+'")':'none'
}
async function hunterSquare(src,width){
 const img=new Image()
 img.src=src
 await img.decode()
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=width
 const size=Math.min(img.naturalWidth,img.naturalHeight)
 canvas.getContext('2d').drawImage(img,0,0,size,size,0,0,width,width)
 return canvas.toDataURL('image/jpeg',.91)
}
function companionSkin(el,c,preview){
 const art=preview?null:companionArt(c)
 const portrait=typeof art==='string'
 const src=preview||art?.sprite||art||looks[c.id]
 el.classList.toggle('sharedPortrait',portrait)
 if(el.classList.contains('chatAlly'))el.classList.toggle('illustrated',portrait)
 if(!src&&c.card!=null&&!c.custom){
  el.style.backgroundImage='url(hunters.png)'
  el.style.backgroundSize='300% 300%'
  el.style.backgroundPosition=(c.card%3*50)+'% '+(Math.floor(c.card/3)*50)+'%'
  return
 }
 el.style.backgroundImage=src?'url("'+src+'")':''
 el.style.backgroundSize=portrait?'cover':src?'contain':''
 el.style.backgroundPosition=portrait?'center 15%':src?'center':''
}
async function companionSquare(c,output){
 const art=companionArt(c)
 const source=art?.sprite||art||looks[c.id]
 const image=new Image()
 image.src=output||source||(c.card!=null&&!c.custom?'hunters.png':'party.png')
 await image.decode()
 const canvas=document.createElement('canvas')
 const size=output?384:768
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d')
 if(!output){
  ctx.fillStyle='#00ff00'
  ctx.fillRect(0,0,size,size)
 }
 if(output||source){
  const scale=size/Math.max(image.width,image.height)
  const w=image.width*scale,h=image.height*scale
  ctx.drawImage(image,(size-w)/2,(size-h)/2,w,h)
 }
 else if(c.card!=null&&!c.custom){
  const cell=image.naturalWidth/3
  ctx.drawImage(image,c.card%3*cell,Math.floor(c.card/3)*cell,cell,cell,0,0,size,size)
 }else{
  const half=image.naturalWidth/2
  ctx.drawImage(image,isBlade(c)?half:0,0,half,image.naturalHeight,0,0,size,size)
 }
 if(!output)return canvas.toDataURL('image/jpeg',.94)
 // Remove the generated chroma backdrop while preserving non-green details.
 const pixels=ctx.getImageData(0,0,size,size)
 const data=pixels.data
 for(let n=0;n<data.length;n+=4){
  const diff=data[n+1]-Math.max(data[n],data[n+2])
  if(diff<=50||data[n+1]<120)continue
  data[n+3]*=Math.max(0,1-(diff-50)/85)
  data[n+1]=Math.max(data[n],data[n+2])+20
 }
 ctx.putImageData(pixels,0,0)
 return canvas.toDataURL('image/webp',.93)
}
function appearance(ally=null){
 if(ally&&!ally.id){ally.id=crypto.randomUUID();persist()}
 const i=ally?ally.id:state.arm
 const equipment=ally?[...new Set([ally.role,isBlade(ally)?'결계 검사':'빙결 사수'])].filter(Boolean).join(' · '):[i,gear.armor+3].map(slot=>[qualities[qualityAt(slot)]?.[0],item(slot)].filter(Boolean).join(' ')).join(' / ')
 show(`<section class="lookLab"><select id="whoLooks" aria-label="외형 편집 대상"><option value="-1">주인공 · ${esc(state.name)}</option>${career.contacts.map((c,n)=>`<option value="${n}" ${ally===c?'selected':''}>동료 · ${esc(c.name)}</option>`).join('')}</select>
 <div class="lookScene ${ally?'allyScene':''}"><div class="${ally&&isBlade(ally)?'blade':''}"></div></div>
 <div class="row"><small id="lookStage">현재 외형</small><button id="originalLook">기본으로 복원</button></div>
 <strong>${esc(equipment)}</strong>
 <label>바꾸고 싶은 모습<textarea rows="2" maxlength="350" placeholder="예) 은발은 유지하고 붉은 망토를 두른 모습"></textarea></label>
 <div class="row"><label>제공자<select><option value="gemini">Gemini</option><option value="openai">OpenAI</option></select></label>
 <label>이미지 모델 ID<input autocapitalize="none" spellcheck="false" maxlength="200"></label></div>
 <small>현재 캐릭터 이미지와 장비·전투 특기, 입력한 설명을 전송해요. 이미지 생성 요금이 발생할 수 있어요. AI 설정에서 해당 제공자의 키를 먼저 저장해 주세요.</small>
 <button id="makeLook" class="on">현재 모습으로 시안 생성</button>
 <output role="status"></output>
 <div id="compareLook" hidden><div class="row"><button id="compare">현재 모습 보기</button><button id="applyLook" class="on">시안 적용</button></div></div>
 <small>${ally?'시안을 적용하면 기존 초상화를 대체하고 모집부터 전투까지 모든 화면에 표시돼요. 배경 분리를 위해 선명한 초록색은 피하세요.':'이 이야기의 무기 종류별로 저장돼요. 장비 등급이나 방어구가 바뀌어도 다시 생성하기 전까지 유지됩니다.'}</small></section>`)
 modal.scrollTop=0
 const root=modal.querySelector('.lookLab'),get=s=>root.querySelector(s)
 get('#whoLooks').onchange=ev=>appearance(career.contacts[ev.target.value])
 const select=get('.row select'),model=get('input'),make=get('#makeLook'),notice=get('output')
 let preview,showingNew=false
 select.value=prefs.provider==='openai'?'openai':'gemini'
 select.onchange=()=>model.value=localStorage.getItem('lookModel.'+select.value)||imageModels[select.value]
 select.onchange()
 function display(next){
  showingNew=next
  const src=next?preview:looks[i]
  if(ally)companionSkin(get('.lookScene div'),ally,next?preview:null)
  else get('.lookScene div').style.backgroundImage=src?'url("'+src+'")':'none'
  get('#lookStage').textContent=next?'새 시안':'현재 외형'
  get('#compare').textContent=next?'현재 모습 보기':'시안 보기'
  get('#compareLook').hidden=!preview
  get('#applyLook').disabled=!next
  get('#originalLook').disabled=!looks[i]&&!(ally&&customArt[portraitKey(ally)])
 }
 function save(src){
  if(ally&&(src||customArt[portraitKey(ally)])){
   try{saveCompanionArt(ally,src?{sprite:src}:null)}
   catch{notice.textContent='저장 공간이 부족해요. 기존 외형은 유지됩니다.';return}
   preview=null;display(false)
   notice.textContent=src?'모든 화면에 적용했어요.':'기본 초상화로 복원했어요.'
   return
  }
  const updated={...looks}
  if(src)updated[i]=src
  else delete updated[i]
  try{storyStorage.riftLooks=JSON.stringify(updated)}
  catch{notice.textContent='저장 공간이 부족해요. 기존 외형은 유지됩니다.';return}
  if(src)looks[i]=src
  else delete looks[i]
  preview=null;display(false)
  if(ally&&partner()===ally)companionSkin(sidekick,ally)
  notice.textContent=src?'전투에 적용했어요.':'기본 외형으로 복원했어요.'
 }
 get('#originalLook').onclick=()=>{if(confirm('저장된 외형을 지우고 기본 모습으로 돌아갈까요?'))save(null)}
 get('#compare').onclick=()=>display(!showingNew)
 get('#applyLook').onclick=()=>save(preview)
 display(false)
 make.onclick=async()=>{
  if(editing){notice.textContent='진행 중인 이미지 요청이 있어요.';return}
  const provider=select.value,id=model.value.trim()
  if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{1,199}$/.test(id)){notice.textContent='이미지 모델 ID를 확인해 주세요.';return}
  editing=true
  const controls=root.querySelectorAll('input,select,button,textarea')
  controls.forEach(c=>c.disabled=true)
  notice.textContent='시안 생성 중… 창을 닫으면 결과가 사라져요.'
  try{
   const reference=(ally?await companionSquare(ally):await hunterSquare(looks[i]||'skyline.png',768)).split(',')[1]
   if(!root.isConnected||!modal.open)return
   const input=equipment+' · '+get('textarea').value.trim()
   const result=await aiCall('appearance',provider,{model:id,input,reference,companion:!!ally})
   const generated='data:image/'+(result.image.startsWith('/9j/')?'jpeg':'png')+';base64,'+result.image
   preview=ally?await companionSquare(ally,generated):await hunterSquare(generated,512)
   showingNew=true
   notice.textContent='시안을 확인하고 적용해 주세요.'
   modal.scrollTop=0
   try{localStorage.setItem('lookModel.'+provider,id)}catch{}
  }catch(err){notice.textContent=Object.values(aiErrors).includes(err.message)?err.message:'시안 생성에 실패했어요. 모델과 사용 권한을 확인해 주세요.'}
  finally{editing=false;controls.forEach(c=>c.disabled=false);display(showingNew)}
 }
}
