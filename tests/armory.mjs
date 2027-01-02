// Run from the game root with Playwright and a local HTTP server.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
try{
 const page=await browser.newPage({isMobile:true,ignoreHTTPSErrors:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.argv[2]||'http://localhost:8891/')
 await page.waitForSelector('#enter:enabled')
 await page.evaluate(()=>{
  state.name='test';state.page='hub';gear.dust=10
  for(let i=0;i<8;i++)registerItem(mint(Math.min(6,i),0,i===0?0:i===2?3:9,4))
  persist()
 })
 async function resume(){
  await page.reload()
  await page.waitForSelector('#enter:enabled')
  await page.evaluate(()=>{enterGame();smith()})
 }
 await resume()
 await page.evaluate(()=>{for(let i=0;i<8;i++)wearPiece(bag.items[i].id,i)})
 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]){
  await page.setViewportSize({width,height})
  assert.deepEqual(await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height])
 }
 await page.click('[data-slot="7"]')
 await page.click('.gearActions button:last-child')
 assert.deepEqual(await page.evaluate(()=>[gear.dust,worn(6).up,worn(7).up]),[9,0,1])
 await page.click('.heroStand')
 await page.setInputFiles('#modal input','arm-hero.webp')
 await page.waitForSelector('.armoryStage .liveSwitch')
 await resume()
 await page.waitForSelector('.armoryStage .liveSwitch')
 assert.equal(await page.evaluate(()=>worn(7).up),1)
 await page.click('.heroStand')
 await page.click('#modal button:has-text("라이브 정밀 조정")')
 await page.waitForSelector('dialog iframe')
 await page.click('dialog button:has-text("장비 공방으로 돌아가기")')
 await page.click('#modal button:has-text("기본 일러스트")')
 await resume()
 assert.equal(await page.locator('.armoryStage .sharedPortrait').count(),0)
 assert.deepEqual(errors,[])
 console.log('Armory layout, ring upgrade, portrait storage and reset passed')
}finally{await browser.close()}
