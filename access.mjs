import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4238,strictPort:true}})
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage()
p.setDefaultTimeout(8000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const url='http://127.0.0.1:4238/'
const visit=async slug=>{await p.goto(url+'#/'+slug);await p.waitForURL('**/#/'+slug)}
const click=name=>p.getByRole('button',{name,exact:true}).first().click()
await p.goto(url)
for(const key of ['sign-in','create-account','forgot-password','reset-password','email-verification','accept-organisation-invitation','join-organisation','choose-organisation','access-denied','session-expired','create-organisation']){
 await visit(key);await p.locator('.access h2').waitFor()
 assert.equal((await p.locator('.access h2').innerText()).toLowerCase().replaceAll(' ','-'),key)
}
for(let step=0;step<6;step++){
 const fields=await p.locator('form input:required').all()
 for(const f of fields){let kind=await f.getAttribute('type');await f.fill(kind==='email'?'employee@demo.invalid':kind==='number'?'20':'Field trial')}
 await click(step===5?'Finish':'Continue')
}
await p.waitForURL('**/#/dashboard')
await p.locator('aside').getByText('Field trial',{exact:true}).waitFor()
await visit('audit-logs')
await p.getByRole('heading',{name:'Access Denied'}).waitFor()
await visit('choose-organisation')
await p.getByLabel('Organisation',{exact:true}).selectOption('0')
await click('Field Worker')
await visit('task/FS-2027-0042')
await click('Validation')
await p.getByLabel('Simulated request').selectOption({index:1})
const explain=p.getByRole('button',{name:'Explain decision'})
await explain.focus();await p.keyboard.press('Enter')
await p.locator('dialog').getByText('ESCALATE',{exact:true}).waitFor()
await p.keyboard.press('Escape')
await p.locator('dialog').waitFor({state:'hidden'})
await visit('demo-lab')
for(let i=1;i<=10;i++){
 await p.locator('main button').filter({hasText:new RegExp('^'+i+'[.] ')}).click()
 await click('Run demo')
 await p.getByText(/Simulated result/).waitFor()
 await click('Reset scenario')
}
await visit('notifications');await click('Mark all read')
await click('Unread')
await p.getByText(/No matching records/).waitFor()
assert.deepEqual(errors,[])
console.log('Access, onboarding, organisation switch, role guard, keyboard drawer, ten scenarios and unread controls OK')
}finally{await browser.close();server.httpServer.close()}
