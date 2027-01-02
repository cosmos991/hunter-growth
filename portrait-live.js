// Shared by the game and the portrait renderer scripts loaded immediately before it.
const {sin,cos,PI}=Math,TAU=PI*2,clamp=x=>Math.max(0,Math.min(1,x))
const portraitLive=(()=>{
 const selector='[data-preset],.cardPortrait.userPortrait,.sharedPortrait'
 const preference='riftLivePortraits'
 let enabled=!matchMedia('(prefers-reduced-motion: reduce)').matches
 try{enabled=JSON.parse(localStorage.getItem(preference))??enabled}catch{}
 const visible=new Set(),observed=new Set(),players=new Map(),frames=new Map(),analysis=new Map()
 let pending=0,animation=0,worker,sequence=0
 const jobs=new Map()
 function detect(file){
  if(!window.OffscreenCanvas||!window.Worker)return Promise.resolve(null)
  if(!worker){
   worker=new Worker('harin/detect-worker.js')
   worker.onmessage=({data:{id,result}})=>{jobs.get(id)?.(result);jobs.delete(id)}
   worker.onerror=()=>{for(const finish of jobs.values())finish(null);jobs.clear();worker.terminate();worker=null}
  }
  return new Promise(resolve=>{const id=++sequence;jobs.set(id,resolve);worker.postMessage({file,id})})
 }
 function buttonState(btn){
  btn.textContent=enabled?'LIVE ON':'LIVE OFF'
  btn.setAttribute('aria-pressed',enabled)
  btn.setAttribute('aria-label','일러스트 라이브 '+(enabled?'끄기':'켜기'))
 }
 function controls(root){
  if(!root)return
  const host=root.classList.contains('drama')?root.querySelector('.stageLive'):root.querySelector('.teamHead .row,.teamNav,.chatScene,.hubLive')||root
  if(!host||host.querySelector('.liveSwitch'))return
  root.querySelector('.liveSwitch')?.remove()
  const btn=document.createElement('button')
  btn.type='button';btn.className='liveSwitch'
  buttonState(btn)
  btn.onclick=e=>{
   e.stopPropagation();enabled=!enabled
   try{if(!devMode)localStorage.setItem(preference,JSON.stringify(enabled))}catch{}
   document.querySelectorAll('.liveSwitch').forEach(buttonState)
   sync()
  }
  if(host===root){
   if(root.id!=='recruitFilm')btn.classList.add('liveBar')
   root.prepend(btn)
  }else if(host.matches('.teamNav'))host.children[0].after(btn)
  else if(host.matches('.row'))host.lastElementChild.before(btn)
  else host.append(btn)
 }
 function source(el){
  if(el.hasAttribute('data-preset'))return 'base'+el.dataset.preset
  return el.style.backgroundImage.match(/^url\(["']?((?:blob:|data:image\/)[^"')]+)["']?\)$/)?.[1]
 }
 function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c
 }
 async function prepare(src,small){
  const builtin=src.startsWith('base'),index=builtin?Number(src.slice(4)):-1
  const image=new Image(),count=index>=9?2:3
  const layers=portraitLayers(src),url=layers?.actor||src
  image.src=builtin?['radiant','ember','dawn','founders'][Math.floor(index/3)]+'.png':url
  const [,file]=await Promise.all([image.decode(),builtin?null:fetch(url).then(r=>r.blob())])
  // Match the coordinate space of the live editor for full-size originals.
  const fit=Math.min(1,1024/image.naturalWidth,1536/image.naturalHeight)
  const width=builtin?512:Math.max(1,Math.round(image.naturalWidth*fit)),height=builtin?1024:Math.max(1,Math.round(image.naturalHeight*fit))
  const scale=Math.min(1,(small?480:1536)/Math.max(width,height))
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale))
  const art=surface(w,h),ctx=art.getContext('2d',{willReadFrequently:true})
  if(builtin)ctx.drawImage(image,(index>=9?index-9:index%3)*image.width/count,0,image.width/count,image.height,0,0,w,h)
  else ctx.drawImage(image,0,0,w,h)
  const id=builtin?src:await portraitDigest(file)
  let setting=storedRig(storyId,id,width,height)
  if(!setting){
   if(builtin)setting=estimate(art,index)
   else{
    if(!analysis.has(id)){
     if(analysis.size>=40)analysis.delete(analysis.keys().next().value)
     const input=fit===1?file:await createImageBitmap(image,{resizeWidth:width,resizeHeight:height})
     analysis.set(id,detect(input).finally(()=>input.close?.()))
    }
    const found=await analysis.get(id)
    if(!found||found.manual)return null
    setting=structuredClone(found)
   }
  }
  const rig=upgradeRig(setting,{width,height})
  scaleRig(rig,w/width,h/height)
  const output=surface(w,h),renderer=createPortrait(output,art,rig)
  renderer.rebuild()
  if(!layers)return {output,renderer}
  const bg=new Image()
  bg.src=layers.bg
  await bg.decode()
  const scene=surface(w,h)
  return {output:scene,pose:layers.pose,renderer:{draw(...args){
   renderer.draw(...args)
   paintScene(scene,output,bg,layers.pose)
  }}}
 }
 function dispose(el){
  frames.get(el)?.remove();frames.delete(el)
 }
 function tick(now){
  animation=0
  for(const item of players.values()){
   if(!item.player||now-item.last<(item.small?83:40))continue
   item.last=now
   const {output,renderer}=item.player
   renderer.draw(now/1000+item.offset,item.hit,item.target,item.burst)
   for(const el of item.nodes){
    let frame=frames.get(el)
    if(!frame){
     frame=surface(output.width,output.height);frame.className='liveFrame';frame.setAttribute('aria-hidden','true')
     frames.set(el,frame);el.append(frame)
    }
    const ctx=frame.getContext('2d')
    ctx.globalCompositeOperation='copy'
    ctx.drawImage(output,0,0)
   }
  }
  if(!document.hidden&&Array.from(players.values()).some(item=>item.player))animation=requestAnimationFrame(tick)
 }
 function sync(){
  const groups=new Map(),roots=new Set()
  const top=Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.querySelector('.armoryStage')
  for(const el of document.querySelectorAll(selector)){
   const root=el.closest('dialog,.armoryStage')
   if(!root||root.hidden||root.closest('[hidden]')||root.matches('dialog:not([open])')||el.hidden)continue
   if(root.id==='comms'&&!!el.closest('.dramaStage')!==root.classList.contains('drama'))continue
   const src=source(el);if(!src)continue
   roots.add(root)
   if(!observed.has(el)){observer.observe(el);observed.add(el)}
   if(!enabled||document.hidden||!visible.has(el)||root!==top)continue
   if(!groups.has(src))groups.set(src,[])
   groups.get(src).push(el)
  }
  for(const root of roots)controls(root)
  document.querySelectorAll('.liveSwitch').forEach(btn=>{if(!roots.has(btn.closest('dialog,.armoryStage')))btn.remove()})
  for(const el of observed)if(!el.isConnected||!el.matches(selector)){
   observer.unobserve(el);observed.delete(el);visible.delete(el)
  }
  for(const [el] of frames)if(!groups.get(source(el))?.includes(el))dispose(el)
  for(const [src] of players)if(!groups.has(src))players.delete(src)
  for(const [src,nodes] of groups){
   const small=nodes.every(n=>n.clientWidth<180)
   const old=players.get(src)
   if(old&&old.small===small){old.nodes=nodes;continue}
   for(const el of nodes)dispose(el)
   const item={small,nodes,last:-100,hit:-10,target:0,offset:sequence++*.317}
   players.set(src,item)
   prepare(src,small).then(player=>{
    if(players.get(src)!==item)return
    if(!player){
     for(const el of item.nodes){
      const edit=el.closest('.teamDetail')?.querySelector('.livePreview')
      if(edit)edit.textContent='✦ 라이브 정밀 조정 · 위치 지정 필요'
     }
     return
    }
    item.player=player
    if(!animation)animation=requestAnimationFrame(tick)
   }).catch(err=>{if(players.get(src)===item&&item.nodes.some(el=>el.isConnected))console.warn('라이브 일러스트 준비 실패',err)})
  }
 }
 function schedule(){
  if(!pending)pending=requestAnimationFrame(()=>{pending=0;sync()})
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target)
  schedule()
 })
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden','data-preset','class']})
 document.addEventListener('visibilitychange',schedule)
 window.addEventListener('resize',schedule)
 function refresh(){players.clear();for(const [el] of frames)dispose(el);schedule()}
 window.addEventListener('storage',e=>{
  if(e.key===preference){enabled=e.newValue==='true';document.querySelectorAll('.liveSwitch').forEach(buttonState);schedule()}
  if(e.key?.startsWith('liveRig.'))refresh()
 })
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest(selector)
  if(!el)return
  const item=players.get(source(el))
  if(!item?.player)return
  const rect=el.getBoundingClientRect(),{width,height}=item.player.output
  const scale=Math.max(rect.width/width,rect.height/height)
  item.hit=performance.now()/1000+item.offset
  const {size,x,y}=item.player.pose||{size:100,x:0,y:0}
  const top=parseFloat(getComputedStyle(el.querySelector('.liveFrame')||el).objectPosition.split(' ')[1])||0
  const localY=(e.clientY-rect.top+(height*scale-rect.height)*top/100)/scale
  item.burst=[width/2+((e.clientX-rect.left-rect.width/2)/scale-width*x/100)*100/size,height/2+(localY-height*(.5+y/100))*100/size]
 })
 schedule()
 return {refresh}
})()
async function portraitDigest(file){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).join('-')
}
