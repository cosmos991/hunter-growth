const glyphs={
 rest:'M21 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 11 11ZM17 4v6m-3-3h6',
 gear:'M8 3L12 7L16 3L22 7L19 12L17 10V21H7V10L5 12L2 7Z',
 home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
 travel:'M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21ZM9 3V18M15 6V21',
 chat:'M4 4H20Q22 4 22 6V16Q22 18 20 18H10L5 22V18H4Q2 18 2 16V6Q2 4 4 4ZM7 9H17M7 13H14',
 meet:'M14 8A4 4 0 1 1 6 8A4 4 0 1 1 14 8ZM2 21Q2 15 10 15T18 21M17 5Q22 9 17 12M19 15Q22 16 22 20',
 heart:'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',
 card:'M2 4H22V20H2ZM11 10A2.5 2.5 0 1 0 6 10A2.5 2.5 0 1 0 11 10ZM5 17Q8.5 11 12 17M15 9H19M15 14H18',
 gacha:'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9ZM20 2V7M17.5 4.5H22.5',
 sword:'M3 21L8 16M4 12L12 20M7 15L17 3L22 2L21 7L10 18',
 pin:'M12 22Q4 14 4 10A8 8 0 0 1 20 10Q20 14 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
 send:'M2 4L22 12L2 20L5 12ZM5 12H15',
 menu:'M3 6H21M7 12H21M3 18H21'
}
function glyph(key){
 return '<svg aria-hidden="true" class="glyph" viewBox="0 0 24 24"><path d="'+glyphs[key]+'"/></svg>'
}
function motes(target,count){
 const layer=document.createElement('div')
 layer.className='motes'
 layer.setAttribute('aria-hidden','true')
 for(let i=0;i<count;i++){
  let dot=document.createElement('em')
  dot.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*95+'%;animation-delay:-'+Math.random()*9+'s;animation-duration:'+(4+Math.random()*6)+'s'
  layer.append(dot)
 }
 target.prepend(layer)
}
function decorate(key){
 flow.dataset.page=key
 flow.querySelector('header button').innerHTML=glyph('home')
 const banner=flow.querySelector('figure')
 motes(banner,17)
 if(key==='hub'){
  const keys=['travel','chat','meet','heart','rest','card','gear','sword','meet','gacha']
  flow.querySelectorAll('.quickActions button,nav button').forEach((button,i)=>button.insertAdjacentHTML('afterbegin',glyph(keys[i])))
 }else{
  const n=['world','sheet','intro'].indexOf(key)
  flow.querySelector('header i').insertAdjacentHTML('afterend','<div class="steps">'+[0,1,2].map(i=>'<span class="'+(i<=n?'lit':'')+'"></span>').join('')+'</div>')
 }
}
const calm=matchMedia('(prefers-reduced-motion: reduce)')
// Draw independent light trails, sparks and wards over the arena.
async function effect(kind,value,tint){
 const heal=kind==='heal', guard=kind==='guard', attack=kind==='attack'
 const x=attack?309:96,y=121
 const color=tint|| (heal?'#63ffab':guard?'#67baff':attack?['#36fcff','#be94ff','#ffd363',null,null,'#73efaf','#ff757e','#ffbc62','#bc7aff'][w]:'#ff416e')
 const canvas=document.createElement('canvas')
 canvas.width=920;canvas.height=400
 arena.append(canvas)
 const c=canvas.getContext('2d')
 c.scale(2,2)
 const sparks=Array.from({length:24},()=>[Math.random()*6.28,18+Math.random()*63])
 const duration=calm.matches?140:heal||guard?430:545
 const begin=performance.now()
 await new Promise(resolve=>{
  function frame(now){
   const u=Math.min(1,(now-begin)/duration),q=Math.min(1,u*2)
   c.clearRect(0,0,460,200)
   c.save();c.translate(x,y);c.shadowColor=color;c.shadowBlur=15
   c.globalAlpha=1-Math.pow(u,4)
   if(!calm.matches){
    c.strokeStyle=color;c.lineWidth=2
    if(guard){
     c.fillStyle='#75dbff44'
     c.beginPath()
     for(let i=0;i<7;i++)c.lineTo(Math.sin(i*Math.PI/3)*(38+q*12),Math.cos(i*Math.PI/3)*(45+q*12))
     c.fill();c.stroke()
    }else if(!heal){
     const count=attack?(w===1||w===6?3:k===1?2:1):3
     for(let j=0;j<count;j++){
      const f=Math.min(1,Math.max(0,u*2.25-j*.32))
      c.save()
      c.rotate(attack?(j%2?.7:-.7):.88)
      c.translate(0,(j-(count-1)/2)*14)
      c.globalAlpha=f>0?1-f**4:0
      const wide=attack&&(w===2||w===7)?30:12
      c.fillStyle=color;c.beginPath();c.moveTo(-110,24)
      c.quadraticCurveTo(-90+175*f,-wide,-110+240*f,10)
      c.quadraticCurveTo(-80+170*f,wide,-110,24)
      c.fill();c.strokeStyle='white';c.lineWidth=1;c.stroke();c.restore()
     }
    }
    c.fillStyle=color
    for(const [r,s] of sparks){
     const a=Math.cos(r)*s*q,b=Math.sin(r)*s*q
     if(heal){c.fillRect(a-4,b-35*u,9,2);c.fillRect(a,b-35*u-4,2,9)}
     else{c.beginPath();c.moveTo(a,b);c.lineTo(a*(1.3-u*.3),b*(1.3-u*.3));c.stroke()}
    }
   }
   c.textAlign='center';c.font='bold 27px system-ui';c.fillStyle='white'
   const label=heal?'+'+value:guard?'방어':value?'−'+value:'회피'
   const top=calm.matches?-48:-16-46*(1-(1-u)**3)
   c.lineWidth=4;c.strokeStyle='#07132c';c.strokeText(label,0,top);c.fillText(label,0,top)
   c.restore()
   if(u<1)requestAnimationFrame(frame);else resolve()
  }
  requestAnimationFrame(frame)
 })
 canvas.remove()
}
