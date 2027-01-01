// Cache the displacement field inside the rotated ribcage ellipse. The rim stays fixed.
function chestPatch(art,region,part){
 if(!part.on)return null
 const [x,y,rx,ry,angle]=region,c=Math.cos(angle),s=Math.sin(angle)
 const dx=Math.hypot(rx*c,ry*s),dy=Math.hypot(rx*s,ry*c)
 const left=Math.max(0,Math.floor(x-dx)),top=Math.max(0,Math.floor(y-dy))
 const w=Math.min(art.width,Math.ceil(x+dx))-left,h=Math.min(art.height,Math.ceil(y+dy))-top
 if(w<2||h<2)return null
 const image=art.getContext('2d').getImageData(left,top,w,h)
 const src=image.data.slice(),dst=image.data
 const field=new Float32Array(w*h*2)
 const lift=ry*.041*part.strength/100,expand=part.expand*.00033
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=left+i-x,b=top+j-y,u=c*a+s*b,v=c*b-s*a
  const radius=(u/rx)**2+(v/ry)**2
  if(radius>=1)continue
  const falloff=(1-radius)**(1.1+part.soft*.025)
  const k=2*(j*w+i)
  field[k]=(-c*u*expand-s*lift)*falloff
  field[k+1]=(-s*u*expand+c*lift)*falloff
 }
 return (ctx,phase)=>{
  if(Math.abs(phase)<.001)return
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=2){
   if(!field[k]&&!field[k+1])continue
   const a=Math.max(0,Math.min(w-1.001,i+field[k]*phase))
   const b=Math.max(0,Math.min(h-1.001,j+field[k+1]*phase))
   const u=a|0,v=b|0,fx=a-u,fy=b-v
   let q=(v*w+u)*4
   for(let ch=0;ch<3;ch++,q++){
    const row=q+w*4
    dst[k*2+ch]=(src[q]*(1-fx)+src[q+4]*fx)*(1-fy)+(src[row]*(1-fx)+src[row+4]*fx)*fy
   }
  }
  ctx.putImageData(image,left,top)
 }
}
function chestPhase(time,part,shoulders){
 const speed=part.sync?shoulders.speed:part.speed
 const a=(time-part.delay/1000)*1.72*speed/100
 return Math.sin(a)*.92+.08*Math.sin(2*a)
}
