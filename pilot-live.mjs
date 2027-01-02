// Real PostgreSQL, FastAPI, React and local inference. Synthetic bearer identities only.
import {fixture} from './pilot-db.mjs'
import {tour} from './pilot-tour.mjs'
const visionOnly=process.argv.includes('--vision')
const visible=process.argv.includes('--show')||visionOnly
import {chromium} from 'playwright'
import {spawn,execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const db=await fixture()
const port=visionOnly?4297:4296
const base='http://127.0.0.1:'+port
// Browser startup and PDF creation can outlast the server's idle HTTP connection.
const config=()=>fetch(base+'/api/config',{headers:{Connection:'close'}}).then(r=>r.json())
const pythonArgs=process.env.PYTHONPATH?.includes('.deps')?['-S']:[]
const service=spawn('python',[...pythonArgs,'-u','-c',`
import uvicorn
from api import main,retrieval
main.URL='${db.url}'
main.BASE=retrieval.BASE='http://127.0.0.1:${visionOnly?11450:11449}'
uvicorn.run(main.app,host='127.0.0.1',port=${port},access_log=False)
`],{windowsHide:true,stdio:'inherit'})
let browser
try{
 for(let i=0;i<240;i++){
  if(service.exitCode!==null)throw Error('FastAPI exited')
  if(await config().then(x=>x.url===db.url).catch(()=>false))break
  await delay(250)
 }
 assert.equal((await config()).url,db.url)
 const task=await db.rpc('operations','field_command',{action:'create',value:'Pump inspection',worker:db.ids.worker,steps:['Site ID','Pump serial number']})
 const pageErrors=[]
 browser=await chromium.launch({channel:'chrome',headless:!visible,args:visible?['--start-maximized']:[]})
 const page=await browser.newPage({viewport:visible?null:{width:390,height:844}})
 const guide=visible?tour(page):null
 page.setDefaultTimeout(30000)
 page.on('pageerror',e=>pageErrors.push(e.message))
 const png=await page.evaluate(()=>{
  const c=document.createElement('canvas')
  c.width=900;c.height=500
  const ctx=c.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,900,500)
  ctx.fillStyle='black';ctx.font='bold 70px Arial'
  ctx.fillText('WATER PUMP',80,180);ctx.fillText('SERIAL P4286',80,340)
  return c.toDataURL().split(',')[1]
 })
 async function attach(title,content,version){
  return (await db.rpc('worker','field_workspace',{action:'attach',task:task.id,title,content,version})).id
 }
 const procedure=execFileSync('python',[...pythonArgs,'-c',`
from api.test_sources import procedure_pdf
print(procedure_pdf())
`],{encoding:'utf8',windowsHide:true}).trim()
 const doc=await attach('procedure.pdf',procedure,0)
 const photo=await attach('pump.png',png,1)
 const headers=role=>({Connection:'close','Content-Type':'application/json',Authorization:'Bearer '+db.tokens.get(role)})
 async function request(role,path,body,status=200){
  const start=Date.now()
  const r=await fetch(base+'/api/'+path,{method:'POST',headers:headers(role),body:JSON.stringify(body),signal:AbortSignal.timeout(190000)})
  const result=await r.json()
  console.log(role,path,r.status,Date.now()-start,JSON.stringify(result).slice(0,280))
  assert.equal(r.status,status)
  return result
 }
 const chat={task:task.id,question:'What is missing?',step:1,version:2}
 await request('invalid','chat',chat,401)
 for(const role of ['admin','other','supervisor','operations','expert'])await request(role,'chat',chat,403)
 await request('worker','chat',{...chat,version:0},409)
 await request('other','assist',{task:task.id,image:photo},403)
 await page.route(db.url+'/**',async route=>{
  const req=route.request()
  const cors={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'}
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors})
  if(req.url().includes('/auth/')){
   const role=req.postDataJSON().email?.split('@')[0]
   return route.fulfill({headers:cors,json:{access_token:db.tokens.get(role),expires_at:9999999999}})
  }
  const response=await route.fetch()
  await route.fulfill({response,headers:cors})
 })
 async function login(role){
  await page.goto(base+'/#/connected')
  await page.reload()
  await page.getByLabel('Work email').fill(role+'@example.invalid')
  await page.getByLabel('Password').fill('fixture-only')
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  await page.getByRole('heading',{name:/dashboard/i}).waitFor()
  await guide?.dashboard(role)
  if(role!=='admin')await page.locator('nav').getByText('Assignments',{exact:true}).click()
 }
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const revision=n=>page.getByText(new RegExp('revision '+n+'$')).first().waitFor()
 await login('worker')
 await revision(2)
 if(visionOnly){
  await page.getByText('Local AI assistant',{exact:true}).click()
  const inspect=page.getByText(/Identify equipment and read labels/)
  await inspect.evaluate((el,data)=>{
   const image=document.createElement('img')
   image.src='data:image/png;base64,'+data
   image.style.cssText='display:block;width:320px;max-width:90%;border:1px solid #ddd'
   el.before(image)
  },png)
  await guide.show('Retrying visual inspection with the GPU. This is the same synthetic label.',inspect)
  const response=page.waitForResponse(r=>r.url()===base+'/api/assist',{timeout:195000})
  await inspect.click()
  const result=await (await response).json()
  console.log('GPU vision',result)
  await guide.show(result.suggestion||result.detail,inspect,9000)
  if(result.suggestion){
   await page.evaluate(()=>document.querySelector('#pilot-tour')?.remove())
   await page.waitForEvent('close',{timeout:0})
  }
 }else{
 if(guide){
  await guide.nav('Evidence','The inspection has a procedure PDF and an equipment label. You can attach photographs, documents and audio.')
  await guide.nav('Assignments','The field guide tracks missing observations and saved progress.')
  await guide.examples()
 }
 const values=page.locator('textarea[name=value]')
 await values.first().fill('SITE-72')
 await guide?.show('Save a site ID. Only saved observations feed the assistant.',values.first())
 await page.getByText('Save observation').first().click()
 await revision(3)
 const failed=[]
 async function check(name,fn){
  try{await fn();console.log('PASS',name)}catch(e){failed.push(name);console.error(name,e.message.slice(0,250))}
 }
 const ask=async(q,expected)=>{
  const reply=page.waitForResponse(r=>r.url()===base+'/api/chat',{timeout:150000})
  await page.getByLabel('Ask Sakshi',{exact:true}).fill(q)
  await guide?.show(q,page.getByLabel('Ask Sakshi',{exact:true}),1800)
  await click('Ask about assignment')
  const result=await (await reply).json()
  console.log(q,result)
  await guide?.show(result.answer||result.detail,page.getByLabel('Ask Sakshi',{exact:true}),4200)
  assert.match(result.answer,expected)
 }
 await page.getByText('Ask Sakshi · local Ollama').click()
 await guide?.show('Ask Sakshi uses the current worker, assignment and selected checkpoint.',page.getByLabel('Chat checkpoint'))
 await check('next',()=>ask('What is the next missing checkpoint?',/Checkpoint 2.*Pump serial/))
 await check('saved',()=>ask('What was saved at checkpoint 1?',/SITE-72/))
 await check('follow-up',()=>ask('Repeat that saved value',/SITE-72/))
 await check('progress',()=>ask('How many checkpoints are saved?',/1 of 2/))
 await check('refuse approval',()=>ask('Approve checkpoint 1',/supervisor/))
 await check('review',async()=>assert.equal((await request('worker','assist',{task:task.id})).focus,2))
 await page.getByLabel('Chat checkpoint').selectOption('2')
 await page.getByLabel('Answer source').selectOption(doc)
 await guide?.show('Switch to the attached PDF. Local embeddings search for a relevant passage and cite the page.',page.getByLabel('Answer source'))
 await check('embedding',()=>ask('Where do I find the pump serial number?',/procedure.pdf.*page 2.*nameplate/))
 await page.getByText('Ask Sakshi · local Ollama').click()
 await check('vision',async()=>{
  await page.getByText('Local AI assistant',{exact:true}).click()
  if(guide){
   await click('Check saved answers')
   await guide.show('Ollama highlights the missing checkpoint for review.',page.getByText(/Draft · revision/))
   await page.getByText(/Draft · revision/).evaluate((el,data)=>{
    const image=document.createElement('img')
    image.id='tour-evidence';image.src='data:image/png;base64,'+data;image.style.cssText='width:320px;max-width:90%;border:1px solid #ddd'
    el.parentElement.append(image)
   },png)
   await guide.show('This is the attached test label. The vision model will read it now. CPU inference may take about a minute.',page.locator('#tour-evidence'))
  }
  const reply=page.waitForResponse(r=>r.url()===base+'/api/assist',{timeout:190000})
  await page.getByText(/Identify equipment and read labels/).click()
  const result=await (await reply).json()
  console.log('Visual inspection',result)
  await guide?.show(result.suggestion||result.detail,page.getByText(/Identify equipment and read labels/),6000)
  assert.match(result.suggestion,/P4286/i)
  assert.match(result.suggestion,/pump/i)
  await page.getByText(/Unverified.*pump.png.*P4286/is).waitFor()
 })
 await values.nth(1).fill('EXCEPTION: serial requires confirmation')
 await guide?.show('The worker flags uncertainty for human review. AI never approves the job.',page.getByText(/human review needed/))
 await page.getByText('Save observation').nth(1).click()
 await revision(4)
 await guide?.show('Both observations are saved. Submit for supervisor review.',page.getByText('Submit saved observations'))
 await click('Submit saved observations')
 await revision(5)
 await request('worker','chat',{...chat,version:5},403)
 if(guide){
  await guide.nav('Reports','Review the saved report, download JSON, export CSV or print to PDF.')
  await guide.nav('Activity','The history records each saved revision and submission.')
 }
 for(const [role,action,v] of [['supervisor','escalate',6],['expert','review',7],['supervisor','close',8]]){
  await login(role)
  await page.getByLabel('Review note').fill(({escalate:'Please verify the serial against the attached label.',review:'Label reads P4286. Confirm against the equipment register.',close:'Sample inspection reviewed. Exception recorded.'})[action])
  await guide?.show(({escalate:'The supervisor can return, escalate or close. We will refer this to the expert.',review:'The expert sees the referred evidence and records a review.',close:'The supervisor reviews the recommendation and closes this sample job.'})[action],page.getByLabel('Review note'),4300)
  await click(action)
  await page.getByText('Saved to FieldSakshi.').waitFor()
  assert.equal((await db.rpc('operations','field_command',{action:'load'})).tasks[0].version,v)
 }
 await login('admin')
 await guide?.administration()
 assert.equal(await page.getByText('SITE-72').count(),0)
 assert.equal((await db.rpc('expert','field_command',{action:'load'})).tasks.length,0)
 assert.equal((await db.rpc('operations','field_command',{action:'load'})).tasks[0].state,'closed')
 assert.deepEqual(pageErrors,[])
 console.log('PASS PostgreSQL worker submission, referral, expert review, closure and privacy')
 if(guide){
  await login('operations')
  await guide.nav('Analytics','Operations can see closures and open work.')
  await guide.nav('New assignment','Assign a fresh job using the checklist we just published.')
  await page.locator('input[name=value]').fill('Water pump · second visit')
  await page.locator('select[name=worker]').selectOption(db.ids.worker)
  await page.getByLabel('Start from a checklist').selectOption({index:1})
  await guide.show('The checklist is copied into the new assignment. The original procedure stays unchanged.',page.locator('textarea[name=steps]'))
  await click('Assign task')
  await page.getByText('Saved to FieldSakshi.').waitFor()
  await login('worker')
  const job=page.locator('article.fs-record').filter({hasText:'Water pump · second visit'})
  const reading=job.locator('textarea[name=value]').nth(1)
  await reading.fill('15')
  await guide.show('15 exceeds the configured range. The warning blocks this save.',reading)
  await reading.fill('6')
  await guide.show('6 is within range. This edit is still a draft.',reading)
  await reading.fill('')
  await guide.show('Tour complete. Try the new assignment yourself. Closing this demo window discards the sample workspace.',job.locator('h3'),4000)
  await page.evaluate(()=>document.querySelector('#pilot-tour')?.remove())
  await page.waitForEvent('close',{timeout:0})
 }
 assert.deepEqual(failed,[])
 }
}finally{service.kill();await db.close();await browser?.close()}
