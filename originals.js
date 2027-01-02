// Only stable references go into the story save. Object URLs last one page.
const portraitFiles=new Map()
function originalStore(mode,run){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('hunterPortraits',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('images')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result
   try{
    const tx=db.transaction('images',mode)
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
    run(tx.objectStore('images'))
   }catch(error){reject(error)}
   finally{db.close()}
  }
 })
}
function mountPortrait(id,{file,thumb,scene}){
 const url=URL.createObjectURL(file)
 const layers=scene&&{actor:URL.createObjectURL(scene.actor),bg:URL.createObjectURL(scene.bg),pose:scene.pose}
 portraitFiles.set(id,{url,layers,thumbnail:URL.createObjectURL(thumb)})
}
async function loadPortraits(){
 const refs=Object.values(customArt).filter(a=>a?.originalId)
 if(!refs.length)return
 try{
  await originalStore('readonly',store=>{
   for(const {originalId:id} of refs){
    const req=store.get([storyId,id])
    req.onsuccess=()=>{if(req.result)mountPortrait(id,req.result)}
   }
  })
 }catch(error){console.warn(error)}
 if(refs.some(a=>!portraitFiles.has(a.originalId)))slot.textContent+=' · 일부 원본을 불러오지 못했어요'
}
async function portraitData(file,scene){
 if(!file?.size)return null
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPG, WebP 파일을 선택하세요.')
 const image=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,360/image.width,640/image.height)
 canvas.width=Math.max(1,Math.round(image.width*scale))
 canvas.height=Math.max(1,Math.round(image.height*scale))
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 image.close()
 const thumb=await new Promise(done=>canvas.toBlob(done,'image/webp',.92))
 const originalId=crypto.randomUUID(),record={file,scene,thumb:thumb||file}
 if(!devMode)await originalStore('readwrite',store=>store.put(record,[storyId,originalId]))
 mountPortrait(originalId,record)
 return {originalId}
}
async function releasePortrait(ref){
 const id=ref?.originalId
 if(!id)return
 const entry=portraitFiles.get(id)
 if(entry){
  URL.revokeObjectURL(entry.url)
  URL.revokeObjectURL(entry.thumbnail)
  if(entry.layers){URL.revokeObjectURL(entry.layers.actor);URL.revokeObjectURL(entry.layers.bg)}
  portraitFiles.delete(id)
 }
 if(!devMode)await originalStore('readwrite',store=>store.delete([storyId,id])).catch(console.warn)
}
function eraseOriginals(id){
 return originalStore('readwrite',store=>store.delete(IDBKeyRange.bound([id],[id,[]]))).catch(console.warn)
}

