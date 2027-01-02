// Run with Playwright installed, an HTTP server at the game root and Chromium.
// node tests/mobile-layout.mjs http://localhost:8891/
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.argv[2]||'http://localhost:8891/')
 await page.waitForSelector('#enter:enabled')
 const check=async(label,single=false)=>{
  const metrics=await page.evaluate(()=>{
   const root=document.documentElement
   return [innerWidth,innerHeight,root.scrollWidth,root.scrollHeight,document.body.offsetHeight]
  })
  const [width,height,sw,sh,body]=metrics
  assert(sw<=width,label+' horizontal overflow '+metrics)
  assert(sh<=Math.max(height,body)+1,label+' blank scroll tail '+metrics)
  if(single)assert(sh<=height+1,label+' should fit '+metrics)
 }
 for(const [width,height] of [[320,568],[360,640],[390,844],[412,915],[430,932]]){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>{titleScreen();state.name='서진';if(!cardOwner(0))drawCard(0);career.partner=cardOwner(0).id})
  await check('title',true)
  await page.evaluate(()=>page('hub'))
  await check('hub',height>=844)
  const y=await page.evaluate(()=>{window.scrollTo(0,document.body.scrollHeight);return scrollY})
  assert(await page.evaluate(()=>document.querySelector('.quickActions').getBoundingClientRect().bottom<=document.querySelector('.hubMenu').getBoundingClientRect().top+1))
  await page.tap('.skillEntry')
  await check('skills')
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
  await page.tap('#skillTree header button')
  assert.equal(await page.evaluate(()=>scrollY),y,'hub position lost')
  await page.evaluate(()=>smith())
  await check('warehouse')
  await page.evaluate(()=>{page('hub');state.board=offlineList();selectMission(0);acceptMission();state.place=1;mission()})
  await check('combat',true)
  const bottom=await page.evaluate(()=>go.getBoundingClientRect().bottom)
  console.log(width,height,'combat bottom',bottom)
  assert(bottom<=height+1,'turn action clipped')
  await page.evaluate(()=>{withdraw();returnContract();career.minute=420;career.fatigue=0})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
