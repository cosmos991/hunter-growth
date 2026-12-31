import assert from 'node:assert/strict'
import {chooseAction} from './tactics.mjs'
const actor={hp:80,maxHp:100}
const hit={kind:'attack',amount:20}
const guard={kind:'guard'}
const heal={kind:'heal',target:{hp:12,maxHp:100}}
const choices=[hit,guard,heal]
assert.equal(chooseAction(actor,choices),heal)
assert.equal(chooseAction(actor,choices,{mode:'manual',order:hit}),hit)
assert.equal(chooseAction(actor,choices,{mode:'manual'}),null)
assert.equal(chooseAction(actor,[guard,hit],{mode:'tactic',focus:'guard'}),guard)
assert.equal(chooseAction(actor,[guard,hit]),hit)
assert.equal(chooseAction({...actor,incoming:80},[guard,hit]),guard)

import {planSupport,supportStats} from './tactics.mjs'
const base={hp:100,enemyHp:76,hit:34,turn:1,rank:0,blade:false}
const plan=opts=>planSupport({...base,...opts})
assert.equal(plan().action.kind,'shield')
assert.equal(plan().damage,20)
assert.equal(plan({blade:true}).damage,14)
assert.equal(plan({hp:20,hit:12}).action.kind,'heal')
assert.equal(plan({hp:20,hit:12,heals:0,order:'heal'}).manual,false)
assert.equal(plan({hp:20,hit:12,order:'heal',weakHealing:true}).action.amount,12)
assert.equal(plan({shieldReady:2,order:'shield'}).action.kind,'attack')
assert.equal(plan({turn:3,order:'attack'}).action.amount,16)
assert.equal(plan({enemyHp:0}).action,null)
assert.equal(plan({enemyHp:5,hp:10}).damage,0)
assert.equal(plan({hp:30,hit:34}).action.kind,'heal')
assert.equal(plan({hp:98,order:'heal'}).action.amount,2)
for(const blade of [false,true]){
 let prev=supportStats({rank:0,blade})
 for(let rank=1;rank<=6;rank++){
  const stats=supportStats({rank,blade})
  for(const stat of ['attack','burst','shield','heal'])assert(stats[stat]>prev[stat])
  prev=stats
 }
 for(const [synergy,trust] of [0,2,6,16,32,60].entries()){
  const stats=supportStats({rank:6,blade,trust})
  assert.equal(stats.synergy,synergy)
  if(trust)assert.equal(supportStats({rank:6,blade,trust:trust-1}).synergy,synergy-1)
  for(const order of ['attack','shield','heal']){
   const action=plan({rank:6,blade,trust,hp:50,hit:40,order}).action
   assert.equal(action.amount,stats[order])
  }
  assert.equal(plan({rank:6,blade,trust,turn:3,order:'attack'}).action.amount,stats.burst)
 }
}
assert.equal(plan({rank:6,trust:600,order:'attack'}).action.amount,38)
assert.equal(plan({rank:6,trust:60,hit:50,enemyHp:38}).damage,0)
assert.equal(plan({rank:6,trust:60,blade:true,hit:12,order:'shield'}).damage,0)
const training={attack:4,skill:3,awake:true}
assert.equal(plan({training,order:'attack'}).action.amount,13)
assert.equal(plan({training,turn:3,order:'attack'}).action.amount,36)
assert.equal(plan({training,blade:true,order:'shield'}).action.amount,29)
assert.equal(plan({training,hp:50,order:'heal'}).action.amount,21)
