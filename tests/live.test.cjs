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
 const editor=fs.readFileSync(__dirname+'/../harin/editor.js','utf8')
 vm.runInNewContext(editor+`
 const rig=upgrade({points:[[80,90],[130,100],[40,110],[110,190]],width:61,blink:true,wink:true})
 assert.equal(rig.points.length,6)
 assert.equal(rig.parts[0].width,61)
 assert.equal(rig.parts[1].on,false)
 assert.equal(rig.parts[4].on,false)
 const before=region(1)
 rig.parts[0].angle=42
 rig.parts[0].height=140
 rig.parts[0].width=74
 assert.deepEqual(region(1),before)
 assert.equal(upgrade(rig),rig)
 assert.equal(rig.points.length,6)
 assert.equal(region(0)[4],42*PI/180)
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
