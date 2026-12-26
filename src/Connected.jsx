import React,{useState,useRef} from 'react'
import {Logo} from './ui'
import './connected.css'

async function request(url,options){
 const response=await fetch(url,options)
 const result=await response.json()
 if(!response.ok) throw new Error([result.detail,result.msg,result.error_description].find(x=>typeof x==='string')||'Check the values and try again.')
 return result
}

export default function Connected(){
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
 async function command(payload){
  let s=session.current
  if(Date.now()/1000>s.expires_at-60){
   s=session.current=await auth('token?grant_type=refresh_token',{refresh_token:s.refresh_token})
  }
  return request('/api/workflow',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify(payload)})
 }
 const load=async()=>set(await command({action:'load'}))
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
  body.action=e.nativeEvent.submitter.value
  if(body.steps)body.steps=body.steps.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  if(form.dataset.id)Object.assign(body,{id:form.dataset.id,version:Number(form.dataset.version)})
  if(body.step)body.step=Number(body.step)
  run(async()=>{
   await command(body)
   if(body.action!=='save')form.reset()
   tell(body.action==='cancel_invite'?'Invitation cancelled.':body.action==='invite'?'Email authorized. Share the sign-up link directly.':'Saved to FieldSakshi.')
   try{await load()}catch{tell('Saved, but refresh failed. Refresh before editing again.')}
  })
 }
 const role=data?.role
 return <div className="connected">
  <div className="row"><Logo/><a href="#/">Demo home</a></div>
  <h1>AI Field Assistant</h1>
  <p>{data?data.org+' · '+role:'Connected workspace · Invited users only'}</p>
  <p role="status">{busy?'Connecting.':message}</p>
  <fieldset disabled={busy}>
  {!signed?<form onSubmit={login}>
   <label>Work email<input name="email" type="email" autoComplete="email" required/></label>
   <label>Password<input name="password" type="password" minLength="8" required/></label>
   <div className="row"><button value="token?grant_type=password">Sign in</button><button className="alt" value="signup">Create account</button></div>
   <small>Confirm your email before signing in. Reloading clears this tab's session.</small>
  </form>:<div className="row"><button onClick={()=>run(load)}>Refresh</button><button className="alt" onClick={logout}>Sign out</button></div>}
  {role==='admin'&&<form onSubmit={submit}><h2>Authorize a team member</h2>
    <label>Email<input type="email" name="value" required/></label>
    <label>Role<select name="role">{['worker','supervisor','expert','operations'].map(x=><option key={x}>{x}</option>)}</select></label>
    <button value="invite">Authorize email</button><small>Send the workspace link yourself. Members must sign in before assignment.</small></form>}
  {role==='admin'&&<article><h2>Team access</h2>{data.team?.map(m=><div key={m.email}>
   <b>{m.email}</b> · {m.role} · {m.pending?'Pending':'Active'}
   {m.pending&&m.role!=='admin'&&<form onSubmit={submit}><input type="hidden" name="value" value={m.email}/><button className="alt" value="cancel_invite">Cancel invitation</button></form>}
  </div>)}</article>}
  {['operations','supervisor'].includes(role)&&<form onSubmit={submit}>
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
    {Object.entries({
     'Field visit':['Visit reference','Location or service area','Observed condition','Follow-up required'],
     'Shipment handover':['Consignment reference','Expected quantity','Received quantity','Exceptions and handover notes'],
     'Equipment inspection':['Asset identifier','Observed condition','Issue reference','Next action'],
     'Document verification':['Case reference','Record checked','Discrepancies','Review notes']
    }).map(([name,steps])=><option key={name} value={steps.join('\n')}>{name}</option>)}
    {data.tasks.map(t=><option key={t.id} value={t.steps.join('\n')}>Reuse checklist · {t.title}</option>)}
   </select></label>
   <label>Text checkpoints · one per line<textarea rows="4" name="steps" required/></label>
   <button value="create">Assign task</button></form>}
  {data&&role!=='admin'&&<><h2>Assignments ({data.tasks.length})</h2>
   <small>Save each observation before submitting. Refresh discards unsaved edits.</small>
   {data.tasks.map(t=><Assignment key={t.id} t={t} role={role} submit={submit}/>)}</>}
  </fieldset></div>
}

function Assignment({t,role,submit}){
 const attrs={'data-id':t.id,'data-version':t.version,onSubmit:submit}
 const editing=role==='worker'&&['assigned','active','returned'].includes(t.state)
 const decisions=role==='expert'&&t.state==='escalated'?['review']:role==='supervisor'&&['submitted','reviewed'].includes(t.state)?['return','escalate','close']:[]
 return <article><small>{t.id.slice(0,8)} · {t.state} · revision {t.version}</small><h3>{t.title}</h3>
 {t.steps.map((s,i)=><div key={i}>
 {editing?<form {...attrs} key={t.answers[i+1]||''}><input type="hidden" name="step" value={i+1}/>
 <label>{i+1}. {s}<textarea name="value" required maxLength="4000" defaultValue={t.answers[i+1]}/></label><button value="save">Save observation</button></form>:<p><b>{s}</b> · {t.answers[i+1]||'Pending'}</p>}</div>)}
 {editing&&<form {...attrs}><button value="submit" disabled={t.state!=='active'||t.steps.some((_,i)=>!t.answers[i+1])}>Submit saved observations</button></form>}
 {decisions.length>0&&<form {...attrs}><label>Review note<textarea name="value" required maxLength="4000"/></label><div className="row">{decisions.map(x=><button key={x} value={x}>{x}</button>)}</div></form>}
 <details><summary>Activity history</summary>{t.history.map(e=><p key={e.id}>{new Date(e.at_time).toLocaleString()} · {e.action} · {e.note}</p>)}</details></article>
}
