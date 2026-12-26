import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const api=spawn('python',['-m','uvicorn','api.main:app','--port','4282'],{stdio:'inherit'})
const base='http://127.0.0.1:4282'
let browser
try{
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage({viewport:{width:390,height:844}})
 await page.request.get(base+'/api/config',{maxRetries:0}).catch(()=>{})
 for(let i=0;i<40;i++){
  if(await fetch(base+'/api/config').then(r=>r.ok).catch(()=>false))break
  await new Promise(r=>setTimeout(r,250))
 }
 await page.goto(base+'/#/connected')
 await page.route('https://*.supabase.co/**',r=>r.fulfill({json:{access_token:'mock',expires_at:9999999999}}))
 const task={id:'demo',title:'Inspect site',state:'assigned',steps:['Site ID'],answers:{},version:0,history:[]}
 await page.route('**/api/workflow',r=>{
  const b=r.request().postDataJSON()
  if(b.action==='save'){task.answers[b.step]=b.value;task.state='active';task.version++}
  if(b.action==='submit'){task.state='submitted';task.version++}
  return r.fulfill({json:{org:'Test',role:'worker',tasks:[task]}})
 })
 await page.getByLabel('Work email').fill('worker@example.invalid')
 await page.getByLabel('Password').fill('mock-only')
 await page.getByText('Sign in',{exact:true}).click()
 await page.locator('textarea').fill('FS-01')
 await page.getByText('Save observation').click()
 await page.getByText('Submit saved observations').click()
 await page.getByText('submitted · revision 2').waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('sakshi1')),null)
 await page.getByText('Sign out').click()
 await page.getByLabel('Work email').waitFor()
 console.log('Connected UI with simulated auth and workflow passed')
}finally{await browser?.close();api.kill()}
