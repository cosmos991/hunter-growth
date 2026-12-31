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
