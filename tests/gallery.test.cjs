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
test('a portrait override takes priority without replacing the battle sprite',()=>check(`
 const c=career.contacts[0]
 c.name=recruits[0].name
 looks[c.id]='battle'
 assert.match(teamPortrait(c),/founder/)
 customArt['ally:'+c.id]='portrait'
 assert.match(teamPortrait(c),/portrait/)
 assert.equal(looks[c.id],'battle')
`))