function portraitLayers(url){
 return [...portraitFiles.values()].find(entry=>entry.url===url)?.layers
}
function paintScene(canvas,actor,bg,pose){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 g.fillStyle='#101829'
 g.fillRect(0,0,w,h)
 if(bg){
  const s=Math.max(w/bg.width,h/bg.height)
  g.drawImage(bg,(w-bg.width*s)/2,(h-bg.height*s)/2,bg.width*s,bg.height*s)
 }
 if(actor){
  const s=pose.size/100
  g.drawImage(actor,w*((1-s)/2+pose.x/100),h*((1-s)/2+pose.y/100),w*s,h*s)
 }
}
function sceneEditor(key){
 const owned=key.startsWith('owned:')
 const entry=owned?{c:career.contacts[Number(key.slice(6))]}:pendingRoster().find(a=>a.key===key)
 if(!entry)return
 const old=portraitLayers(companionArt(entry.c,entry.card))
 const pose={size:100,x:0,y:0,...old?.pose}
 const files={},images={},versions={actor:0,bg:0}
 show(`<section class="sceneSetup">
 <h3>배경과 캐릭터</h3>
 <small>배경은 화면에 맞춰 잘려요. 캐릭터는 배경을 제거한 투명 PNG를 선택하세요.</small>
 <canvas width="320" height="480"></canvas>
 <div class="row"><label>배경 선택<input type="file" name="bg" accept="image/jpeg,image/png,image/webp"><small>미등록</small></label>
 <label>캐릭터 선택<input type="file" name="actor" accept="image/png,image/webp"><small>미등록</small></label></div>
 ${[['size','크기',30,200],['x','좌우',-75,75],['y','상하',-75,75]].map(([id,label,min,max])=>`<label class="sceneRange">${label}<input type="range" name="${id}" min="${min}" max="${max}" value="${pose[id]}"><output>${pose[id]}%</output></label>`).join('')}
 <small role="status">이 브라우저에 원본 두 장을 저장해요. 전투 이미지는 유지돼요.</small>
 <div class="row"><button class="backScene">취소</button><button class="resetScene">위치 초기화</button><button class="on saveScene" disabled>저장</button></div></section>`)
 modal.scrollTop=0
 const root=modal.querySelector('.sceneSetup'),canvas=root.querySelector('canvas'),save=root.querySelector('.saveScene'),status=root.querySelector('[role=status]')
 const paint=()=>{
  if(images.actor){
   canvas.width=360
   canvas.height=Math.max(1,Math.round(360*images.actor.height/images.actor.width))
  }
  paintScene(canvas,images.actor,images.bg,pose)
  save.disabled=!(images.actor&&images.bg)
 }
 async function load(kind,file,input){
  const n=++versions[kind],label=input.nextElementSibling
  delete images[kind]
  save.disabled=true
  label.textContent='읽는 중…'
  try{
   const image=await createImageBitmap(file)
   if(n!==versions[kind]||!root.isConnected){image.close();return}
   if(kind==='actor'){
    if(image.height>image.width*5||image.width>image.height*5)throw Error('캐릭터 비율을 확인해 주세요.')
    const probe=document.createElement('canvas')
    probe.width=probe.height=128
    const ctx=probe.getContext('2d')
    ctx.drawImage(image,0,0,128,128)
    const pixels=new Uint32Array(ctx.getImageData(0,0,128,128).data.buffer)
    if(!pixels.some(v=>v>>>24<64)||!pixels.some(v=>v>>>24>128))throw Error('투명한 배경과 캐릭터가 함께 있는 PNG를 골라 주세요.')
   }
   files[kind]=file;images[kind]=image
   label.textContent=image.width+' × '+image.height
   status.textContent='저장하면 기존 초상화를 교체해요. 전투 이미지는 유지돼요.'
  }catch(e){
   if(n!==versions[kind])return
   label.textContent='다시 선택'
   status.textContent=e.name==='Error'?e.message:'이미지를 읽지 못했어요.'
  }
  paint()
 }
 for(const input of root.querySelectorAll('[type=file]')){
  const kind=input.name
  input.onchange=()=>{if(input.files[0])load(kind,input.files[0],input)}
  if(old)fetch(old[kind]).then(r=>r.blob()).then(file=>{if(!versions[kind])load(kind,file,input)})
 }
 const ranges=root.querySelectorAll('[type=range]')
 for(const input of ranges)input.oninput=()=>{
  pose[input.name]=Number(input.value);input.nextElementSibling.textContent=input.value+'%';paint()
 }
 root.querySelector('.resetScene').onclick=()=>{for(const input of ranges){input.value=input.name==='size'?100:0;input.oninput()}}
 root.querySelector('.backScene').onclick=()=>openRoster(key)
 save.onclick=async()=>{
  for(const input of root.querySelectorAll('input,button'))input.disabled=true
  status.textContent='저장 중…'
  try{
   const out=document.createElement('canvas'),actor=images.actor
   const scale=Math.min(1,1536/actor.width,2304/actor.height)
   out.width=Math.max(1,Math.round(actor.width*scale));out.height=Math.max(1,Math.round(actor.height*scale))
   paintScene(out,actor,images.bg,pose)
   const file=await new Promise(resolve=>out.toBlob(resolve,'image/webp',.97))
   if(!file)throw Error()
   if(root.isConnected&&modal.open)await setRosterPortrait(key,file,{...files,pose})
  }catch{status.textContent='합성에 실패했어요. 이미지 크기를 확인하세요.'}
  finally{for(const input of root.querySelectorAll('input,button'))input.disabled=false}
 }
}
