import {test} from 'node:test'
import assert from 'node:assert/strict'
import {problem,validateSteps} from './src/validation.js'
test('exceptions require a meaningful note even on plain checkpoints',()=>{
 for(const value of ['EXCEPTION:','EXCEPTION: short','EXCEPTION:          x']){
  assert.ok(problem('Observation',value,{},[]))
 }
 assert.equal(problem('Observation','EXCEPTION: unreadable serial number',{},[]),'')
})
test('numeric limits, exact reference and evidence',()=>{
 assert.equal(problem('[range:0:100] score','100',{},[]),'')
 assert.ok(problem('[range:0:100] score','101',{},[]))
 assert.ok(problem('[number] count','x',{},[]))
 assert.ok(problem('[match:1] total','2',{1:'1'},[]))
 assert.ok(problem('[evidence] item','saved',{},[]))
 assert.equal(problem('[evidence] item','saved',{},[{}]),'')
 assert.equal(problem('[match:1] total','EXCEPTION: received fewer items than specified',{1:'1'},[]),'')
})
test('reject malformed protocols',()=>{
 assert.ok(validateSteps(['[match:1] self']))
 assert.ok(validateSteps(['[range:5:3] inverted']))
 assert.equal(validateSteps(['Name','[match:1] Verified']),undefined)
})
