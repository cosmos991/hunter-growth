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
test('developer writes, deletions and library edits never reach local storage',()=>{
 const localStorage={getItem:k=>({riftBattle:'suspended',riftStory:'hero',hunterXP:'xp',riftPortraits:'art'})[k]}
 const dev=vm.runInNewContext(src+'\n;({storyStorage,saveLibrary})',{localStorage,location:{search:'?dev=1'},URLSearchParams,window:{addEventListener(){}}})
 assert.equal(dev.storyStorage.riftStory,'hero')
 assert.equal(dev.storyStorage.riftBattle,null)
 dev.storyStorage.riftStory='lab'
 dev.storyStorage.removeItem('hunterXP')
 assert.equal(dev.storyStorage.riftStory,'lab')
 assert.equal(dev.storyStorage.hunterXP,null)
 assert.equal(dev.storyStorage.riftPortraits,'art')
 assert.equal(dev.saveLibrary({}),false)
 assert.equal(localStorage.riftLibrary,undefined)
 assert.equal(localStorage.getItem('hunterXP'),'xp')
 assert.equal(localStorage.getItem('riftStory'),'hero')
 assert.equal(localStorage.getItem('riftBattle'),'suspended')
})
