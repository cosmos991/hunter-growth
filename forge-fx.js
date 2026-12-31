// Artwork uses its own coordinate system so small screens keep the full silhouette.
function forgeArt(slot,quality){
 const blade=[10,7,17][slot], tip=[-72,-50,-76][slot]
 const metal=slot>=5?exoticArt(slot):slot<3?`
 <g transform="rotate(38)">
 <path fill="url(#steel)" d="M0 ${tip} L${blade} ${tip+22} V18 L0 27 L-${blade} 18 V${tip+22}Z"/>
 <path fill="#142647" d="M0 ${tip+13} L${blade*.58} ${tip+24} V19 H0Z"/>
 <path fill="currentColor" stroke="none" d="M0 ${tip+15} L3 6 L0 17 L-3 6Z"/>
 <path fill="#112139" d="M-5 25H5V59L0 66L-5 59Z"/>
 <path d="M-5 35l10 -5m-10 13l10 -5m-10 13l10 -5m-10 13l10 -5"/>
 <path fill="url(#steel)" d="M-30 8L-18 16L0 19L18 16L30 8L24 23L8 27L0 35L-8 27L-24 23Z"/>
 <path fill="currentColor" d="M0 13L7 22L0 31L-7 22ZM0 55L6 62L0 69L-6 62Z"/>
 </g>`:`
 <path fill="url(#steel)" d="M-20 -51Q0 -34 20 -51L40 -42L48 -16L32 1L29 41L0 56L-29 41L-32 1L-48 -16L-40 -42Z"/>
 <path fill="#162544" d="M-20 -51Q0 -34 20 -51L0 -20ZM-33 1L0 22L33 1L29 40L0 52L-29 40Z"/>
 <path d="M-30 14L0 32L30 14M-30 26L0 44L30 26M-36 -39L0 -9L36 -39" fill="none"/>
 ${slot===4?[-1,1].map(x=>`<path transform="scale(${x} 1)" fill="url(#steel)" d="M21 -36L36 -55L58 -43L65 -9L42 -16L33 -7Z"/>`).join(''):''}
 <path fill="currentColor" d="M0 -24L12 -6L0 15L-12 -6Z"/>`
 return `<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor">
 <defs><linearGradient id="steel" x2="95%" y2="30%"><stop stop-color="#536687"/><stop offset=".42" stop-color="white"/><stop offset=".51" stop-color="currentColor"/><stop offset="1" stop-color="#283553"/></linearGradient></defs>
 <g class="sigil"><circle r="82" opacity=".4"/><circle r="77" stroke-dasharray="1 4" stroke-width="4"/><circle r="68" stroke-dasharray="26 10" opacity=".6"/>
 ${Array.from({length:8},(_,n)=>`<path transform="rotate(${45*n})" fill="#10172c" d="M0 -96L6 -82L0 -68L-6 -82Z"/>`).join('')}
 ${quality>=3?'<path d="M0 -89L89 0L0 89L-89 0ZM-63 -63H63V63H-63Z" opacity=".65"/>':''}</g>
 <g class="forgedMetal" stroke-linejoin="round" stroke="#e4f5ff">${metal}</g>
 ${quality===4?'<path class="forgeStar" fill="white" d="M42 -65L45 -49L60 -46L45 -43L42 -27L39 -43L24 -46L39 -49Z"/>':''}</svg>`
}

// Render only during the strike. Deterministic trajectories never consume loot rolls.
function animateForge(stage,won,q){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d')
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d
 ctx.scale(d,d);ctx.translate(w/2,h/2)
 const color=getComputedStyle(stage).getPropertyValue('--flare')
 const count=won?36+q*14:56
 const start=performance.now()
 function draw(now){
  if(!stage.isConnected||!modal.open)return
  const t=(now-start)/1000-.55
  ctx.clearRect(-w/2,-h/2,w,h)
  if(t>1.55)return
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<count;i++){
   const a=i*2.4,seed=(i*37%101)/101
   const u=t<0?1+t/.55:t/(.64+seed*.88)
   if(u>1)continue
   const r=t<0?165*(1-u*u):(65+seed*165)*(1-(1-u)**3)
   const x=Math.cos(a)*r,y=Math.sin(a)*r*.74+(t>0?(won?-55:210)*t*t:0)
   ctx.globalAlpha=t<0?Math.max(0,u):1-u
   ctx.fillStyle=i%4?color:'#fff'
   ctx.save();ctx.translate(x,y);ctx.rotate(a)
   ctx.fillRect(0,0,(1-u)*15+1,1+seed*1.6)
   ctx.restore()
  }
  if(t>0&&t<.44){
   ctx.globalAlpha=(1-t/.44)**2
   ctx.strokeStyle=color;ctx.lineWidth=4
   ctx.beginPath();ctx.arc(0,0,12+390*t,0,Math.PI*2);ctx.stroke()
  }
  requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}
function exoticArt(slot){
 const shapes=[
  `<path d="M-21 -76Q34 -46 25 -12L32 0L25 12Q34 46 -21 76Q16 40 14 13L8 0L14 -13Q16 -40 -21 -76Z"/>
  <path d="M-21 -76L-46 0L-21 76M-56 0H72" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M49 -8L75 0L49 8L54 0Z"/>`,
  `<path d="M-32 17L-51 -14L-40 -37L-32 -25L-33 -53L-17 -60L-11 -54L-7 -66L10 -66L13 -55L28 -58L31 -48L45 -44L43 -4L27 21L34 58L-30 59Z"/>
  <path fill="#172543" d="M-30 -28L42 -25L24 13L-14 15Z"/>
  <path d="M-29 25H28L34 54L0 64L-35 54Z M-13 -58V-28M12 -56V-28M30 -51V-28"/>`,
  `<path d="M-6 -39H6V62L0 74L-6 62Z M-53 -60L-32 -54H32L53 -60V-9L32 -16H-32L-53 -9Z"/>
  <path fill="#16253e" d="M-33 -52L-22 -35L-33 -17H33L22 -35L33 -52Z"/>`,
  `<path d="M-6 -20H6L0 78Z M0 -10Q-44 -38 -23 -66L0 -30L23 -66Q44 -38 0 -10Z"/>
  <path fill="currentColor" d="M0 -79L13 -53L0 -35L-13 -53Z"/>`
 ]
 return `<g transform="rotate(${slot===5?-30:30})" fill="url(#steel)">${shapes[slot-5]}<path transform="translate(0 ${[0,-6,-35,-15][slot-5]})" fill="currentColor" d="M0 -14L10 0L0 14L-10 0Z"/></g>`
}
