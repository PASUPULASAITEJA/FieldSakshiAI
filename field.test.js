import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,seed} from './src/model.js'
import {dimensions,missing,revise,nextAnswers} from './src/field.js'
test('Ambiguous speech does not advance or reuse defaults',()=>{
 const t=advance(seed(0).tasks[0],0)
 for(const transcript of ['','I could not measure it','Site 134 length 30 ft','20 m by 30 ft','length 0 ft width 10 ft','30 ft by 12 ft or 24 ft','width 10 ft width 12 ft']){
 assert.equal(dimensions(transcript),null)
 assert.throws(()=>advance(t,0,{transcript}))
 }
})
test('Named fields, decimal values and Telugu labels map correctly',()=>{
 assert.deepEqual(dimensions('width 20 ft length 30.5 ft'),{length:30.5,width:20})
 assert.deepEqual(dimensions('పొడవు 30 అడుగులు వెడల్పు 18 అడుగులు'),{length:30,width:18})
 assert.equal(dimensions('Roof measures 30 by 20 feet.').width,20)
})
test('A filename is insufficient and revisions retain original records',()=>{
 const t={protocol:[{Type:'Photograph',Checkpoint:'Label'}],answers:['x.jpg'],declared:true,confirmed:true,attachments:[]}
 assert.deepEqual(missing(t),['Label'])
 t.attachments.push({kind:'Photograph',localKey:'local1',id:'1',index:0})
 assert.deepEqual(missing(t),[])
 const revised=revise(t,0)
 assert.equal(revised.confirmed,false);assert.equal(revised.declared,false)
 assert.equal(revised.attachments[0].retired,true);assert.equal(revised.resolutions[0].original[0],'x.jpg')
 assert.deepEqual(missing({...revised,answers:t.answers}),['Label'])
})
test('A hidden step does not require invented data',()=>{
 const protocol=[{Checkpoint:'Damaged?'},{Checkpoint:'Damage',Visibility:'Previous answer is Yes'}]
 const answers=nextAnswers(protocol,[],'No')
 assert.deepEqual(answers,['No','Not applicable']);assert.deepEqual(missing({protocol,answers}),[])
})
