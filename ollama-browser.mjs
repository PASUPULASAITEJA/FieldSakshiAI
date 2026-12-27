import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Isolated fixture for workspace data. The browser, FastAPI and Ollama run for real.
const script = `
import httpx,uvicorn,threading,sys
from api import main
from api import local_model
local_model.BASE=main.BASE='http://127.0.0.1:11441'
proc=local_model.ensure_running()
original=httpx.AsyncClient.post
async def fixture(self,url,**kw):
 if url==main.URL+'/rest/v1/rpc/field_command':
  return httpx.Response(200,json={'role':'worker','org':'Synthetic','tasks':[dict(id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',title='Inspection',steps=['Site reference','Worker name'],answers={'1':'ABC'},state='active',version=1,history=[])]})
 return await original(self,url,**kw)
httpx.AsyncClient.post=fixture
server=uvicorn.Server(uvicorn.Config(main.app,host='127.0.0.1',port=4288))
def shutdown():
 sys.stdin.read()
 server.should_exit=True
threading.Thread(target=shutdown,daemon=True).start()
try:server.run()
finally:
 if proc:proc.terminate()
`
const service=spawn('python',['-u','-c',script],{stdio:['pipe','inherit','inherit'],windowsHide:true})
let browser
try{
 const url='http://127.0.0.1:4288/'
 for(let i=0;i<80;i++){
  if(service.exitCode!==null)throw Error('Test service exited')
  if(await fetch(url+'api/config').then(r=>r.ok).catch(()=>false))break
  await new Promise(done=>setTimeout(done,500))
 }
 browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage()
 await page.route('https://*.supabase.co/**',r=>r.fulfill({json:{access_token:'fixture',expires_at:9999999999}}))
 await page.goto(url+'#/connected')
 await page.getByLabel('Work email').fill('worker@example.invalid')
 await page.getByLabel('Password').fill('fixture-only')
 await page.getByRole('button',{name:'Sign in',exact:true}).click()
 await page.locator('nav').getByText('Assignments',{exact:true}).click()
 await page.getByText('Local AI assistant',{exact:true}).click()
 const reply=page.waitForResponse(r=>r.url()===url+'api/assist',{timeout:200000})
 await page.getByText('Check saved answers').click()
 const response=await reply
 const payload=await response.json()
 console.log(response.status(),payload)
 assert.equal(response.status(),200)
 assert.match(payload.suggestion,/worker name/i)
 assert.equal(payload.focus,2)
 await page.getByText(/Worker name.*missing answer/i).waitFor()
 console.log('PASS: real browser and Ollama, synthetic authenticated assignment')
}finally{await browser?.close();service.stdin.end()}
