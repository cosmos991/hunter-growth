// Evaluate the 24x24 anime LBP cascade on a grayscale image pyramid.
function locate(image){
 const w=image.width,h=image.height,buf=trackingCanvas(),ctx=buf.getContext('2d',{willReadFrequently:true})
 const hits=[]
 for(let size=Math.max(36,Math.min(w,h)*.185);size<Math.min(w,h)*1.01;size*=1.095){
  const s=size/24,W=buf.width=Math.round(w/s),H=buf.height=Math.round(h/s),stride=W+1
  ctx.drawImage(image,0,0,W,H)
  const rgba=ctx.getImageData(0,0,W,H).data,I=new Int32Array(stride*(H+1))
  for(let y=0;y<H;y++){
   let row=0
   for(let x=0;x<W;x++){
    const p=(x+y*W)*4,k=(y+1)*stride+x+1
    row+=Math.round(.299*rgba[p]+.587*rgba[p+1]+.114*rgba[p+2])
    I[k]=I[k-stride]+row
   }
  }
  function lbp(at,f){
   const a=at+f[0]+stride*f[1],u=f[2],v=f[3]*stride
   const area=i=>I[i]-I[i+u]-I[i+v]+I[i+u+v]
   const b=a+u+v,m=area(b)
   return (area(a)>=m)<<7|(area(a+u)>=m)<<6|(area(a+2*u)>=m)<<5|(area(b+u)>=m)<<4|
    (area(b+v+u)>=m)<<3|(area(b+v)>=m)<<2|(area(b+v-u)>=m)<<1|(area(b-u)>=m)
  }
  for(let y=0;y<=H-24;y++)scan:for(let x=0;x<=W-24;x++){
   for(const stage of animeStages){
    let score=0
    for(let j=1;j<stage.length;j++){
     const f=stage[j],code=lbp(y*stride+x,f)
     score+=f[4+(code>>5)]&(1<<(code&31))?f[12]:f[13]
    }
    if(score<stage[0])continue scan
   }
   hits.push([(x+12)*s,(y+12)*s,size])
  }
 }
 let best=[]
 for(const [x,y,r] of hits){
  const group=hits.filter(([a,b,d])=>Math.hypot(x-a,y-b)<r*.19&&Math.abs(r-d)<r*.35)
  if(group.length>best.length)best=group
 }
 if(best.length<3)return null
 const [x,y,r]=[0,1,2].map(i=>best.reduce((n,h)=>n+h[i],0)/best.length)
 return {x,y,r,n:best.length}
}
// Estimate the darkest lash against brighter skin above and below it.
function landmarks(image,face){
 const {width:w,height:h}=image
 const {x,y,r}=face||{x:w*.5,y:h*.27,r:Math.min(w,h)*.42}
 const px=image.getContext('2d').getImageData(0,0,w,h).data
 function light(a,b){
  const k=(Math.round(b)*w+Math.round(a))*4
  return px[k]*.3+px[k+1]*.6+px[k+2]*.1
 }
 function eye(sign){
  let best=-Infinity,point=[x+sign*r*.17,y-r*.06]
  if(!face)return point
  for(let j=-18;j<=2;j++)for(let i=11;i<=23;i++){
   const u=x+sign*r*i/100,v=y+r*j/100
   let score=-.6*((i-17)**2+(j+10)**2)
   for(let k=-6;k<=6;k+=2){
    const a=u+k*r/100
    score+=(light(a,v-r*.055)+light(a,v+r*.095))*.5-light(a,v)
   }
   if(score>best){best=score;point=[u,v+r*.034]}
  }
  return point
 }
 return [eye(-1),eye(1)]
}
const names=['백하린','서은월','류설아','유채린','권시연','한새봄','오유진','문다희','나리안','윤해솔','차이준']
const anchors=[[117,81,151,78],[116,81,149,71],[125,90,158,81],[151,73,182,88],[112,81,150,71],[114,81,152,70],[126,89,163,75],[115,81,151,69],[124,70,157,61],[125,141,162,136],[119,126,153,122]]
function estimate(image,preset){
 const a=anchors[preset],face=a?null:findEyes(image)
 const [l,r]=a?[[a[0]*2,a[1]*2],[a[2]*2,a[3]*2]]:(face||landmarks(image,null))
 const d=Math.hypot(l[0]-r[0],l[1]-r[1]),x=(l[0]+r[0])/2,y=(l[1]+r[1])/2
 // Sample hair colour at the crown to choose the longer side lock.
 const w=image.width,h=image.height,rgba=image.getContext('2d').getImageData(0,0,w,h).data
 const pixel=(u,v)=>4*(Math.round(clamp(v/h)*(h-1))*w+Math.round(clamp(u/w)*(w-1)))
 const sample=pixel(x,y-d*1.17)
 function match(sign){
  let n=0
  for(let i=1;i<=2.7;i+=.1)for(let j=-.6;j<1.5;j+=.12){
   const k=pixel(x+sign*i*d,y+j*d)
   if(Math.abs(rgba[k]-rgba[sample])+Math.abs(rgba[k+1]-rgba[sample+1])+Math.abs(rgba[k+2]-rgba[sample+2])<130)n+=i
  }
  return n
 }
 const dir=match(1)>match(-1)?1:-1
 const limit=([a,b])=>[clamp(a/w)*w,clamp(b/h)*h]
 return {points:[l,r,limit([x+dir*1.1*d,y+(preset===10?-.72:.35)*d]),limit([x,y+1.95*d])],width:55,blink:!!(a||face),wink:preset===6||preset===9,manual:!a&&!face}
}

// Retry tilted faces at a smaller working size, then map eye centres back to the original.
function findEyes(image){
 const detected=locate(image)
 if(detected)return landmarks(image,detected)
 const w=image.width,h=image.height,scale=Math.min(1,420/w,700/h)
 const tmp=trackingCanvas()
 tmp.width=Math.round(w*scale);tmp.height=Math.round(h*scale)
 const ctx=tmp.getContext('2d')
 for(const angle of [.27,-.27]){
  ctx.save();ctx.translate(tmp.width/2,tmp.height/2);ctx.rotate(angle);ctx.scale(scale,scale)
  ctx.drawImage(image,-w/2,-h/2);ctx.restore()
  const face=locate(tmp)
  if(face)return landmarks(tmp,face).map(([u,v])=>{
   const x=(u-tmp.width/2)/scale,y=(v-tmp.height/2)/scale
   return [w/2+x*Math.cos(angle)+y*Math.sin(angle),h/2+y*Math.cos(angle)-x*Math.sin(angle)]
  })
  ctx.clearRect(0,0,tmp.width,tmp.height)
 }
}

function trackingCanvas(){return typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas')}
