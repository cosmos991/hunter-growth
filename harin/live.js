'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),g=canvas.getContext('2d',{alpha:false})
const {sin,cos,PI}=Math,TAU=PI*2,clamp=x=>Math.max(0,Math.min(1,x))
let headLayer,shoulderLayer,hairLayer,art,custom,t=0,hit=-10,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,side=0,target=0,raf,serial=0
function saved(){
 try{
  const id=JSON.parse(localStorage.riftLibrary||'{}').active
  const read=k=>JSON.parse(localStorage.getItem(!id||id==='original'?k:'story.'+id+'.'+k)||'{}')
  const portraits=read('riftPortraits'),owner=read('riftStory').career?.contacts?.find(c=>c.card===0)
  const src=portraits['ally:'+owner?.id]||portraits['card:0']
  if(typeof src==='string'&&src.startsWith('data:image/'))return src
 }catch{}
}
async function use(src,label){
 const request=++serial,img=new Image()
 img.src=src
 try{await img.decode()}catch{
  if(request!==serial)return
  if(!art&&src!=='harin.png')return demo()
  $('#source').textContent='이미지를 열 수 없어요. 다른 파일을 골라 주세요.'
  return
 }
 if(request!==serial)return
 art=document.createElement('canvas');art.width=832;art.height=1216
 art.getContext('2d').drawImage(img,0,0,832,1216)
 hairLayer=cut(hair,10)
 shoulderLayer=cut(new Path2D('M218 407 L310 316 L555 344 L661 482 L618 583 L404 600 L183 513Z'),15)
 headLayer=cut(face,8)
 custom=src!=='harin.png'
 $('#switch').hidden=!custom
 $('#source').textContent=label+'　·　화면을 터치해 보세요'
 frame()
}
function demo(){use('harin.png','시안 일러스트')}
$('#switch').onclick=demo
$('#load').onclick=()=>$('input').click()
$('input').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 const url=URL.createObjectURL(f)
 try{await use(url,'선택한 그림')}finally{URL.revokeObjectURL(url);e.target.value=''}
}
function frame(){
 cancelAnimationFrame(raf)
 if(!art)return
 draw()
 if(!paused&&!document.hidden)raf=requestAnimationFrame(loop)
}
function loop(now){t+=last?Math.min(.05,(now-last)/1000):0;last=now;frame()}
function toggle(){paused=!paused;last=0;$('#play').textContent=paused?'재생':'멈춤';frame()}
$('#play').textContent=paused?'재생':'멈춤'
$('#play').onclick=toggle
document.onvisibilitychange=()=>{last=0;frame()}
canvas.onpointermove=e=>target=2*e.offsetX/canvas.clientWidth-1
canvas.onpointerleave=()=>target=0
let count=0
canvas.onclick=()=>{
 if(paused)toggle()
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
  g.translate(right?532:364,right?276:268)
  g.rotate(right?-.13:.122)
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
const hair=new Path2D('M-25 216 Q75 221 88 300 Q211 377 293 147 L323 376 Q232 357 174 425 L200 574 L-25 595Z')
const face=new Path2D('M231 134 Q289 -6 402 24 Q530 31 586 184 L584 247 Q551 327 497 342 L488 363 L438 410 L367 391 L268 347 L212 280Z')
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
 const breath=sin(t*1.72),wind=sin(t*1.9)+.45*sin(t*3.2),tilt=.008*sin(t*1.12)+.021*side+.046*react
 const blink=center=>clamp(1.5-Math.abs(t%8-center)*11)
 const lid=Math.max(blink(1.7),blink(4.94),blink(5.25),clamp(1.7-Math.abs(age-.28)*7))
 g.save();g.translate(416,608);g.scale(1.015,1.015);g.translate(-416+side*3,-608)
 g.drawImage(art,0,0)
 // A shoulder pivot, independent head rotation and delayed hair movement.
 layer(hairLayer,291,372,.029*wind+tilt*.5,0,-3*breath,1.018)
 g.save();g.translate(433,710);g.scale(1,1+.012*breath);g.translate(-433,-710)
 g.drawImage(shoulderLayer,0,0);g.restore()
 g.save();g.translate(428+side*3,381-3.6*breath+react*10);g.rotate(tilt);g.scale(1.013,1.013);g.translate(-428,-381)
 g.drawImage(headLayer,0,0)
 eyes(lid)
 if(lid<.15)for(const [x,y] of [[392,280],[493,286]])glow(x+side*2,y,4,.64+.27*sin(t*2))
 glow(332,325,17,.22+.22*sin(t*3));star(332,325,4+2*sin(t*3),t)
 g.restore()
 for(let i=0;i<4;i++){
  const y=318+i*16
  g.beginPath();g.moveTo(257,y-66)
  g.bezierCurveTo(142,y+130+20*sin(t*2+i*.3),91,y-112+wind*25,-18,y-66+wind*24)
  g.lineWidth=i%2?1:1.9;g.strokeStyle=i%2?'#ffddab9c':'#fff5cd88';g.stroke()
 }
 for(const [x,y] of [[289,22],[186,102],[512,54],[343,499],[705,912]]){
  const s=(1+cos(t*2.3+x))*.5
  glow(x,y,33,.42*s);star(x,y,3+s*10,t*.36)
 }
 if(!custom)glow(542,546,45,.27+.14*breath,'#3feaff')
 glow(664,982,118,.18+.12*sin(t*2.7))
 for(let i=0;i<39;i++){
  const x=416+356*sin(i*13.175)+18*cos(t+i),y=1220-(t*(20+i%8*4)+i*173)%1270
  const size=1.8+1.7*sin(i+t*1.65)
  glow(x,y,size*4,.45);star(x,y,size,i+t*.32)
 }
 magic(age);g.restore()
}
const prior=saved()
if(prior)use(prior,'저장한 백하린 초상화')
else demo()
