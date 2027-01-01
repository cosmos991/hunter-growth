// Handle locations are image pixels. Angles and region sizes stay independent when an eye is moved.
const labels=['왼눈','오른눈','머리 A','어깨','머리 B','얼굴','효과','흉부']
let previewRate=1,selected=0,zoom=1,testing=false,closed=false,backup,historyStack=[],origin,offset,refresh
const eyelidDefaults={weight:100,lashes:100,shadow:100,fold:65}
const chestPresets=[
 {label:'기본',strength:85,expand:75,delay:140},
 {label:'강하게',strength:300,expand:260,delay:220},
 {label:'과장',strength:520,expand:460,delay:300}
]
function chestDefaults(r){
 const [x,y]=r.points[3]
 return {on:false,center:[x,Math.min(canvas.height-1,y+r.unit*1.38)],angle:0,width:163,height:125,strength:300,expand:260,sync:true,speed:100,delay:220,soft:32}
}
function anchor(i){
 return i===7?rig.parts[7].center:rig.points[i]
}
function upgrade(r){
 if(r.parts){
  r.parts[7]??=chestDefaults(r)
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
 r.parts[7]=chestDefaults(r)
 return r
}
function region(i){
 const {width,height,angle}=rig.parts[i],d=rig.unit
 return [...anchor(i),d*width/(i<2?200:100),i<2?d*width*height/44000:d*height/100,angle*PI/180]
}
function edit(on){
 cancelAnimationFrame(refresh);previewRate=1;editing=on;testing=closed=false;zoom=1;drag=-1
 main.classList.toggle('editing',on)
 for(const s of ['aside','#tools','#tip'])$(s).hidden=!on
 if(on){
  backup=structuredClone(rig);historyStack=[];selected=0
  renderPanel()
 }else canvas.style.transform=''
 fit();frame()
}
function checkpoint(){
 historyStack.push(structuredClone(rig))
 if(historyStack.length>45)historyStack.shift()
 $('#undo').disabled=false
}
function view(){
 if(!editing)return
 const point=anchor(selected)||[canvas.width/2,canvas.height/2]
 const dx=(.5-point[0]/canvas.width)*100,dy=(.5-point[1]/canvas.height)*100
 canvas.style.transform=zoom===1?'':('scale('+zoom+') translate('+dx+'%,'+dy+'%)')
 $('#zoom').textContent=zoom+'×'
}
function preview(){
 if(!editing)return
 $('#rate').hidden=!testing
 $('#rate').textContent=previewRate+'배속'
 $('#test').textContent=testing?'Ⅱ 조정':'▶ 미리보기'
 $('#test').setAttribute('aria-pressed',testing)
 $('#checkEye').hidden=selected>1||testing
 $('#checkEye').setAttribute('aria-pressed',closed)
 $('#checkEye').textContent=closed?'눈 뜨기':'눈 감기'
 $('#scrub').hidden=!closed
 $('#tip').hidden=closed
 $('#tip').textContent=selected===7&&!rig.parts[7].on?'흉부 모핑을 켜고 점을 흉부 중앙에 맞춰 주세요':testing?'실시간 미리보기 · 화면을 눌러 반응 확인':selected===6?'깜빡임은 양쪽 눈에 함께 적용돼요':labels[selected]+' · 점을 끌거나 화살표로 이동'
 if(testing)rebuild()
 else if(closed)refreshSkin()
 frame()
}
function renderPanel(){
 const i=selected,p=rig.parts[i]
 $('#undo').disabled=!historyStack.length
 $('#checkEye').hidden=i>1
 $('#nudge').hidden=i===6
 $('#tabs').innerHTML=[0,1,5,3,7,2,4,6].map(j=>`<button data-part="${j}" aria-pressed="${j===i}">${labels[j]}</button>`).join('')
 $('#tabs').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
 let fields=[]
 const range=(id,label,min,max,unit='%',step=1)=>fields.push([id,label,min,max,unit,step])
 if(i===6){
  range('interval','깜빡임 간격',1,9,'초',.1)
  range('duration','감았다 뜨기',100,700,' ms',10)
  range('particles','빛 입자',0,60,'개')
  range('follow','시선 방향 반응',0,200)
  range('magic','터치 마법진')
 }else{
  range('on',i===7?'흉부 모핑':i<2?'깜빡임':'움직임')
  range('angle','각도',-180,180,'°')
  range('width','너비',10,i<2?110:300)
  range('height','높이',10,270)
  if(i<2){
   range('curve','눈 감는 깊이',55,135)
   range('fold','쌍꺼풀 선',0,150)
   range('weight','속눈썹 두께',30,175)
   range('lashes','속눈썹 길이',0,155)
   range('shadow','눈꺼풀 음영',0,165)
   range('ink','속눈썹 색','color')
   range('tint','눈꺼풀 색','color')
  }else if(i===7){
   range('strength','상하 움직임',0,600)
   range('expand','좌우 확장',0,600)
   range('sync','어깨 속도 연동')
   range('delay','호흡 지연',0,800,' ms',10)
   range('speed','독립 속도',10,250)
   range('soft','경계 부드러움',0,100)
  }else{
   range('strength',i===3?'호흡 깊이':'움직임 크기',0,250)
   range('speed',i===3?'호흡 속도':'속도',10,250)
   range('soft','경계 흐림',1,40)
  }
 }
 const box=$('#fields')
 box.replaceChildren();box.scrollTop=0
 function markPreset(){
  box.querySelectorAll('[data-preset]').forEach((button,n)=>{
   const q=chestPresets[n]
   button.setAttribute('aria-pressed',p.on&&p.strength===q.strength&&p.expand===q.expand&&p.delay===q.delay)
  })
 }
 if(i===7){
  const row=document.createElement('nav')
  row.className='chestPresets'
  chestPresets.forEach(({label,strength,expand,delay},n)=>{
   const button=document.createElement('button')
   button.textContent=label;button.dataset.preset=n
   button.onclick=()=>{
    checkpoint()
    Object.assign(p,{on:true,strength,expand,delay})
    testing=true
    renderPanel()
   }
   row.append(button)
  })
  box.append(row);markPreset()
 }
 for(const [id,label,min,max,unit,step] of fields){
  const wrap=document.createElement('label'),input=document.createElement('input')
  wrap.textContent=label;input.id=id==='width'?'size':id
  input.type=min==null?'checkbox':min==='color'?'color':'range'
  let output
  if(input.type==='range'){
   Object.assign(input,{min,max,step,value:p[id]})
   output=document.createElement('output');output.textContent=p[id]+unit;wrap.append(output)
  }else if(input.type==='checkbox')input.checked=p[id]
  else input.value=p[id]||sampleSkin(i)
  if(i===7&&id==='speed')input.disabled=p.sync
  let pending=false
  input.oninput=()=>{
   if(!pending){checkpoint();pending=true}
   p[id]=input.type==='checkbox'?input.checked:input.type==='color'?input.value:+input.value
   if(i===7)markPreset()
   if(i===7&&id==='sync')$('#speed').disabled=p.sync
   if(i===0)rig.width=p.width
   if(output)output.textContent=p[id]+unit
   cancelAnimationFrame(refresh)
   if(testing)cancelAnimationFrame(raf)
   refresh=requestAnimationFrame(preview)
  }
  input.onchange=()=>pending=false
  wrap.append(input);box.append(wrap)
 }
 view();preview()
}
$('#tabs').onclick=e=>{
 if(!e.target.dataset.part)return
 selected=+e.target.dataset.part;closed=false;renderPanel()
}
$('#adjust').onclick=()=>edit(true)
$('#zoom').onclick=()=>{zoom=zoom===1?2:zoom===2?4:zoom===4?6:1;view();frame()}
$('#rate').onclick=()=>{
 previewRate=previewRate===1 ? .5 : previewRate===.5 ? .25 : 1
 $('#rate').textContent=previewRate+'배속'
}
$('#test').onclick=()=>{testing=!testing;closed=false;preview()}
$('#scrub input').oninput=e=>{
 $('#scrub output').textContent=e.target.value+'%'
 frame()
}
$('#checkEye').onclick=()=>{
 closed=!closed;testing=false
 $('#scrub input').value=100;$('#scrub output').textContent='100%'
 preview()
}
$('#undo').onclick=()=>{if(historyStack.length){rig=historyStack.pop();renderPanel()}}
$('#reset').onclick=()=>{
 checkpoint()
 const base=upgrade(structuredClone(initial))
 rig.parts[selected]=base.parts[selected]
 if(selected<6)rig.points[selected]=base.points[selected]
 renderPanel()
}
$('#cancel').onclick=()=>{rig=backup;rebuild();edit(false);if(rig.manual)notice('얼굴 미감지 · 정밀 조정에서 위치를 잡아 주세요.')}
$('#save').onclick=()=>{
 const [l,r]=rig.points
 if(r[0]-l[0]<canvas.width*.025)return alert('화면 왼쪽과 오른쪽 눈을 구분해 주세요.')
 rig.manual=false
 try{localStorage.setItem(key,JSON.stringify(rig));notice('정밀 설정 저장 완료')}catch{notice('설정을 저장하지 못했어요.')}
 paused=false;sync();rebuild();edit(false)
}
function guides(){
 if(closed){eyes(+$('#scrub input').value/100);return}
 if(selected===6)return
 const s=canvas.width/canvas.clientWidth/zoom
 for(const i of [0,1,2,3,4,5,7]){
  if(i!==selected&&!rig.parts[i].on)continue
  const [x,y,w,h,a]=region(i)
  g.save();g.strokeStyle=i===selected?'#79ffe7':'#ffffff9c';g.lineWidth=s*1.5
  if(i===selected){
   g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fillStyle='#7affed22';g.fill();g.stroke()
   g.setLineDash([s*3,s*3]);g.beginPath();g.moveTo(x-w*cos(a),y-w*sin(a));g.lineTo(x+w*cos(a),y+w*sin(a));g.stroke();g.setLineDash([])
  }
  g.beginPath();g.arc(x,y,s*(i===selected?9:4),0,TAU);g.stroke()
  g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x,y,s*1.6,0,TAU);g.fill();g.restore()
 }
}
function coords(e){
 const rect=canvas.getBoundingClientRect()
 return [clamp((e.clientX-rect.left)/rect.width)*canvas.width,clamp((e.clientY-rect.top)/rect.height)*canvas.height]
}
function move(x,y){
 const point=anchor(selected)
 point[0]=Math.min(canvas.width-1,Math.max(0,x))
 point[1]=Math.min(canvas.height-1,Math.max(0,y))
 if(rig.manual&&selected<2)rig.unit=metrics().d
}
$('#nudge').onclick=e=>{
 if(!e.target.dataset.step)return
 checkpoint()
 const [dx,dy]=e.target.dataset.step.split(',').map(Number),[x,y]=anchor(selected)
 move(x+dx,y+dy);view();preview()
}
canvas.onpointerdown=e=>{
 if(!editing||testing||selected===6)return
 const [x,y]=coords(e),[u,v]=anchor(selected)
 origin=[x,y];offset=[u-x,v-y];drag=selected;canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 const [x,y]=coords(e)
 if(editing&&drag>=0){
  if(origin){checkpoint();origin=null}
  move(x+offset[0],y+offset[1]);frame()
 }else target=2*x/canvas.width-1
}
canvas.onpointerup=canvas.onpointercancel=()=>{if(drag>=0){drag=-1;view();preview()}}
startViewer()
