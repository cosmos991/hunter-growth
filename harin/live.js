'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),g=canvas.getContext('2d',{alpha:true})
const {sin,cos,PI}=Math,TAU=PI*2,clamp=x=>Math.max(0,Math.min(1,x))
let renderer,art,t=0,hit=-10,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,target=0,raf,serial=0
const main=$('main'),picker=$('input[type=file]')
let story='original'
try{story=JSON.parse(localStorage.riftLibrary||'{}').active||story}catch{}
function storeFile(mode,file){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('harin-original',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('files')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('files',mode==='read'?'readonly':'readwrite')
   const files=tx.objectStore('files')
   const op=mode==='read'?files.get(story):mode==='delete'?files.delete(story):files.put(file,story)
   tx.oncomplete=()=>{db.close();resolve(op.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function notice(text){$('#message').textContent=$('#source').textContent=text}
let rig,initial,editing=false,key,drag=-1,active=-1,burst=[0,0]
const menu=$('select')
menu.add(new Option('동료 보기',''))
names.forEach((name,i)=>menu.add(new Option(name,i)))
menu.onchange=()=>{if(menu.value==='')return;if(menu.value==='file')return storeFile('read').then(f=>f&&use(f));builtin(Number(menu.value))}
$('#demo').onclick=()=>builtin(0)
function fit(){
 const box=$('section'),s=Math.min(box.clientWidth/canvas.width,box.clientHeight/canvas.height)
 canvas.style.width=Math.floor(canvas.width*s)+'px';canvas.style.height=Math.floor(canvas.height*s)+'px'
}
new ResizeObserver(fit).observe($('section'))
async function builtin(i){
 const n=i<9?3:2,img=new Image(),request=++serial
 img.src='../'+['radiant','ember','dawn','founders'][Math.floor(i/3)]+'.png'
 try{await img.decode()}catch{return notice('그림을 불러오지 못했어요.')}
 if(request!==serial)return
 const c=document.createElement('canvas');c.width=512;c.height=1024
 c.getContext('2d').drawImage(img,(i<9?i%3:i-9)*img.width/n,0,img.width/n,img.height,0,0,512,1024)
 prepare(c,i,names[i],'base'+i)
}
async function use(file,remember=false,name='내 일러스트'){
 const request=++serial,img=new Image(),url=URL.createObjectURL(file)
 img.src=url
 try{await img.decode()}catch{
  if(request===serial)notice('이미지를 열 수 없어요. 다른 파일을 골라 주세요.')
  return
 }finally{URL.revokeObjectURL(url)}
 if(request!==serial)return
 const c=document.createElement('canvas'),s=Math.min(1,1024/img.width,1536/img.height)
 c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s))
 c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).join('-')
 if(request!==serial)return
 prepare(c,-1,name,id)
 if(remember&&window===parent)try{await storeFile('write',file);fileOption()}catch{notice('저장 공간이 부족해 이번에만 재생돼요.')}
}
function prepare(c,i,name,id){
 art=c;active=i;key='liveRig.'+story+'.'+id
 canvas.width=c.width;canvas.height=c.height
 initial=estimate(c,i)
 rig=storedRig(story,id,c.width,c.height)
 rig=upgradeRig(rig||structuredClone(initial),canvas)
 menu.value=i<0?'':String(i)
 $('#start').hidden=true;main.classList.add('ready');$('#forget').hidden=i>=0||window!==parent||name!=='내 일러스트'
 $('strong').textContent=name
 t=0;hit=-10;target=0
 notice(rig.manual?'얼굴 미감지 · 정밀 조정이 필요해요':'터치해서 빛을 소환하세요')
 rebuild();fit()
 if(rig.manual)edit(true)
 else frame()
}
$('#pick').onclick=$('#load').onclick=()=>picker.click()
picker.onchange=()=>{const f=picker.files[0];if(f)use(f,true);picker.value=''}
$('#forget').onclick=async()=>{
 try{await storeFile('delete');location.reload()}catch{notice('브라우저 저장소를 확인해 주세요.')}
}
function metrics(){return portraitMetrics(rig)}
function rebuild(){
 renderer=createPortrait(canvas,art,rig)
 renderer.rebuild()
}
function refreshSkin(){
 renderer=createPortrait(canvas,art,rig)
 renderer.refreshSkin()
}
function eyes(amount){renderer.eyes(amount)}
function draw(){
 if(editing&&!testing||!editing&&(paused||rig.manual))g.clearRect(0,0,canvas.width,canvas.height)
 if(editing&&!testing){g.drawImage(art,0,0);guides();return}
 if(!editing&&(paused||rig.manual)){g.drawImage(art,0,0);return}
 renderer.draw(t,hit,target,burst)
}
function frame(){
 cancelAnimationFrame(raf)
 if(!art)return
 draw()
 if((editing?testing:!paused&&!rig.manual)&&!document.hidden)raf=requestAnimationFrame(loop)
}
function loop(now){t+=last?Math.min(.05,(now-last)/1000)*(editing?previewRate:1):0;last=now;frame()}
function sync(){main.classList.toggle('still',paused);$('#play').textContent=paused?'움직임 보기':'원본 보기'}
function toggle(){paused=!paused;last=0;sync();frame()}
sync()
$('#play').onclick=toggle
document.onvisibilitychange=()=>{last=0;frame()}

canvas.onpointerleave=()=>target=0
canvas.onclick=e=>{
 if(!art||editing&&!testing)return
 if(paused&&!editing){toggle();return}
 burst=coords(e);hit=t
}
function startViewer(){
if(window===parent){
 storeFile('read').then(file=>{if(file&&!serial){fileOption();use(file)}}).catch(()=>notice('저장소를 사용할 수 없어 이번에만 재생돼요.'))
}else{
 window.addEventListener('message',async e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='portrait')return
  const {src,name,preset,background}=e.data
  if(background?.startsWith('blob:'+location.origin+'/'))canvas.style.background='url("'+background+'") center/cover'
  if(typeof src==='string'&&(src.startsWith('blob:'+location.origin+'/')||src.startsWith('data:image/')))use(await(await fetch(src)).blob(),false,name)
  else if(names[preset])builtin(preset)
 })
}

}
function fileOption(){
 if(!menu.querySelector('[value=file]'))menu.add(new Option('내 그림','file'))
}
