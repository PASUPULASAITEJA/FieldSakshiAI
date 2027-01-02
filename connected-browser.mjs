import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const api=spawn('python',['-m','uvicorn','api.main:app','--port','4282'],{stdio:'inherit'})
const base='http://127.0.0.1:4282'
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
 const page=await browser.newPage({viewport:{width:390,height:844}})
 await page.request.get(base+'/api/config',{maxRetries:0}).catch(()=>{})
 for(let i=0;i<240;i++){
  if(await fetch(base+'/api/config').then(r=>r.ok).catch(()=>false))break
  await new Promise(r=>setTimeout(r,250))
 }
 page.setDefaultTimeout(15000)
 let role='worker'
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await page.goto(base+'/#/connected')
 await page.route('https://*.supabase.co/**',r=>r.fulfill({json:{access_token:'mock',expires_at:9999999999}}))
 const task={id:'demo',title:'Inspect site',state:'assigned',steps:['Site ID'],answers:{},version:0,history:[]}
 await page.route('**/rpc/field_workspace',r=>r.fulfill({json:{files:[
  {id:'doc',task:'demo',name:'procedure.txt',size:50},
  {id:'photo',task:'demo',name:'pump.png',size:100}
 ]}}))
 await page.route('**/api/workflow',r=>{
  const b=r.request().postDataJSON()
  if(b.action==='save'){task.answers[b.step]=b.value;task.state='active';task.version++}
  if(b.action==='submit'){task.state='submitted';task.version++}
  return r.fulfill({json:{org:'Test',role,team:[],workers:[],tasks:role==='admin'?[]:[task]}})
 })
 await page.getByLabel('Work email').fill('worker@example.invalid')
 await page.getByLabel('Password').fill('mock-only')
 await page.getByText('Sign in',{exact:true}).click()
 await page.getByRole('heading',{name:'Field worker dashboard'}).waitFor()
 await page.getByRole('button',{name:'Assignments',exact:true}).click()
 const language=page.getByRole('combobox',{name:'Spoken language'})
 const demo=page.getByText('Demo examples · practice only')
 await demo.click()
 const sample=page.getByLabel('Editable demo')
 const unique=new Set()
 for(let i=0;i<10;i++){
  await page.getByLabel('Demo industry').selectOption(String(i))
  for(const [index,script] of [/^[A-Z]/,/^[\u0c00-\u0c7f]/,/^[\u0900-\u097f]/].entries()){
   await page.getByLabel('Demo language').selectOption(String(index+1))
   const original=await sample.inputValue()
   assert.match(original,script)
   unique.add(original)
   await sample.fill('edited')
   await page.getByText('Reset example').click()
   assert.equal(await sample.inputValue(),original)
  }
 }
 assert.equal(unique.size,30)
 assert.equal(await page.locator('textarea[name=value]').inputValue(),'')
 await demo.click()
 await sample.waitFor({state:'detached'})
 await page.route('**/api/chat',r=>{
  const body=r.request().postDataJSON()
  assert.equal(body.task,task.id)
  assert.equal(body.version,0)
  assert.equal(body.step,1)
  if(body.source==='doc')return r.fulfill({json:{step:1,answer:'procedure.txt · page 1'}})
  if(body.question==='And now?')assert.equal(body.history.at(-1).question,'What is next?')
  return r.fulfill({json:{step:1,answer:'Checkpoint 1 · Site ID'}})
 })
 const chat=page.getByText('Ask Sakshi · local Ollama')
 await chat.click()
 for(const question of ['What is next?','And now?']){
  await page.getByLabel('Ask Sakshi',{exact:true}).fill(question)
  await page.getByText('Ask about assignment').click()
  await page.getByText(question,{exact:true}).waitFor()
 }
 assert.equal(await page.getByText('Checkpoint 1 · Site ID').count(),2)
 await chat.click()
 await chat.click()
 await page.getByText('And now?',{exact:true}).waitFor()
 await page.getByText('Clear chat').click()
 assert.equal(await page.getByText('And now?',{exact:true}).count(),0)
 await page.getByLabel('Answer source').selectOption('doc')
 await page.getByLabel('Ask Sakshi',{exact:true}).fill('Procedure?')
 await page.getByText('Ask about assignment').click()
 await page.getByText(/procedure.txt · page 1/).waitFor()
 await chat.click()
 await page.route('**/api/assist',r=>r.fulfill({json:{version:0,suggestion:'OCR · P42'}}))
 await page.getByText('Local AI assistant',{exact:true}).click()
 await page.getByText(/Identify equipment/).click()
 await page.getByText(/OCR · P42/).waitFor()
 assert.equal(await language.inputValue(),'en')
 const samples={en:'Spoken test',te:'నీటి పంపు',hi:'पानी का पंप'}
 let expected='en'
 let chunks=0
 await page.route('**/api/transcribe/*',r=>{
  const b=r.request().postDataBuffer()
  assert.equal(b.toString('ascii',0,4),'RIFF')
  assert.equal(b.readUInt32LE(24),16000)
  assert.equal(b.readUInt16LE(22),1)
  assert.equal(new URL(r.request().url()).searchParams.get('language'),expected)
  chunks++
  return r.fulfill({json:{text:samples[expected]}})
 })
 for(expected of Object.keys(samples)){
 await language.selectOption(expected)
 await page.getByText('Dictate observation').click()
 await page.getByText('Stop and transcribe').waitFor()
 await page.waitForTimeout(1800)
 assert.ok(await language.isDisabled())
 await page.getByText('Stop and transcribe').click()
 const review=page.getByLabel('Review transcript')
 await page.getByText('Append to observation').waitFor()
 await page.getByRole('button',{name:'Dictate observation'}).waitFor()
 const before=await review.inputValue()
 await language.selectOption(expected==='te'?'hi':'te')
 assert.equal(await review.count(),0)
 await language.selectOption(expected)
 assert.equal(await review.inputValue(),before)
 await page.getByText('Append to observation').click()
 assert.ok((await page.locator('textarea').inputValue()).includes(samples[expected]))
 }
 assert.ok(chunks>=3)
 assert.match(await page.locator('textarea').inputValue(),/Spoken test/)
 assert.deepEqual(task.answers,{})
 await page.locator('textarea').fill('EXCEPTION: reference unreadable')
 await page.getByText(/human review needed/).waitFor()
 await page.locator('textarea').fill('FS-01')
 const nav=async name=>page.locator('nav').getByRole('button',{name,exact:true}).click()
 await nav('Evidence')
 await nav('Assignments')
 assert.equal(await page.locator('textarea').inputValue(),'FS-01')
 await page.getByText('Save observation').click()
 await page.getByText('Submit saved observations').click()
 await page.getByText('submitted · revision 2').waitFor()
 await nav('Reports')
 const [report]=await Promise.all([page.waitForEvent('download'),page.getByText('Download report').click()])
 assert.equal(report.suggestedFilename(),'report-demo.json')
 assert.equal(await report.failure(),null)
 assert.equal(await page.evaluate(()=>localStorage.getItem('sakshi1')),null)
 await page.getByText('Sign out').click()
 await page.getByLabel('Work email').waitFor()
 for(role of ['worker','supervisor','admin','expert','operations']){
  await page.getByLabel('Work email').fill(role+'@example.invalid')
  await page.getByLabel('Password').fill('mock-only')
  await page.getByText('Sign in',{exact:true}).click()
  await page.getByRole('heading',{name:/dashboard/i}).waitFor()
  for(const width of [360,768,1280]){
   await page.setViewportSize({width,height:820})
   const buttons=page.locator('nav button')
   for(let i=0;i<await buttons.count();i++){
    await buttons.nth(i).click()
    await page.locator('h1').waitFor()
    if(role!=='worker')assert.equal(await chat.count(),0)
    if(role==='admin')assert.equal(await page.getByText('Local AI assistant',{exact:true}).count(),0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),role+' '+width+' '+await page.locator('h1').innerText())
   }
  }
  await page.getByText('Sign out',{exact:true}).click()
  await page.getByLabel('Work email').waitFor()
 }
 assert.deepEqual(errors,[])
 console.log('Connected UI with simulated auth and workflow passed')
}finally{await browser?.close();api.kill()}
