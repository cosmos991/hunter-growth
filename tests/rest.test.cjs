const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=['gear','ranks','crisis','board','schedule','rest','expedition'].map(file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8')).join('\n')
function run(script){
 vm.runInNewContext(src+script,{state:{clears:0,job:true},assert,show(){},persist(){},page(){},modal:{},storyStorage:{},xp:[0,0,0]})
}
test('hotel checks cost and closing time before spending',()=>run(`
 career.injured=true;career.cash=79999
 takeBreak(1)
 assert.equal(career.minute,420)
 career.cash=80000;career.minute=1261
 takeBreak(1)
 assert.equal(career.cash,80000)
 assert.equal(career.injured,true)
 career.minute=1260
 takeBreak(1)
 assert.equal(career.cash,0)
 assert.equal(career.minute,1380)
 assert.equal(career.injured,false)
 assert.equal(state.job,true)
`))
test('home and short rest are free, preserve injuries and never give negative fatigue',()=>run(`
 career.injured=true;career.fatigue=65
 takeBreak(0)
 assert.equal(career.fatigue,10)
 takeBreak(3)
 assert.equal(career.fatigue,0)
 assert.equal(career.injured,true)
 assert.equal(career.cash,100000)
`))
test('only boss loot includes the contract payout',()=>run(`
 let stage=0,p=1
 state.gate=generateGate()
 const expected=100000+gatePay(report().rank)
 loot()
 assert.equal(career.cash,100000)
 stage=2;loot()
 assert.equal(career.cash,expected)
 assert.equal(career.tickets,11)
`))
