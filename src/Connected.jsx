import Dictation from './Dictation'
import WorkerHelp from './WorkerHelp'
import {Rules,Media} from './FieldTools'
import {problem,validateSteps} from './validation'
import {Workspace,download,csv,relevant} from './Workspace'
import React,{useState,useRef} from 'react'
import {Logo} from './ui'
import './connected.css'

async function request(url,options){
 const response=await fetch(url,options)
 const result=await response.json()
 if(response.status===404&&url==='/api/assist')throw Error('Restart the pilot server to enable local AI. Manual review remains available.')
 if(!response.ok) throw new Error([result.detail,result.msg,result.error_description,result.message].find(x=>typeof x==='string')||'Check the values and try again.')
 return result
}

export default function Connected(){
 const memory=useRef(new Map())
 const session=useRef(null),config=useRef(null)
 const [data,set]=useState(null),[busy,wait]=useState(false),[message,tell]=useState('')
 const [signed,sign]=useState(false)
 async function run(fn){
  wait(true);tell('')
  try{await fn()}catch(e){tell(e instanceof SyntaxError?'Open the app through FastAPI to connect.':e.message)}
  finally{wait(false)}
 }
 async function auth(path,body,token){
  const {url,key}=config.current??=await request('/api/config')
  return request(url+'/auth/v1/'+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',
   ...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
 }
 const [drafts,updateDrafts]=useState({})
 const [offline,O]=useState(!navigator.onLine)
 React.useEffect(()=>{
  const sync=()=>O(!navigator.onLine)
  window.addEventListener('online',sync);window.addEventListener('offline',sync)
  return ()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync)}
 },[])
 React.useEffect(()=>{
  if(!Object.keys(drafts).length)return
  function warn(e){e.preventDefault();e.returnValue=''}
  window.addEventListener('beforeunload',warn)
  return ()=>window.removeEventListener('beforeunload',warn)
 },[drafts])
 const [page,P]=useState('Overview'),[query,Q]=useState(''),[status,S]=useState(''),[selected,select]=useState('')
 function go(n){P(n);Q('');S('');select('');tell('');window.scrollTo(0,0)}
 function open(t){go('Assignments');select(t.id)}
 async function command(payload,extra=false){
  let s=session.current
  if(Date.now()/1000>s.expires_at-60){
   s=session.current=await auth('token?grant_type=refresh_token',{refresh_token:s.refresh_token})
  }
  if(payload.action==='transcribe')return request('/api/transcribe/'+payload.task+'?language='+encodeURIComponent(payload.language),{method:'POST',headers:{Authorization:'Bearer '+s.access_token,'Content-Type':'audio/wav'},body:payload.audio})
  if(payload.action==='chat'){
   const {action,...body}=payload
   return request('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify(body)})
  }
  if(payload.action==='assist'){
   const {task,image}=payload
   return request('/api/assist',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify({task,image})})
  }
  if(extra){
   const {url,key}=config.current
   return request(url+'/rest/v1/rpc/field_workspace',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify({p:payload})})
  }
  return request('/api/workflow',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify(payload)})
 }
 const load=async()=>{
  const base=await command({action:'load'})
  let extra
  try{extra=await command({action:'overview'},true)}catch{extra={extraError:true}}
  set({...base,templates:extra.templates||[],files:extra.files||[],counts:extra.counts,audit:extra.audit,extraError:extra.extraError})
 }
 function tools(payload,done){
  run(async()=>{
   if(payload.steps&&validateSteps(payload.steps))throw Error(validateSteps(payload.steps))
   if(payload.file){
    const {file}=payload
    if(!file.size||file.size>2097152)throw Error('Choose a non-empty file up to 2 MiB.')
    payload.content=await new Promise((ok,fail)=>{
     const r=new FileReader()
     r.onload=()=>ok(r.result.split(',')[1])
     r.onerror=()=>fail(Error('Cannot read file'))
     r.readAsDataURL(file)
    })
    payload.title=file.name.slice(0,150);delete payload.file
   }
   const result=await command(payload,true)
   if(['assist','chat'].includes(payload.action))return done(result)
   if(payload.action==='download'){
    const bytes=Uint8Array.from(atob(result.content),c=>c.charCodeAt(0))
    return download(/\.(pdf|png|jpe?g|webp|wav|mp3|m4a|ogg|webm)$/i.test(payload.name)?payload.name:'evidence-'+payload.id+'.bin',bytes,'application/octet-stream')
   }
   done?.();try{await load();tell('Saved to the shared workspace.')}catch{tell('Saved. Refresh before editing again.')}
  })
 }
 function login(e){
  e.preventDefault()
  const path=e.nativeEvent.submitter?.value||"token?grant_type=password", body=Object.fromEntries(new FormData(e.target))
  run(async()=>{
   const result=await auth(path,body)
   if(!result.access_token)return tell('Check your email for confirmation, then return here to sign in.')
   session.current=result;sign(true);await load()
  })
 }
 function logout(){
  if(Object.keys(drafts).length&&!confirm('Discard unsaved observations and sign out?'))return
  memory.current=new Map()
  updateDrafts({})
  go('Overview')
  const token=session.current?.access_token
  session.current=null;sign(false);set(null)
  run(async()=>{
   const {url,key}=config.current
   const r=await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token}})
   if(!r.ok)tell('Signed out locally. Server sign-out could not be confirmed.')
  })
 }
 function submit(e){
  e.preventDefault()
  const form=e.target, body=Object.fromEntries(new FormData(form))
  body.action=e.nativeEvent.submitter?.value||form.querySelector('button').value
  if(body.steps)body.steps=body.steps.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  if(body.steps&&validateSteps(body.steps))return tell(validateSteps(body.steps))
  if(form.dataset.id)Object.assign(body,{id:form.dataset.id,version:Number(form.dataset.version)})
  if(body.step)body.step=Number(body.step)
  run(async()=>{
   const result=await command(body)
   if(body.action==='save')updateDrafts(prev=>{
    const next={...prev},rest={...next[body.id]};delete rest[body.step]
    if(Object.keys(rest).length)next[body.id]=rest;else delete next[body.id]
    return next
   })
   if(body.action==='create'){go('Assignments');select(result.id||'')}
   if(body.action==='review'){select('');S('')}
   if(body.action!=='save')form.reset()
   tell(body.action==='cancel_invite'?'Invitation cancelled.':body.action==='invite'?'Email authorized. Share the sign-up link directly.':'Saved to FieldSakshi.')
   try{await load()}catch{tell('Saved, but refresh failed. Refresh before editing again.')}
  })
 }
 const role=data?.role
 if(!data)return <div className="connected">
  <div className="row"><Logo/><a href="#/">Demo home</a></div>
  <h1>Sign in to FieldSakshi</h1>
  <p>{data?data.org+' · '+role:'Connected workspace · Invited users only'}</p>
  <p role="status">{busy?'Connecting.':message}</p>
  <fieldset disabled={busy}>
  {!signed?<form onSubmit={login}>
   <label>Work email<input name="email" type="email" autoComplete="email" required/></label>
   <label>Password<input name="password" type="password" minLength="8" required/></label>
   <div className="row"><button value="token?grant_type=password">Sign in</button><button className="alt" value="signup">Create account</button></div>
   <small>Confirm your email before signing in. Reloading clears this tab's session.</small>
  </form>:<div className="row"><button onClick={()=>run(load)}>Refresh</button><button className="alt" onClick={logout}>Sign out</button></div>}
  </fieldset></div>
 const filtered=data.tasks.filter(t=>(!selected||t.id===selected)&&(!status||(status==='priority'?relevant(role,t):t.state===status))&&[t.title,t.id,data.workers?.find(w=>w.uid===t.worker)?.email].join(' ').toLowerCase().includes(query.toLowerCase()))
 return <Workspace {...{data,page,go,busy,message,logout,open,tools}} user={session.current?.user} refresh={()=>run(load)}>
  {offline&&<p role="alert">Offline. Reconnect, refresh and save before leaving.</p>}
  {Object.keys(drafts).length>0&&<p className="fs-note">Unsaved observations in {Object.keys(drafts).length} assignment(s). Drafts stay in this tab only.</p>}
  {page==='Team'&&role==='admin'&&<form onSubmit={submit}><h2>Authorize a team member</h2>
    <label>Email<input type="email" name="value" required/></label>
    <label>Role<select name="role">{['worker','supervisor','expert','operations'].map(x=><option key={x}>{x}</option>)}</select></label>
    <button value="invite">Authorize email</button><small>Send the workspace link yourself. Members must sign in before assignment.</small></form>}
  {page==='Team'&&role==='admin'&&<article><h2>Team access</h2>{data.team?.map(m=><div key={m.email}>
   <b>{m.email}</b> · {m.role} · {m.pending?'Pending':'Active'}
   {m.pending&&m.role!=='admin'&&<form onSubmit={submit}><input type="hidden" name="value" value={m.email}/><button className="alt" value="cancel_invite">Cancel invitation</button></form>}
  </div>)}</article>}
  {page==='New assignment'&&['operations','supervisor'].includes(role)&&<form onSubmit={submit}>
   <h2>New assignment</h2><label>Site and task<input name="value" required maxLength="160"/></label>
   <label>Field worker<select name="worker" required><option value="">Select a registered worker</option>{data.workers.map(w=><option key={w.uid} value={w.uid}>{w.email}</option>)}</select></label>
   <label>Start from a checklist
   <select defaultValue="" onChange={e=>{
    const field=e.target.form.elements.steps
    const template=e.target.value
    if(!field.value||window.confirm('Replace your current checkpoint draft?'))field.value=template
    e.target.value=''
   }}>
    <option value="">Custom workflow · write your own</option>
    {data.templates.filter(t=>!t.archived).map(t=><option key={t.id} value={t.steps.join('\n')}>{t.title} · Team</option>)}
    {Object.entries({
     'Field visit':['Visit reference','Location or service area','Observed condition','Follow-up required'],
     'Shipment handover':['Consignment reference','Expected quantity','Received quantity','Exceptions and handover notes'],
     'Equipment inspection':['Asset identifier','Observed condition','Issue reference','Next action'],
     'Document verification':['Case reference','Record checked','Discrepancies','Review notes']
    }).map(([name,steps])=><option key={name} value={steps.join('\n')}>{name}</option>)}
    {data.tasks.map(t=><option key={t.id} value={t.steps.join('\n')}>Reuse checklist · {t.title}</option>)}
   </select></label>
   <Rules/><label>Text checkpoints · one per line<textarea rows="4" name="steps" required/></label>
   <button value="create">Assign task</button></form>}
  {['Assignments','Reports','Evidence'].includes(page)&&<>
  <div className="fs-filters">
  {selected?<button className="alt" onClick={()=>go(page)}>← All assignments</button>:<>
  <input aria-label="Search assignments" placeholder="Search title, ID or worker" value={query} onChange={e=>Q(e.target.value)}/>
  <select aria-label="Filter status" value={status} onChange={e=>S(e.target.value)}><option value="">All statuses</option>
  {['priority',...new Set(data.tasks.map(t=>t.state))].map(k=><option key={k} value={k}>{k}</option>)}</select></>}
  </div>
  {page==='Reports'&&<button onClick={()=>csv('assignments',[['ID','Task','State','Revision','Updated'],...filtered.map(t=>[t.id,t.title,t.state,t.version,t.updated])])}>Export assignment CSV</button>}
  {!filtered.length&&<article>No matching assignments. Refresh to check for new work.</article>}
  {filtered.map(t=><Assignment memory={memory.current} key={t.id} {...{t,role,submit,page,tools,open,drafts,updateDrafts,command}} files={data.files.filter(f=>f.task===t.id)} worker={data.workers?.find(w=>w.uid===t.worker)?.email}/>)}</>}
 </Workspace>
}
function Assignment({memory,t,role,submit,page,files,tools,worker,open,drafts,updateDrafts,command}){
 const [suggestion,show]=useState(null)
 function assist(image){
  show(null)
  tools({action:'assist',task:t.id,image},result=>{
   if(image){
    if(result.version!==t.version)throw Error('Refresh before reviewing this image.')
    return show({text:'Unverified · '+files.find(f=>f.id===image)?.name+' · '+result.suggestion,version:t.version})
   }
   if(!Number.isInteger(result.focus)||!t.steps[result.focus-1])throw Error('Review unavailable. Restart the updated FieldSakshi server.')
   if(result.version!==t.version)throw Error('Assignment changed. Refresh before reviewing.')
   const flags=t.steps.flatMap((s,i)=>{
    const value=t.answers[i+1]?.trim()
    if(!value)return [s+' — missing answer']
    if(value.startsWith('EXCEPTION:'))return [s+' — exception recorded']
    return errors[i]?[s+' — '+errors[i]]:[]
   })
   const summary=flags.length?flags.join('\n'):'All checkpoints have saved answers. No configured rule violations detected.'
   show({text:summary+'\n'+result.model+' suggests checking: '+t.steps[result.focus-1]+'. Verify against the source.',version:t.version})
  })
 }
 const draft=drafts[t.id]||{}
 function change(i,v){
  const next={...drafts},rest={...draft}
  if(v===(t.answers[i]||''))delete rest[i];else rest[i]=v
  if(Object.keys(rest).length)next[t.id]=rest;else delete next[t.id]
  updateDrafts(next)
 }
 const errors=t.steps.map((s,i)=>problem(s,t.answers[i+1],t.answers,files))
 const capture=role==='worker'&&['assigned','active','returned'].includes(t.state)
 const editing=capture&&page==='Assignments'
 const findings=t.steps.flatMap((s,i)=>{
  const value=editing?(draft[i+1]??t.answers[i+1]):t.answers[i+1]
  if(!value)return []
  const issue=problem(s,value,t.answers,files)
  if(issue)return [s+' — '+issue+' Recheck the source or document the discrepancy.']
  if(value.startsWith('EXCEPTION:'))return [s+' — human review needed. '+value.slice(10)]
  return []
 })
 const exceptions=Object.values(t.answers).filter(v=>v.startsWith('EXCEPTION:'))
 const attrs={'data-id':t.id,'data-version':t.version,onSubmit:submit}

 const decisions=role==='expert'&&t.state==='escalated'?['review']:role==='supervisor'&&['submitted','reviewed'].includes(t.state)?['return','escalate','close']:[]
 const saved=t.steps.filter((_,i)=>t.answers[i+1]).length
 const next=t.steps.findIndex((_,i)=>!t.answers[i+1])
 const pending=Object.keys(draft).length>0
 const last=(t.history||[]).filter(e=>['return','escalate','review','close'].includes(e.action)).at(-1)
 return <article className="fs-record"><small>{t.id.slice(0,8)} · {t.state} · revision {t.version}</small><h3>{t.title}</h3>
 <small>{worker} · {saved}/{t.steps.length} checkpoints saved</small>
 {findings.length>0&&<section className="fs-note" role="alert">
 <b>Protocol checks · {editing?'includes unsaved edits':'saved observations'}</b>
 <ul>{findings.map((finding,i)=><li key={i}>{finding}</li>)}</ul>
 {editing&&<p>For a genuine discrepancy, enter EXCEPTION: followed by a detailed reason. Save and submit for supervisor review.</p>}
 {decisions.includes('escalate')&&<p>Record a review note and choose Escalate for expert review or Return for corrections.</p>}
 </section>}
 {exceptions.length>0&&<p className="fs-note" role="alert">Review required · {exceptions.length} reported exception(s). Check the observation notes before deciding.</p>}
 {last&&<p className="fs-note"><b>{last.action}</b> · {last.note}</p>}
 {editing&&<div className="fs-note"><b>Field guide</b><p>{next<0?'Review answers and evidence before submission.':'Next checkpoint · '+t.steps[next]}</p>
 <progress max={t.steps.length} value={saved}/><small>Save each observation before leaving. Flag uncertainty in your notes.</small></div>}
 {page==='Assignments'&&<details><summary>Local AI assistant</summary><p>Optional Ollama review of saved answers or a selected image. Verify the output yourself. Suggestions do not change the official record.</p>
 <button className="alt" onClick={()=>assist()}>Check saved answers</button>
 {files.filter(f=>f.name.match(/[.](png|jpe?g|webp)$/i)).map(f=><button className="alt" key={f.id} onClick={()=>assist(f.id)}>Identify equipment and read labels · {f.name}</button>)}
 {suggestion&&suggestion.version===t.version&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}} className="fs-note">Draft · revision {suggestion.version} · {suggestion.text}</p>}</details>}
 {editing&&<WorkerHelp files={files} memory={memory} task={t} tools={tools}/>}
 {editing&&<Dictation task={t} command={command} insert={(step,text)=>{
  const combined=[draft[step]??t.answers[step],text].filter(Boolean).join(' ')
  if(combined.length>4000)return false
  change(step,combined);return true
 }}/>}
 {page!=='Evidence'&&t.steps.map((s,i)=><div key={i}>
 {editing?<form {...attrs}><input type="hidden" name="step" value={i+1}/>
 <label>{i+1}. {s}<textarea name="value" required maxLength="4000" value={draft[i+1]??t.answers[i+1]??''} onChange={e=>change(i+1,e.target.value)}/></label>
 {errors[i]&&t.answers[i+1]&&<small role="alert">{errors[i]} Record genuine discrepancies with EXCEPTION: and a detailed explanation.</small>}
 <button value="save" disabled={!!problem(s,draft[i+1]??t.answers[i+1],t.answers,files)}>Save observation</button></form>:<p><b>{s}</b> · {t.answers[i+1]||'Pending'}</p>}</div>)}
 <section><h4>Evidence · {files.length}</h4>
 {files.map(f=><button className="alt" key={f.id} onClick={()=>tools({action:'download',id:f.id,name:f.name})}>{f.name} · {Math.ceil(f.size/1024)} KB ↓</button>)}
 {capture&&page!=='Reports'&&files.length<10&&<Media attach={(file,done)=>tools({action:'attach',task:t.id,version:t.version,file},done)}/>}
 {page==='Evidence'&&<button onClick={()=>open(t)}>View assignment</button>}</section>
 {page==='Reports'&&<div className="row"><button onClick={()=>download('report-'+t.id+'.json',JSON.stringify({...t,files},null,2))}>Download report</button>
 <button className="alt" onClick={e=>{const a=e.currentTarget.closest('article');a.classList.add('printing');try{window.print()}finally{a.classList.remove('printing')}}}>Print / PDF</button></div>}
 {editing&&pending&&<small>Save edited observations before submitting.</small>}
 {editing&&<form {...attrs}><button value="submit" disabled={pending||errors.some(Boolean)||t.state!=='active'||saved!==t.steps.length}>Submit saved observations</button></form>}
 {page==='Assignments'&&decisions.length>0&&<form {...attrs}><label>Review note<textarea name="value" required maxLength="4000"/></label><div className="row">{decisions.map(x=><button key={x} value={x}>{x}</button>)}</div></form>}
 <details><summary>Activity history</summary>{(t.history||[]).map(e=><p key={e.id}>{new Date(e.at_time).toLocaleString()} · {e.action} · {e.note}</p>)}</details></article>
}
