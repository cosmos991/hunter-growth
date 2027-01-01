'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),g=canvas.getContext('2d',{alpha:false})
const {sin,cos,PI}=Math,TAU=PI*2,clamp=x=>Math.max(0,Math.min(1,x))
let headLayer,shoulderLayer,hairLayer,art,t=0,hit=-10,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,side=0,target=0,raf,serial=0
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
let rig,initial,editing=false,key,drag=-1,active=-1,skinTone,burst=[0,0]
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
 try{rig=JSON.parse(localStorage.getItem(key))}catch{rig=null}
 rig=upgrade(rig||structuredClone(initial))
 menu.value=i<0?'':String(i)
 $('#start').hidden=true;main.classList.add('ready');$('#forget').hidden=i>=0||window!==parent||name!=='내 일러스트'
 $('strong').textContent=name
 t=0;hit=-10;side=target=0
 notice(rig.manual?'얼굴 미감지 · 정밀 조정이 필요해요':'터치해서 빛을 소환하세요')
 rebuild();fit()
 if(rig.manual)edit(true)
 else frame()
}
function metrics(){
 const [l,r,h,b]=rig.points,x=(l[0]+r[0])/2,y=(l[1]+r[1])/2,d=Math.max(4,Math.hypot(r[0]-l[0],r[1]-l[1]))
 return {x,y,d,h,b,angle:Math.atan2(r[1]-l[1],r[0]-l[0])}
}
let secondHair,chestMotion
function rebuild(){
 function oval(i){
  if(!rig.parts[i].on)return null
  const shape=new Path2D();shape.ellipse(...region(i),0,TAU)
  const out=cut(shape,Math.max(1,rig.unit*rig.parts[i].soft/100))
  if(i===2||i===4)isolateHair(out,rig.points[i],rig.unit)
  return out
 }
 chestMotion=chestPatch(art,region(7),rig.parts[7])
 headLayer=oval(5);shoulderLayer=oval(3);hairLayer=oval(2);secondHair=oval(4)
 refreshSkin()
}
function refreshSkin(){
 skinTone=[0,1].map(i=>rig.parts[i].tint||sampleSkin(i))
}
$('#pick').onclick=$('#load').onclick=()=>picker.click()
picker.onchange=()=>{const f=picker.files[0];if(f)use(f,true);picker.value=''}
$('#forget').onclick=async()=>{
 try{await storeFile('delete');location.reload()}catch{notice('브라우저 저장소를 확인해 주세요.')}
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
function glow(x,y,r,strength,color='#ffbf45'){
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(strength)
 const light=g.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,color);light.addColorStop(1,color+'00')
 g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
}
function star(x,y,r,angle){
 g.save();g.translate(x,y);g.rotate(angle);g.fillStyle='#fff8d8';g.beginPath()
 for(let i=0;i<8;i++){
  const d=i%2?r*.17:r;g.lineTo(d*cos(i*PI/4),d*sin(i*PI/4))
 }
 g.fill();g.restore()
}
function cut(shape,blur){
 const out=document.createElement('canvas')
 out.width=art.width;out.height=art.height
 const ctx=out.getContext('2d')
 ctx.filter='blur('+blur+'px)';ctx.fill(shape)
 ctx.filter='none';ctx.globalCompositeOperation='source-in';ctx.drawImage(art,0,0)
 return out
}
function layer(image,cx,cy,angle,x,y,scale){
 g.save();g.translate(cx+x,cy+y);g.rotate(angle);g.scale(scale,scale);g.translate(-cx,-cy)
 g.drawImage(image,0,0);g.restore()
}
function magic(age){
 const fade=clamp(age*4)*clamp((2.65-age)*1.45)
 if(!fade)return
 g.save();g.translate(0,0);g.scale(1,.79);g.rotate(age*.83)
 g.globalAlpha=fade;g.strokeStyle='#ffedac';g.shadowColor='#ffb32b';g.shadowBlur=13
 const r=122*(1-Math.exp(-4*age))
 for(const m of [1,.91,.67]){
  g.lineWidth=m===.91?6:1.6;g.setLineDash(m===.91?[1.4,8]:[])
  g.beginPath();g.arc(0,0,r*m,0,TAU);g.stroke()
 }
 for(let i=0;i<8;i++){
  g.rotate(PI/4);star(r,0,11,0);g.beginPath();g.moveTo(r*.85,0);g.lineTo(0,r*.85);g.stroke()
 }
 g.restore();glow(0,0,170,fade*.56);star(0,0,fade*48,age)
}
function draw(){
 const {x,y}=metrics(),d=rig.unit,age=t-hit,react=Math.exp(-age*1.7)*sin(age*6)
 g.drawImage(art,0,0)
 if(editing&&!testing){guides();return}
 if(!editing&&(paused||rig.manual))return
 const p=rig.parts,fx=p[6],head=p[5],body=p[3]
 side+=(target-side)*.09
 const breath=body.on?sin(t*1.72*body.speed/100)*body.strength/100:0
 if(chestMotion)chestMotion(g,chestPhase(t,p[7],body))
 const tilt=(.005*sin(t*1.12*head.speed/100)+.009*side*fx.follow/100+.017*react)*head.strength/100
 const blink=blinkPhase((t%fx.interval-fx.interval/2)*1000/fx.duration+.4)
 const lid=Math.max(blink,blinkPhase((age-.1)/.46))
 for(const i of [2,4]){
  if(!p[i].on)continue
  const phase=t*p[i].speed/100+(i===4?1.65:0)
  const wind=sin(phase*1.9)+.45*sin(phase*3.2)
  layer(i===2?hairLayer:secondHair,x,y,(.016*wind+tilt*.2)*p[i].strength/100,0,-d*.014*breath*p[i].strength/100,1)
 }
 if(body.on)layer(shoulderLayer,...rig.points[3],0,0,-d*.022*breath,1)
 g.save()
 if(head.on){
  const [cx,cy]=rig.points[5],pivot=cy+1.4*d
  g.translate(cx+side*d*.014*fx.follow/100*head.strength/100,pivot+d*(-.02*breath+.043*react)*head.strength/100)
  g.rotate(tilt);g.translate(-cx,-pivot)
  g.drawImage(headLayer,0,0)
 }
 eyes(lid)
 g.restore()
 const w=canvas.width,H=canvas.height
 for(let i=0;i<fx.particles;i++){
  const a=w*(.5+.43*sin(i*13.175)+.02*cos(t+i)),v=H*(1-(t*(.016+i%8*.002)+i*.143)%1)
  const size=(1.9+1.7*sin(i+t*1.65))*w/832
  glow(a,v,size*4,.42);star(a,v,size,i+t*.32)
 }
 if(fx.magic){g.save();g.translate(...burst);g.scale(w/832,w/832);magic(age);g.restore()}
}
function startViewer(){
if(window===parent){
 storeFile('read').then(file=>{if(file&&!serial){fileOption();use(file)}}).catch(()=>notice('저장소를 사용할 수 없어 이번에만 재생돼요.'))
}else{
 window.addEventListener('message',async e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='portrait')return
  const {src,name,preset}=e.data
  if(typeof src==='string'&&src.startsWith('data:image/'))use(await(await fetch(src)).blob(),false,name)
  else if(names[preset])builtin(preset)
 })
}

}
// Keep only colours close to the selected strand, feathering fine edges and highlights.
function isolateHair(layer,[u,v],d){
 const ctx=layer.getContext('2d'),x=Math.max(0,Math.floor(u-d*1.6)),y=Math.max(0,Math.floor(v-d*1.6))
 const w=Math.min(layer.width-x,Math.ceil(d*3.2)),h=Math.min(layer.height-y,Math.ceil(d*3.2))
 if(w<2||h<2)return
 const data=ctx.getImageData(x,y,w,h),a=data.data
 const k=(Math.min(w-1,Math.floor(u-x))+Math.min(h-1,Math.floor(v-y))*w)*4
 for(let i=0;i<a.length;i+=4){
  const distance=Math.abs(a[i]-a[k])+Math.abs(a[i+1]-a[k+1])+Math.abs(a[i+2]-a[k+2])
  a[i+3]*=clamp((310-distance)/154)
 }
 ctx.putImageData(data,x,y)
}
function fileOption(){
 if(!menu.querySelector('[value=file]'))menu.add(new Option('내 그림','file'))
}
