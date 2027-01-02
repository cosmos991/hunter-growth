// Cache the original pixels and an elliptical falloff. Sample each strand
// once at its displaced coordinates, including alpha along its silhouette.
function hairPatch(art,rig){
 const zones=[2,4].filter(i=>rig.parts[i].on).map(i=>{
  const [cx,cy,rx,ry,a]=region(i,rig),c=cos(a),s=sin(a)
  const dx=Math.hypot(rx*c,ry*s),dy=Math.hypot(rx*s,ry*c)
  return {cx,cy,rx,ry,c,s,dx,dy,i,part:rig.parts[i]}
 })
 if(!zones.length)return null
 const x=Math.max(0,Math.floor(Math.min(...zones.map(z=>z.cx-z.dx))))
 const y=Math.max(0,Math.floor(Math.min(...zones.map(z=>z.cy-z.dy))))
 const w=Math.min(art.width,Math.ceil(Math.max(...zones.map(z=>z.cx+z.dx))))-x
 const h=Math.min(art.height,Math.ceil(Math.max(...zones.map(z=>z.cy+z.dy))))-y
 if(w<2||h<2)return null
 const frame=art.getContext('2d').getImageData(x,y,w,h),pixels=frame.data,source=pixels.slice()
 // Both regions share one patch so their bounding boxes never erase one another.
 const weights=new Float32Array(w*h),owner=new Uint8Array(w*h),active=[]
 zones.forEach(({cx,cy,rx,ry,c,s,part},index)=>{
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i+x-cx,v=j+y-cy,l=(u*c+v*s)/rx,t=(v*c-u*s)/ry
   const f=1-l*l-t*t
   if(f<=0)continue
   const k=j*w+i,weight=Math.pow(f,1+part.soft/80)*clamp(.76+t*.6)
   if(weight<=weights[k])continue
   if(!weights[k])active.push(k)
   weights[k]=weight
   owner[k]=index
  }
 })
 return (ctx,time,tilt)=>{
  const shifts=zones.map(({i,part,rx})=>{
   const phase=time*part.speed/100+(i===4?1.65:0)
   const wind=sin(phase*1.9)+.45*sin(phase*3.2)+tilt*4
   return Math.min(rx*.24,rig.unit*.075)*wind*part.strength/100
  })
  for(const k of active){
   const col=k%w,pos=Math.max(0,Math.min(w-1,col-shifts[owner[k]]*weights[k]))
   const left=Math.floor(pos),a=(k-col+left)*4,b=left===w-1?a:a+4
   const t=pos-left,p=k*4,wa=(1-t)*source[a+3],wb=t*source[b+3],alpha=wa+wb
   pixels[p+3]=alpha
   if(alpha)for(let n=0;n<3;n++)pixels[p+n]=(source[a+n]*wa+source[b+n]*wb)/alpha
   else pixels[p]=pixels[p+1]=pixels[p+2]=0
  }
  ctx.putImageData(frame,x,y)
 }
}
function portraitMetrics(rig){
 const [l,r,h,b]=rig.points,x=(l[0]+r[0])/2,y=(l[1]+r[1])/2,d=Math.max(4,Math.hypot(r[0]-l[0],r[1]-l[1]))
 return {x,y,d,h,b,angle:Math.atan2(r[1]-l[1],r[0]-l[0])}
}
function createPortrait(canvas,art,rig){
 const g=canvas.getContext('2d')
 let side=0,headLayer,hairLayer,shoulderLayer,skinTone
 let chestMotion
function rebuild(){
 function oval(i){
  if(!rig.parts[i].on)return null
  const shape=new Path2D();shape.ellipse(...region(i,rig),0,TAU)
  const out=cut(shape,Math.max(1,rig.unit*rig.parts[i].soft/100))
  return out
 }
 chestMotion=chestPatch(art,region(7,rig),rig.parts[7])
 headLayer=oval(5);shoulderLayer=oval(3);hairLayer=hairPatch(art,rig)
 refreshSkin()
}
function refreshSkin(){
 skinTone=[0,1].map(i=>rig.parts[i].tint||sampleSkin(i,art,rig))
}
function eyes(amount){
 if(amount<.005)return
 for(let i=0;i<2;i++){
  const p=rig.parts[i]
  if(!p.on)continue
  const s=rig.unit*p.width/6200
  g.save();g.imageSmoothingQuality="high";g.translate(...rig.points[i]);g.rotate(p.angle*PI/180);g.scale(i?-s:s,s*p.height/100)
  g.drawImage(eyelid(amount,p,skinTone[i]),-42,-29,84,56)
  g.restore()
 }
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
function draw(t,hit=-10,target=0,burst=[0,0]){
 const {x,y}=portraitMetrics(rig),d=rig.unit,age=t-hit,react=Math.exp(-age*1.7)*sin(age*6)
 g.clearRect(0,0,canvas.width,canvas.height)
 g.drawImage(art,0,0)
 const p=rig.parts,fx=p[6],head=p[5],body=p[3]
 side+=(target-side)*.09
 const breath=body.on?sin(t*1.72*body.speed/100)*body.strength/100:0
 const tilt=(.005*sin(t*1.12*head.speed/100)+.009*side*fx.follow/100+.017*react)*head.strength/100
 const blink=blinkPhase((t%fx.interval-fx.interval/2)*1000/fx.duration+.4)
 const lid=Math.max(blink,blinkPhase((age-.1)/.46))
 hairLayer?.(g,t,tilt)
 if(chestMotion)chestMotion(g,chestPhase(t,p[7],body))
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
 return {draw,rebuild,refreshSkin,eyes}
}
