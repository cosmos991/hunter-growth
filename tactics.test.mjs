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

import {planSupport} from './tactics.mjs'
const base={hp:100,enemyHp:76,hit:34,turn:1,rank:0,blade:false}
const plan=opts=>planSupport({...base,...opts})
assert.equal(plan().action.kind,'shield')
assert.equal(plan().damage,23)
assert.equal(plan({blade:true}).damage,18)
assert.equal(plan({hp:20,hit:12}).action.kind,'heal')
assert.equal(plan({hp:20,hit:12,heals:0,order:'heal'}).manual,false)
assert.equal(plan({hp:20,hit:12,order:'heal',weakHealing:true}).action.amount,10)
assert.equal(plan({shieldReady:2,order:'shield'}).action.kind,'attack')
assert.equal(plan({turn:3,order:'attack'}).action.amount,9)
assert.equal(plan({enemyHp:0}).action,null)
assert.equal(plan({enemyHp:5,hp:10}).damage,0)
assert.equal(plan({hp:30,hit:34}).action.kind,'heal')
assert.equal(plan({hp:98,order:'heal'}).action.amount,2)
