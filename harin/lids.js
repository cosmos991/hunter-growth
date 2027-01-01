// One fast downstroke, a brief contact, then a slower release.
function blinkPhase(phase){
 const ease=u=>u*u*(3-2*u)
 if(phase<=0||phase>=1)return 0
 if(phase<.34)return ease(phase/.34)
 if(phase<.45)return 1
 return 1-ease((phase-.45)/.55)
}
function sampleSkin(i){
 const [u,v]=rig.points[i],part=rig.parts[i],a=part.angle*PI/180
 const width=rig.unit*part.width/100,depth=width*part.height/100
 const ctx=art.getContext('2d'),rgb=[[],[],[]]
 const radius=Math.ceil(width*.25+depth*.46)+2
 const left=Math.max(0,Math.floor(u-radius)),top=Math.max(0,Math.floor(v-radius))
 const patch=ctx.getImageData(left,top,Math.min(2*radius,art.width-left),Math.min(2*radius,art.height-top))
 // Sample a band below the lid. Median colour rejects highlights and stray dark lines.
 for(let j=0;j<3;j++)for(let k=-3;k<=3;k++){
  const x=k*.068*width,y=(.31+j*.066)*depth
  const col=Math.max(0,Math.min(patch.width-1,Math.round(u+x*cos(a)-y*sin(a))-left))
  const row=Math.max(0,Math.min(patch.height-1,Math.round(v+x*sin(a)+y*cos(a))-top))
  rgb.forEach((values,c)=>values.push(patch.data[(row*patch.width+col)*4+c]))
 }
 return '#'+rgb.map(v=>v.sort((a,b)=>a-b)[10].toString(16).padStart(2,'0')).join('')
}
// The feather mask sits above the moving edge so the brow and fringe stay visible.
let washMask
function lidMask(){
 if(washMask)return washMask
 const c=document.createElement('canvas');c.width=252;c.height=168
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height)
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const u=(x/3-42)/41,v=(y/3-29)/24
  const a=clamp((1-u*u-v*v)*3.8)
  pixels.data[(y*c.width+x)*4+3]=255*a*a*(3-2*a)
 }
 ctx.putImageData(pixels,0,0)
 washMask=c
 return c
}
let lidBuffer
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
// Coordinates run from the outer corner (-31) to the tear duct (+31).
function eyelid(t,p,tone){
 const g=lidBuffer??=document.createElement('canvas').getContext('2d')
 if(g.canvas.width!==252){g.canvas.width=252;g.canvas.height=168}
 g.setTransform(3,0,0,3,126,87)
 g.clearRect(-42,-29,84,56)
 g.save()
 const mix=(a,b)=>a+(b-a)*t
 const shade=(p.shadow??100)/100,fold=(p.fold??65)/100
 const thick=(p.weight??100)/100,len=(p.lashes??100)/100
 const depth=12*(p.curve/100)
 const outer=mix(-4,1),inner=mix(3,4)
 const a=mix(-15,depth+2),b=mix(-14,depth)
 const path=()=>{g.moveTo(-33,outer);g.bezierCurveTo(-17,a,12,b,32,inner)}
 const rgb=parseInt(tone.slice(1),16)
 function skin(f,alpha=1){
  const rgb8=[rgb>>16,rgb>>8&255,rgb&255]
  return 'rgba('+rgb8.map((v,k)=>Math.round(v*(1+f*[.64,1,1.04][k]))).join(',')+','+alpha+')'
 }
 g.globalAlpha=clamp(t*5)
 // Soft wash across the old lash line. Keep the lower part of the iris visible until contact.
 g.save()
 g.beginPath();path();g.lineTo(39,inner);g.lineTo(42,-29);g.lineTo(-42,-29);g.lineTo(-39,outer);g.closePath();g.clip()
 const grad=g.createLinearGradient(0,-26,0,13)
 grad.addColorStop(0,skin(-.22*shade,0));grad.addColorStop(.25,skin(-.17*shade,.86))
 grad.addColorStop(.45,skin(-.08*shade));grad.addColorStop(.71,skin(.055*shade))
 grad.addColorStop(1,skin(-.16*shade))
 g.fillStyle=grad
 g.fillRect(-42,-29,84,56)
 const highlight=g.createRadialGradient(2,-5,0,2,-5,19)
 highlight.addColorStop(0,skin(.18,shade*.48));highlight.addColorStop(1,skin(.1,0))
 g.fillStyle=highlight;g.fillRect(-23,-22,45,35)
 g.restore()
 // Lower rim rises slightly; this hides iris fragments underneath the curved lash.
 g.save();g.globalAlpha=clamp((t-.53)*2.6)
 const lower=g.createLinearGradient(0,1,0,21)
 lower.addColorStop(0,skin(-.07*shade));lower.addColorStop(.52,tone);lower.addColorStop(1,skin(0,0))
 g.fillStyle=lower;g.beginPath();path()
 g.lineTo(38,inner-2);g.lineTo(38,21);g.lineTo(-38,21);g.lineTo(-38,outer-1);g.fill();g.restore()
 g.save();g.globalCompositeOperation='destination-in';g.globalAlpha=1
 g.drawImage(lidMask(),-42,-29,84,56);g.restore()
 // Tapered crease, fine reflected light, and warm contact shadow.
 g.save();g.globalAlpha*=fold*t
 const y=mix(-17,-9)
 g.fillStyle=skin(-.49);g.beginPath();g.moveTo(-27,y+4);g.bezierCurveTo(-13,y-7,12,y-5,25,y+8);g.bezierCurveTo(9,y-3,-12,y-5,-27,y+4);g.fill()
 g.strokeStyle=skin(.29);g.lineWidth=.85;g.beginPath();g.moveTo(-13,y+.3);g.quadraticCurveTo(-4,y-2,7,y+1);g.stroke()
 g.restore()
 g.save();g.globalAlpha*=shade*.27;g.strokeStyle='#8e3f53';g.lineWidth=5.8;g.beginPath();path();g.stroke();g.restore()
 const ink=g.createLinearGradient(-34,0,32,0)
 ink.addColorStop(0,p.ink);ink.addColorStop(.72,p.ink);ink.addColorStop(1,p.ink+'80')
 g.fillStyle=ink;g.beginPath();path()
 g.bezierCurveTo(12,b+2.2*thick,-17,a+6*thick,-33,outer+2*thick)
 g.quadraticCurveTo(-36,outer,-40,outer-4*len);g.closePath();g.fill()
 // Individual outer lashes follow the tangent as the eye closes.
 for(let k=0;k<5;k++){
  const u=.045+k*.069,v=1-u
  const x=-33*v**3-51*v*v*u+36*v*u*u+32*u**3
  const y=outer*v**3+3*a*v*v*u+3*b*v*u*u+inner*u**3+1
  const dx=(10-k*1.05)*len,dy=(6-k*.34)*len*mix(-1,.84)
  g.beginPath();g.moveTo(x+1,y);g.quadraticCurveTo(x-dx*.6,y+dy*.3,x-dx,y+dy)
  g.quadraticCurveTo(x-dx*.56,y+dy*.68+2*thick,x+2,y+1.6*thick);g.fill()
 }
 g.restore()
 return g.canvas
}
