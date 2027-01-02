const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=['anime-lbp','track'].map(f=>fs.readFileSync(__dirname+'/../harin/'+f+'.js','utf8')).join('\n')
function check(script){
 const image={width:512,height:1024,getContext:()=>({getImageData:()=>({data:new Uint8ClampedArray(512*1024*4)})})}
 vm.runInNewContext(source+'\n'+script,{assert,image,clamp:x=>Math.max(0,Math.min(x,1))})
}
test('all eleven original portraits have ordered eye anchors and usable motion points',()=>check(`
 assert.equal(names.length,11)
 assert.equal(animeStages.length,20)
 names.forEach((name,i)=>{
  const r=estimate(image,i)
  assert.equal(r.manual,false)
  assert.ok(r.points[0][0]<r.points[1][0])
  assert.ok(r.points.every(([x,y])=>x>=0&&x<512&&y>=0&&y<1024))
 })
`))
test('missing face requires manual placement before blinking',()=>check(`
 findEyes=()=>null
 const r=estimate(image,-1)
 assert.equal(r.manual,true)
 assert.equal(r.blink,false)
`))
test('precision controls keep old anchors, independent eyes and wink settings',()=>{
 const editor=fs.readFileSync(__dirname+'/../harin/rig.js','utf8')
 vm.runInNewContext(editor+`
 const rig=upgradeRig({points:[[80,90],[130,100],[40,110],[110,190]],width:61,blink:true,wink:true},canvas)
 assert.equal(rig.points.length,6)
 assert.equal(rig.parts[0].width,61)
 assert.equal(rig.parts[1].on,false)
 assert.equal(rig.parts[4].on,false)
 const before=region(1,rig)
 rig.parts[0].angle=42
 rig.parts[0].height=140
 rig.parts[0].width=74
 assert.deepEqual(region(1,rig),before)
 assert.equal(upgradeRig(rig,canvas),rig)
 assert.equal(rig.points.length,6)
 assert.equal(region(0,rig)[4],42*PI/180)
 `,{assert,canvas:{width:300,height:500},$:()=>({}),startViewer(){},PI:Math.PI,sin:Math.sin,clamp:v=>Math.min(1,Math.max(0,v))})
})
test('blink has a quick closure, contact interval, slower rise and clean endpoints',()=>{
 const lids=fs.readFileSync(__dirname+'/../harin/lids.js','utf8')
 vm.runInNewContext(lids+`
 assert.equal(blinkPhase(-1),0)
 assert.equal(blinkPhase(0),0)
 assert.equal(blinkPhase(.34),1)
 assert.equal(blinkPhase(.45),1)
 assert.equal(blinkPhase(1),0)
 assert.ok(blinkPhase(.2)>blinkPhase(.8))
 for(let i=0;i<100;i++){
  const value=blinkPhase(i/100)
  assert.ok(value>=0&&value<=1)
 }
 `,{assert})
})
test('chest motion is opt-in, anchored at its edge and uses a delayed breath',()=>{
 const chest=fs.readFileSync(__dirname+'/../harin/chest.js','utf8')
 vm.runInNewContext(chest+`
 const pixels=new Uint8ClampedArray(20*20*4)
 for(let i=0;i<400;i++)pixels[i*4]=Math.floor(i/20)*10
 const art={width:20,height:20,getContext:()=>({getImageData:()=>({data:pixels.slice()})})}
 const part={on:false,soft:32,expand:75,strength:100,delay:100,sync:true,speed:150}
 assert.equal(chestPatch(art,[10,10,10,10,0],part),null)
 part.on=true
 const motion=chestPatch(art,[10,10,10,10,0],part)
 let result
 motion({putImageData:img=>result=img.data},1)
 assert.equal(result[0],pixels[0])
 assert.equal(result[10*20*4],pixels[10*20*4])
 assert.ok(result[210*4]>pixels[210*4])
 assert.equal(chestPhase(.1,part,{speed:100}),0)
 const linked=chestPhase(.5,part,{speed:100})
 part.sync=false
 assert.notEqual(linked,chestPhase(.5,part,{speed:100}))
 `,{assert})
})
test('compressed portrait uses original motion coordinates and keeps its own edits',()=>{
 const source=fs.readFileSync(__dirname+'/../harin/rig.js','utf8')
 const data={'liveOriginal.one.small':{id:'original',width:800,height:1000},'liveRig.one.original':{points:[[100,200]],unit:60,parts:[null,null,null,null,null,null,null,{center:[300,360]}]}}
 const localStorage={getItem:k=>JSON.stringify(data[k]??null)}
 vm.runInNewContext(source+`
 const copy=storedRig('one','small',400,500)
 assert.equal(copy.points[0].join(),'50,100')
 assert.equal(copy.parts[7].center.join(),'150,180')
 assert.equal(copy.unit,30)
 assert.equal(storedRig('two','small',400,500),null)
 data['liveRig.one.small']={unit:35}
 assert.equal(storedRig('one','small',400,500).unit,35)
 `,{assert,data,localStorage})
})
test('battle selects only a combat sprite, regardless of illustration changes',()=>{
 const source=fs.readFileSync(__dirname+'/../appearance.js','utf8')
 vm.runInNewContext(source+`
 const c={card:2,id:'a'},el={style:{}}
 let art='portrait'
 function companionArt(){return art}
 combatSkin(el,c)
 assert.equal(el.style.backgroundImage,'url(hunters.png)')
 art={sprite:'old'}
 combatSkin(el,c)
 assert.match(el.style.backgroundImage,/old/)
 looks.a='battle'
 art='changed'
 combatSkin(el,c)
 assert.match(el.style.backgroundImage,/battle/)
 c.custom=true;looks.a=null
 combatSkin(el,c)
 assert.equal(el.style.backgroundImage,'')
 `,{assert,storyStorage:{}})
})
test('hair moves transparent edges without leaving the old strand or previous frame',()=>{
 const renderer=fs.readFileSync(__dirname+'/../harin/renderer.js','utf8')
 const data=new Uint8ClampedArray(40*40*4)
 const center=(20*40+20)*4
 data[center]=data[center+3]=255
 const ctx={getImageData:()=>({data}),putImageData(){}}
 const art={width:40,height:40,getContext:()=>ctx}
 const rig={unit:25,parts:{2:{on:true,soft:10,strength:200,speed:100},4:{on:false}}}
 const warp=vm.runInNewContext(renderer+'\nhairPatch(art,rig)',{
  art,rig,region:()=>[20,20,20,20,0],sin:Math.sin,cos:Math.cos,clamp:v=>Math.max(0,Math.min(1,v))
 })
 warp(ctx,.6,0)
 assert.equal(data[center+3],0)
 assert.ok(data.some(v=>v>0))
 warp(ctx,0,0)
 assert.equal(data[center+3],255)
 assert.equal(data.filter(v=>v!==0).length,2)
})
