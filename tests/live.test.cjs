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
