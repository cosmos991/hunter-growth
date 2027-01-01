// Drawing and persistence happen before the cinematic. The animation never rolls gameplay RNG.
function playRecruitment(batch,done,replay=false){
 if(calm.matches&&!replay)return done()
 const scene=document.createElement('dialog')
 scene.id='recruitFilm'
 scene.setAttribute('aria-label','동료 소환')
 scene.innerHTML=`<canvas></canvas><div class="filmTitle">G A T E　 /　 ${String(batch.length).padStart(2,'0')}<h2>차원문 개방</h2></div>
 <div class="filmCard" aria-live="polite"></div><button class="filmSkip">건너뛰기　»</button><button class="filmNext" hidden></button>`
 document.body.append(scene)
 const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d')
 if(!ctx){scene.remove();return done()}
 const title=scene.querySelector('.filmTitle'),next=scene.querySelector('.filmNext'),frame=scene.querySelector('.filmCard')
 let raf,timer,index=-1,finished=false
 function finish(){
  if(finished)return
  finished=true
  cancelAnimationFrame(raf)
  clearTimeout(timer)
  scene.close();scene.remove()
  done()
 }
 function reveal(){
  clearTimeout(timer)
  if(++index===batch.length)return finish()
  const {index:i,fresh,stars}=batch[index]
  title.hidden=canvas.hidden=true
  frame.innerHTML=spotlight(i,fresh?'신규 영입':'돌파 ★'+stars)
  next.hidden=false
  next.textContent=(index+1)+' / '+batch.length+'　'+(index+1===batch.length?'결과 보기':'다음 동료　›')
  timer=setTimeout(reveal,candidates[i].rarity==='SSR'?2600:1550)
 }
 scene.oncancel=e=>{e.preventDefault();finish()}
 scene.querySelector('.filmSkip').onclick=finish
 next.onclick=reveal
 frame.onclick=()=>{if(index>=0)reveal()}
 scene.showModal()
 const tiers=batch.map(r=>candidates[r.index].rarity)
 const tint=tiers.includes('SSR')?39:tiers.includes('SR')?274:201
 const start=performance.now(),tau=2*Math.PI
 const limit=x=>Math.max(0,Math.min(1,x))
 const ease=x=>1-(1-limit(x))**3
 const stars=Array.from({length:230},(_,i)=>[i*2.39996,(i*31%233)/233,(i*79%211)/211])
 function paint(now){
  const t=(now-start)/1000
  if(t>3.1){reveal();return}
  const W=scene.clientWidth,H=scene.clientHeight,d=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){
   canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
  }
  ctx.setTransform(d,0,0,d,0,0)
  ctx.clearRect(0,0,W,H)
  ctx.translate(W*.5,H*.445)
  const r=Math.min(W*.335,H*.22),launch=limit((t-2.14)/.96)**3
  const hue=207+(tint-207)*ease((t-1.02)*1.7)
  const color=(light,alpha=1)=>`hsla(${hue},100%,${light}%,${alpha})`
  function glow(radius,intensity){
   const g=ctx.createRadialGradient(0,0,0,0,0,radius)
   g.addColorStop(0,color(88,intensity));g.addColorStop(.35,color(53,intensity*.66));g.addColorStop(1,color(47,0))
   ctx.fillStyle=g;ctx.fillRect(-radius,-radius,radius*2,radius*2)
  }
  ctx.globalCompositeOperation='lighter'
  glow(r*2.2,.2)
  for(const [a,z,b] of stars){
   const depth=1-((z+t*.17+launch*.64)%1)
   const dist=r*(.12+b*.65)/(depth+.025)
   const angle=a+t*.19
   const x=Math.cos(angle),y=Math.sin(angle)
   ctx.lineWidth=.4+b*1.35;ctx.strokeStyle=color(82,.26+b*.62)
   ctx.beginPath();ctx.moveTo(x*dist,y*dist);ctx.lineTo(x*dist*(1.012+launch),y*dist*(1.012+launch));ctx.stroke()
  }
  ctx.save()
  const size=.03+ease(t*.92)+launch*5
  ctx.scale(size,size)
  ctx.strokeStyle=color(69,.85)
  ctx.shadowColor=color(55);ctx.shadowBlur=7
  for(let j=0;j<5;j++){
   const radius=r*[.6,.68,.9,1,1.12][j]
   ctx.save();ctx.rotate((j%2?1:-1)*(t*.32+j*.7+launch))
   ctx.lineWidth=j===3?2:1
   ctx.beginPath()
   for(let a=0;a<8;a++)ctx.arc(0,0,radius,a*tau/8+.035,(a+1)*tau/8-.035)
   ctx.stroke()
   ctx.beginPath()
   for(let n=0;n<64;n++){
    ctx.rotate(tau/64)
    if(j===2&&n%8===0){
     ctx.moveTo(radius,0);ctx.lineTo(0,radius);ctx.lineTo(-radius,0);ctx.lineTo(0,-radius);ctx.closePath()
    }else if(j===3){
     ctx.moveTo(radius,0);ctx.lineTo(radius+(n%4?4:12),0)
    }else if(j===4&&n%8===0){
     ctx.moveTo(radius+11,0);ctx.lineTo(radius,4);ctx.lineTo(radius-11,0);ctx.lineTo(radius,-4);ctx.closePath()
    }
   }
   ctx.stroke();ctx.restore()
  }
  ctx.shadowBlur=0
  const width=(.025+.42*ease((t-1.2)*1.55))*r
  ctx.save();ctx.scale(width/r,1);glow(r,.92);ctx.restore()
  ctx.strokeStyle=color(91)
  ctx.lineWidth=2
  ctx.beginPath();ctx.moveTo(0,-r*.92)
  ctx.bezierCurveTo(width,-r*.25,width,r*.25,0,r*.92)
  ctx.bezierCurveTo(-width,r*.25,-width,-r*.25,0,-r*.92);ctx.stroke()
  ctx.restore()
  if(t>1.6)glow(r*(.4+launch*6),.5+launch*.5)
  if(t>2.76){ctx.fillStyle=color(95,limit((t-2.76)/.34));ctx.fillRect(-W,-H,W*2,H*2)}
  raf=requestAnimationFrame(paint)
 }
 raf=requestAnimationFrame(paint)
}
