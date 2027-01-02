import {setTimeout as wait} from 'node:timers/promises'

export function tour(page){
 let role='worker'
 async function show(text,anchor,ms=3300){
  console.log('SHOW',role,text)
  if(anchor)await anchor.first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'smooth'}))
  await page.evaluate(({role,text})=>{
   let bar=document.getElementById('pilot-tour')
   if(!bar){
    document.body.style.paddingBottom='105px'
    bar=document.createElement('div')
    bar.id='pilot-tour'
    bar.style.cssText='position:fixed;bottom:14px;left:4%;right:4%;display:flex;gap:20px;align-items:center;background:#102d34;color:white;padding:14px 22px;z-index:2147483647;box-shadow:0 6px 26px #0003;border-radius:16px;font:16px/1.35 system-ui'
    bar.innerHTML='<b style="color:#84f1c5;font-size:13px"></b><span style="flex:1"></span><button style="background:white;color:#143a38;border-radius:18px;padding:8px 18px">Pause</button>'
    bar.lastChild.onclick=()=>{bar.dataset.paused=bar.dataset.paused==='1'?'0':'1';bar.lastChild.textContent=bar.dataset.paused==='1'?'Resume':'Pause'}
    document.body.append(bar)
   }
   bar.firstChild.textContent='LOCAL DEMO  /  '+role.toUpperCase()
   bar.children[1].textContent=text
  },{role,text})
  await wait(ms)
  await page.waitForFunction(()=>document.querySelector('#pilot-tour')?.dataset.paused!=='1',null,{timeout:0})
 }
 const btn=name=>page.getByRole('button',{name,exact:true})
 async function nav(name,caption){
  await page.locator('nav button').filter({hasText:new RegExp('^'+name)}).first().click()
  await page.locator('h1').getByText(name,{exact:true}).or(page.locator('h1').filter({hasText:name})).first().waitFor()
  await show(caption||name,page.locator('h1'),2700)
 }
 async function dashboard(r){
  role=r
  await show('Signed in with a sample '+role+' account. This workspace is isolated from your real records.',page.locator('h1'))
 }
 async function examples(){
  const summary=page.getByText('Demo examples · practice only')
  await summary.click()
  const edit=page.getByLabel('Editable demo')
  await show('Practice text is editable. These examples never enter the saved observation.',edit)
  for(let i=0;i<10;i++){
   await page.getByLabel('Demo industry').selectOption(String(i))
   for(let lang=1;lang<=3;lang++){
    await page.getByLabel('Demo language').selectOption(String(lang))
    await show('Example '+(i+1)+' of 10  ·  '+['','English','Telugu','Hindi'][lang],edit,1050)
   }
  }
  await edit.fill('Demo edit · water valve needs review')
  await show('Edited practice sample. Reset restores the example.',edit,2000)
  await btn('Reset example').click()
  await summary.click()
  await show('Voice dictation has language and checkpoint selectors. The microphone stays off during this tour.',page.getByLabel('Spoken language'))
 }
 async function administration(){
  await nav('Team','Team roles and invitations. No messages are sent during this tour.')
  await nav('Checklists','Create a shared procedure with validation rules.')
  await page.locator('[name=titleInput]').fill('Water infrastructure · pressure check')
  await page.locator('textarea[name=steps]').fill('Pump ID\n[range:1:10] Pressure reading\n[match:1] Confirm pump ID\n[evidence] Photo reference')
  await show('This example checks a range, a repeated ID and the presence of evidence.',btn('Publish checklist'))
  await btn('Publish checklist').click()
  await show('The published checklist can be copied or archived.',btn('Copy into editor'))
  await nav('Analytics','Assignment totals and completion by status.')
  await nav('Activity','Audit history by role, action and revision.')
  await nav('Notifications','Notifications and local read status.')
  await nav('Account','Account information for this sample identity.')
 }
 return {show,nav,dashboard,examples,administration}
}
