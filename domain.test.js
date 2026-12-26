import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,advance,actors,menus,allowed} from './src/model.js'
import {width,decision,rows,compare,quality,docs,report,notices,issues} from './src/domain.js'
import {ocrService,evaluationService} from './src/services.js'
test('Two isolated organisations and valid assignment references',()=>{
 const [a,b]=[seed(0),seed(1)]
 for(let org of [a,b]){
 assert.equal(org.names.length,20);assert.equal(org.tasks.length,32)
 assert.equal(new Set(org.tasks.map(t=>t.id)).size,32)
 for(let t of org.tasks){assert(org.names.includes(t.worker));assert(org.templates.includes(t.Template));assert(rows(t).every(e=>e.task===t.id))}
 }
 assert(!a.tasks.some(t=>b.tasks.some(u=>u.id===t.id)))
})
test('Every role has its own allowed routes',()=>{
 menus.forEach((m,r)=>m.forEach(item=>assert(allowed(r,item))))
 for(let r=0;r<4;r++)for(let x of ['Audit Logs','User Management','Validation Rules','AI Governance'])assert(!allowed(r,x))
})
test('Scripted validation states, evidence history and report source links',()=>{
 let t=seed(0).tasks[0]
 for(let i=0;i<15;i++){
 if(i===3||i===8)assert.equal(decision(t)[0],'BLOCK')
 if(i===6)assert.equal(decision(t)[0],'CLARIFY')
 if(i===10)assert.equal(decision(t)[0],'ESCALATE')
 t=advance(t,actors[i],i===1?{transcript:'Length thirty feet undi, width twenty feet undi.'}:{})
 }
 assert.equal(decision(t)[0],'ALLOW')
 assert.equal(report(t).area,540);assert.equal(t.width,20);assert.equal(width(t),18)
 assert.equal(new Set(rows(t).map(e=>e.id)).size,rows(t).length)
})
test('Document fixtures and rejection paths',()=>{
 for(let doc of docs){assert(ocrService.extract({doc,state:quality[0]}).value);assert.equal(ocrService.extract({doc,state:quality[5]}).value,'')}
})
test('Scripted scenarios and safe numeric conditions',()=>{
 assert.equal(issues.length,12)
 for(let i=0;i<10;i++)assert(evaluationService.run(i)[1])
 assert(compare(14,'>','9'));assert(!compare(9,'<','4'));assert(compare('8','=','8'));assert(!compare('alpha','=','beta'))
})
test('Supervisor notification deep-links to submitted assignment',()=>{
 const db=seed(0)
 assert(notices(db.tasks,db,1,db.names[1]).some(e=>e.category==='New report'&&db.tasks.some(t=>t.id===e.id&&t.i===12)))
})
