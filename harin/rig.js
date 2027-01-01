const eyelidDefaults={weight:100,lashes:100,shadow:100,fold:65}
function chestDefaults(r,canvas){
 const [x,y]=r.points[3]
 return {on:false,center:[x,Math.min(canvas.height-1,y+r.unit*1.38)],angle:0,width:163,height:125,strength:300,expand:260,sync:true,speed:100,delay:220,soft:32}
}
function anchor(i,rig){
 return i===7?rig.parts[7].center:rig.points[i]
}
function upgradeRig(r,canvas){
 if(r.parts){
  r.parts[7]??=chestDefaults(r,canvas)
  for(let i=0;i<2;i++)r.parts[i]={...eyelidDefaults,...r.parts[i]}
  return r
 }
 const [l,q,h]=r.points,dx=q[0]-l[0],dy=q[1]-l[1],d=Math.max(4,Math.hypot(dx,dy))
 const x=(l[0]+q[0])/2,y=(l[1]+q[1])/2,a=Math.round(Math.atan2(dy,dx)*180/PI)
 const limit=(v,n)=>clamp(v/n)*(n-1)
 r.points.push([limit(2*x-h[0],canvas.width),h[1]],[limit(x+sin(a*PI/180)*d*.42,canvas.width),limit(y-d*.4,canvas.height)])
 const eye=on=>({...eyelidDefaults,on,width:r.width,height:100,angle:a,ink:'#421923',tint:'',curve:100})
 const motion=(width,height,angle,speed=100)=>({on:true,width,height,angle,strength:100,speed,soft:11})
 const direction=Math.round(-Math.atan2(h[0]-x,h[1]-y)*180/PI)
 r.parts=[eye(r.blink||r.manual),eye((r.blink||r.manual)&&!r.wink),motion(72,118,direction),motion(215,83,0),{...motion(72,118,-direction,88),on:false},motion(133,159,a),{interval:3.4,duration:270,particles:24,magic:true,follow:100}]
 r.unit=d
 r.parts[7]=chestDefaults(r,canvas)
 return r
}
function region(i,rig){
 const {width,height,angle}=rig.parts[i],d=rig.unit
 return [...anchor(i,rig),d*width/(i<2?200:100),i<2?d*width*height/44000:d*height/100,angle*PI/180]
}

 function scaleRig(rig,sx,sy){
  for(const point of rig.points){point[0]*=sx;point[1]*=sy}
  if(rig.unit)rig.unit*=sx
  const center=rig.parts?.[7]?.center
  if(center){center[0]*=sx;center[1]*=sy}
 }

function storedRig(story,id,width,height){
 try{
  const prefix='liveRig.'+story+'.'
  const direct=JSON.parse(localStorage.getItem(prefix+id))
  if(direct)return direct
  const link=JSON.parse(localStorage.getItem('liveOriginal.'+story+'.'+id))
  if(!link)return null
  const saved=JSON.parse(localStorage.getItem(prefix+link.id))
  if(saved)scaleRig(saved,width/link.width,height/link.height)
  return saved
 }catch{return null}
}
