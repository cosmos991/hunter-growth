'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),g=canvas.getContext('2d',{alpha:false})
const {sin,cos,PI}=Math,TAU=PI*2,clamp=x=>Math.max(0,Math.min(1,x))
let headLayer,shoulderLayer,hairLayer,art,t=0,hit=-10,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,side=0,target=0,raf,serial=0
const main=$('main'),picker=$('input')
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
async function use(file,remember=false){
 const request=++serial,img=new Image(),url=URL.createObjectURL(file)
 img.src=url
 try{await img.decode()}catch{
  if(request===serial)notice('이미지를 열 수 없어요. 다른 파일을 골라 주세요.')
  return
 }finally{URL.revokeObjectURL(url)}
 if(request!==serial)return
 if(Math.abs(img.naturalWidth/img.naturalHeight-832/1216)>.003){
  notice('원본과 비율이 달라요. 잘리지 않은 832 × 1216 그림을 선택해 주세요.')
  return
 }
 art=document.createElement('canvas');art.width=832;art.height=1216
 art.getContext('2d').drawImage(img,0,0,832,1216)
 hairLayer=cut(hair,7)
 shoulderLayer=cut(new Path2D('M177 474 Q210 366 310 405 L372 376 L556 348 Q626 360 643 488 L521 536 L325 569 L202 598Z'),13)
 headLayer=cut(face,7)
 $('#start').hidden=true
 main.classList.add('ready')
 $('#play').disabled=false
 $('#forget').hidden=false
 notice('화면을 터치해 보세요')
 frame()
 if(remember)try{await storeFile('write',file)}catch{notice('저장 공간이 부족해 이번에만 재생돼요.')}
}
$('#pick').onclick=$('#load').onclick=()=>picker.click()
picker.onchange=()=>{const f=picker.files[0];if(f)use(f,true);picker.value=''}
$('#forget').onclick=async()=>{
 try{await storeFile('delete');location.reload()}catch{notice('브라우저 저장소를 확인해 주세요.')}
}
function frame(){
 cancelAnimationFrame(raf)
 if(!art)return
 if(paused){g.drawImage(art,0,0);return}
 draw()
 if(!paused&&!document.hidden)raf=requestAnimationFrame(loop)
}
function loop(now){t+=last?Math.min(.05,(now-last)/1000):0;last=now;frame()}
function sync(){main.classList.toggle('still',paused);$('#play').textContent=paused?'움직임 보기':'원본 보기'}
function toggle(){paused=!paused;last=0;sync();frame()}
sync()
$('#play').onclick=toggle
document.onvisibilitychange=()=>{last=0;frame()}
canvas.onpointermove=e=>target=2*e.offsetX/canvas.clientWidth-1
canvas.onpointerleave=()=>target=0
let count=0
canvas.onclick=()=>{
 if(!art)return
 if(paused){toggle();return}
 hit=t
 $('p').textContent=['여명의 빛이여, 우리 앞을 밝혀 줘.','괜찮아. 내 뒤에 있어.','이번엔 네가 내 손을 잡아 줬네.'][count++%3]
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
function eyes(amount){
 if(amount<.015)return
 for(const right of [false,true]){
  g.save()
  g.translate(right?534:365,right?277:269)
  g.rotate(right?-.158:.119)
  if(right)g.scale(-1,1)
  // Draw the descending lid and curved lash separately, from the outer corner inward.
  const h=amount*20
  const skin=g.createLinearGradient(0,-10,0,24)
  skin.addColorStop(0,'#df98a1');skin.addColorStop(.5,'#ffced1');skin.addColorStop(1,'#ffe2e1')
  g.strokeStyle='#b7787c';g.lineWidth=.85
  g.beginPath();g.moveTo(5,-6);g.quadraticCurveTo(30,-14,58,3);g.stroke()
  g.fillStyle=skin;g.beginPath()
  g.moveTo(-2,-2);g.quadraticCurveTo(30,-19,62,6)
  g.quadraticCurveTo(35,-9+h*2.35,2,1+h*.55);g.closePath();g.fill()
  g.fillStyle='#421923';g.beginPath()
  g.moveTo(-8,-3+h*.49);g.quadraticCurveTo(33,-11+h*2.38,63,6+h*.4)
  g.quadraticCurveTo(36,1+h*2.06,5,6+h*.48);g.closePath();g.fill()
  g.strokeStyle='#361521';g.lineWidth=1.65
  for(let k=0;k<3;k++){
   g.beginPath();g.moveTo(5+k*4,1+h*.58+k*1.7)
   g.quadraticCurveTo(-2+k*4,1+h*.59,-7+k*3,-5+k*2+h*.53);g.stroke()
  }
  g.restore()
 }
}
const hair=new Path2D('M-8 235 Q67 249 108 327 Q220 350 291 178 L316 368 L220 428 L147 392 L98 380 L186 478 L164 548 L-7 570Z')
const face=new Path2D('M253 164 Q279 120 307 87 Q404 -15 507 43 Q573 80 598 227 L587 306 L519 344 L488 340 L432 388 L363 343 L301 284 L281 211Z')
function cut(shape,blur){
 const out=document.createElement('canvas')
 out.width=832;out.height=1216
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
 g.save();g.translate(179,744);g.scale(1,.79);g.rotate(age*.83)
 g.globalAlpha=fade;g.strokeStyle='#ffedac';g.shadowColor='#ffb32b';g.shadowBlur=13
 const r=122*(1-Math.exp(-4*age))
 for(const m of [1,.91,.67]){
  g.lineWidth=m===.91?6:1.6;g.setLineDash(m===.91?[1.4,8]:[])
  g.beginPath();g.arc(0,0,r*m,0,TAU);g.stroke()
 }
 for(let i=0;i<8;i++){
  g.rotate(PI/4);star(r,0,11,0);g.beginPath();g.moveTo(r*.85,0);g.lineTo(0,r*.85);g.stroke()
 }
 g.restore();glow(179,744,170,fade*.56);star(179,744,fade*48,age)
}
function draw(){
 const age=t-hit,react=Math.exp(-age*1.7)*sin(age*6)
 side+=(target-side)*.09
 const breath=sin(t*1.72),wind=sin(t*1.9)+.45*sin(t*3.2),tilt=.004*sin(t*1.12)+.009*side+.017*react
 const blink=center=>clamp(1.5-Math.abs(t%8-center)*11)
 const lid=Math.max(blink(1.7),blink(4.94),blink(5.25),clamp(1.7-Math.abs(age-.28)*7))
 g.save()
 g.drawImage(art,0,0)
 // A shoulder pivot, independent head rotation and delayed hair movement.
 layer(hairLayer,291,372,.015*wind+tilt*.24,0,-1.8*breath,1)
 g.save();g.translate(433,710);g.scale(1,1+.008*breath);g.translate(-433,-710)
 g.drawImage(shoulderLayer,0,0);g.restore()
 g.save();g.translate(428+side,381-1.8*breath+react*4);g.rotate(tilt);g.translate(-428,-381)
 g.drawImage(headLayer,0,0)
 eyes(lid)
 if(lid<.15)for(const [x,y] of [[391,282],[489,289]])glow(x+side*2,y,4,.64+.27*sin(t*2))
 glow(337,323,17,.22+.22*sin(t*3));star(337,323,4+2*sin(t*3),t)
 g.restore()
 for(const [x,y] of [[286,20],[238,100],[515,58],[337,518],[696,859]]){
  const s=(1+cos(t*2.3+x))*.5
  glow(x,y,33,.42*s);star(x,y,3+s*10,t*.36)
 }

 glow(664,982,118,.18+.12*sin(t*2.7))
 for(let i=0;i<39;i++){
  const x=416+356*sin(i*13.175)+18*cos(t+i),y=1220-(t*(20+i%8*4)+i*173)%1270
  const size=1.8+1.7*sin(i+t*1.65)
  glow(x,y,size*4,.45);star(x,y,size,i+t*.32)
 }
 magic(age);g.restore()
}
storeFile('read').then(file=>{if(file&&!serial)use(file)}).catch(()=>notice('저장소를 사용할 수 없어 선택한 그림은 이번에만 재생돼요.'))
// Game portraits may have been reduced in size. Only use one on explicit selection.
try{
 const read=k=>JSON.parse(localStorage.getItem(story==='original'?k:'story.'+story+'.'+k)||'{}')
 const portraits=read('riftPortraits'),owner=read('riftStory').career?.contacts?.find(c=>c.card===0)
 const src=portraits['ally:'+owner?.id]||portraits['card:0']
 if(typeof src==='string'&&src.startsWith('data:image/')){
  $('#gameArt').hidden=false
  $('#gameArt').onclick=async()=>use(await (await fetch(src)).blob(),true)
 }
}catch{}
