const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(__dirname+'/../stories.js','utf8')
test('legacy story, XP and suspended combat are isolated across story switches',()=>{
 const localStorage={riftStory:'legacy',hunterXP:'[3,0,0]',riftBattle:'battle',riftAI:'shared',
  setItem(key,value){this[key]=value},getItem(key){return this[key]??null},removeItem(key){delete this[key]}}
 const load=()=>vm.runInNewContext(src+'\nstoryStorage',{localStorage,window:{addEventListener(){}}})
 const first=load()
 assert.equal(first.riftStory,'legacy')
 localStorage.riftLibrary=JSON.stringify({active:'new',items:[{id:'original'},{id:'new'}]})
 const second=load()
 for(const key of ['riftStory','hunterXP','riftBattle']){
  assert.equal(second[key],null)
  second[key]='new data'
  assert.notEqual(first[key],second[key])
  second.removeItem(key)
 }
 assert.equal(first.riftBattle,'battle')
 assert.equal(first.hunterXP,'[3,0,0]')
 assert.equal(localStorage.riftAI,'shared')
})
