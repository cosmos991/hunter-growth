const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const source=['companions','growth','party'].map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join('\n')
function check(script){
 const contacts=['bow','blade','bow'].map((style,i)=>({style,id:'c'+i,bond:i,growth:{rank:i,level:i+1}}))
 vm.runInNewContext(source+'\n'+script,{career:{contacts,partner:'c1'},assert,esc:String,looks:{},customArt:{},customPool:[]})
}
test('gallery sorting and filtering keep the original contact indices',()=>check(`
 assert.equal(galleryIds().join(),'1,0,2')
 gallery.filter='bow'
 assert.equal(galleryIds().join(),'0,2')
 gallery.sort='rank'
 assert.equal(galleryIds().join(),'2,0')
 gallery.filter='all'
 gallery.sort='bond'
 assert.equal(galleryIds().join(),'2,1,0')
 assert.equal(partner(),career.contacts[1])
`))
test('legacy uploads take priority and preserve the earlier sprite for reset',()=>check(`
 const c=career.contacts[0]
 c.name=recruits[0].name
 looks[c.id]='battle'
 assert.match(teamPortrait(c),/founder/)
 customArt['ally:'+c.id]='portrait'
 assert.match(teamPortrait(c),/portrait/)
 assert.equal(looks[c.id],'battle')
`))
test('pool art follows linked and drawn companions across uploads and resets',()=>check(`
 const baseCount=9,storyStorage={}
 const [linked,,drawn]=career.contacts
 customPool.push({ownerId:linked.id},{})
 drawn.card=10
 for(const [i,c] of [[9,linked],[10,drawn]]){
  customArt[i]='original'+i
  assert.equal(companionArt(c),customArt[i])
  saveCompanionArt(c,'upload')
  assert.equal(companionArt(c,i),'upload')
  assert.match(teamPortrait(c),/upload/)
  saveCompanionArt(c,{sprite:'ai'})
  assert.equal(companionArt(c,i).sprite,'ai')
  assert.match(teamPortrait(c),/avatarArt/)
  saveCompanionArt(c,null)
  assert.equal(companionArt(c),customArt[i])
  assert.equal(storyStorage.riftPortraits,JSON.stringify(customArt))
 }
`))
test('preselected art survives recruitment and resets to the original pool image',()=>check(`
 const storyStorage={}
 const c=career.contacts[0]
 c.card=9
 customArt[9]='original'
 savePortraitKey('card:9','selected')
 assert.equal(companionArt(undefined,9),'selected')
 assert.equal(companionArt(c),'selected')
 saveCompanionArt(c,null)
 assert.equal(companionArt(c),'original')
 assert.equal(companionArt(undefined,9),'original')
`))
test('all companions includes unowned candidates once and keeps dating restricted',()=>check(`
 const candidates=[{name:'A'},{name:'B',disabled:true}]
 const cardOwner=i=>career.contacts.find(c=>c.card===i)
 career.contacts[0].card=0
 career.contacts[1].name=recruits[0].name
 assert.equal(pendingRoster().map(a=>a.key).join(),'card:1,founder:1')
 assert.equal(rosterEntries().length,5)
 gallery.scope='missing'
 assert.equal(rosterEntries().length,2)
 gallery.scope='owned'
 gallery.context='데이트'
 assert.equal(rosterEntries().length,3)
`))
