import {Rules} from './FieldTools'
import React,{useState} from 'react'
import {LayoutDashboard,Users,ClipboardList,History,FileText,Settings,ChartColumn,Plus,Paperclip,LogOut,RefreshCw,BookOpen} from 'lucide-react'
import {Logo} from './ui'

export const titles={admin:'Administrator',worker:'Field worker',expert:'Domain expert',supervisor:'Supervisor',operations:'Operations manager'}
const icons={Overview:LayoutDashboard,Team:Users,Checklists:BookOpen,Activity:History,Assignments:ClipboardList,Reports:FileText,Account:Settings,Analytics:ChartColumn,'New assignment':Plus,Evidence:Paperclip}
const menus={
 admin:['Team','Checklists','Analytics','Activity'],
 supervisor:['New assignment','Assignments','Evidence','Reports','Analytics','Activity'],
 operations:['Analytics','Assignments','New assignment','Evidence','Reports','Activity'],
 worker:['Assignments','Evidence','Reports','Activity'],
 expert:['Assignments','Evidence','Reports','Activity']
}
export function download(name,content,type='application/json'){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type}))
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function csv(name,rows){
 const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'"+'$&').replaceAll('"','""')+'"'
 download(name+'.csv',rows.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv')
}
const states=['assigned','active','returned','submitted','escalated','reviewed','closed']
export function relevant(role,t){
 return {worker:['assigned','active','returned'],supervisor:['submitted','reviewed'],expert:['escalated'],operations:states.slice(0,-1)}[role]?.includes(t.state)
}
export function Workspace({data,user,page,go,busy,message,refresh,logout,children,open,tools}){
 const {role,org,team=[],tasks=[],templates=[],audit,files=[]}=data
 const admin=role==='admin',members=team||[],active=members.filter(x=>!x.pending)
 const counts=admin?data.counts||{}:tasks.reduce((r,t)=>({...r,[t.state]:(r[t.state]||0)+1}),{})
 const total=Object.values(counts).reduce((a,b)=>a+b,0)
 const queue=tasks.filter(t=>relevant(role,t))
 const events=admin?audit||[]:tasks.flatMap(t=>(t.history||[]).map(e=>({...e,title:t.title,task:t.id}))).sort((a,b)=>new Date(b.at_time)-new Date(a.at_time))
 const [filter,F]=useState(''),[draft,D]=useState(null)
 const stats=admin?[[active.length,'Active members','Team'],[members.length-active.length,'Pending invites','Team'],[templates.filter(t=>!t.archived).length,'Published checklists','Checklists'],[total,'Assignments','Analytics']]:
 [[tasks.length,role==='expert'?'Referred cases':'Assignments','Assignments'],[queue.length,'Needs attention','Assignments'],[files.length,'Evidence files','Evidence'],[events.length,'Recorded events','Activity']]
 function feed(list){
 return list.length?list.map((e,i)=><div className="fs-line" key={i}><div><strong>{e.title||'Assignment '+e.task.slice(0,8)}</strong><small>{new Date(e.at_time).toLocaleString()} · {e.role||'Revision '+e.version}</small></div><span className="fs-pill">{e.action}</span></div>):<p>No activity in this workspace yet.</p>
 }
 const chart=<article><h3>Assignment status</h3>{states.map(k=><div className="fs-bar" key={k}><span>{k}</span><progress max={total||1} value={counts[k]||0}/><b>{counts[k]||0}</b></div>)}</article>
 const navigation=['Overview',...menus[role],'Notifications','Account']
 const readKey='fs-seen-'+user?.id
 const [seen,mark]=useState(()=>Number(localStorage.getItem(readKey)||0))
 const unread=events.filter(e=>Date.parse(e.at_time)>seen)
 icons.Notifications=History
 return <div className="connected fs-live">
 <aside><Logo/><small>{org}</small><nav>{navigation.map(n=>{const Icon=icons[n];return <button key={n} disabled={busy} aria-current={n===page?'page':undefined} onClick={()=>go(n)}><Icon size={18}/>{n}{n==='Notifications'&&unread.length>0?' · '+unread.length:''}</button>})}</nav>
 <button className="alt" disabled={busy} onClick={logout}><LogOut size={16}/>Sign out</button></aside>
 <div className="fs-body"><div className="fs-line"><div><small>{titles[role]} / Live workspace</small><h1>{page==='Overview'?titles[role]+' dashboard':page}</h1></div>
 <button className="alt" disabled={busy} onClick={refresh}><RefreshCw size={16}/>Refresh</button></div>
 <p role="status">{busy?'Syncing…':message}</p>
 {data.extraError&&<p role="alert">Workspace extras unavailable. Refresh to retry. Counts and files may be incomplete.</p>}
 <fieldset disabled={busy}>
 {page==='Overview'&&<>
 <article><h3>Assistant review</h3>
 {admin?<p>{counts.escalated||0} escalated · {counts.returned||0} returned. Review checklist rules and team permissions. Worker conversations and evidence are private.</p>:<>
 <p>{{worker:'Open an assignment to ask about checkpoints or search attached procedures.',supervisor:'Review exceptions and verify image readings before deciding.',expert:'Check escalated evidence independently and record your assessment.',operations:'Track assignments with exceptions and coordinate follow-up.'}[role]}</p>
 {tasks.filter(t=>Object.values(t.answers).some(v=>v.startsWith('EXCEPTION:'))).map(t=><button key={t.id} className="alt" onClick={()=>open(t)}>Review exception · {t.title}</button>)}
 </>}</article>
 <section className="fs-hero"><div><small>{org}</small><h2>{admin?'Manage your team and field protocols':queue.length?queue.length+' '+(queue.length===1?'assignment needs':'assignments need')+' attention':'Your queue is clear'}</h2>
 <p>{({admin:'Authorize colleagues, publish checklists and review activity.',worker:'Record observations, attach evidence and submit for review.',supervisor:'Assign work, review submissions and refer exceptions.',expert:'Review referred evidence and record your professional opinion.',operations:'Track throughput and follow open assignments.'})[role]}</p></div>
 <button onClick={()=>go(menus[role][0])}>{menus[role][0]} →</button></section>
 <div className="fs-stats">{stats.map(([n,k,p])=><button key={k} onClick={()=>go(p)}><small>{k}</small><strong>{n}</strong></button>)}</div>
 <div className="fs-grid"><article><h3>{admin?'Team by role':'Priority queue'}</h3>{admin?Object.entries(titles).map(([k,v])=><div className="fs-line" key={k}>{v}<b>{active.filter(x=>x.role===k).length}</b></div>):queue.length?queue.slice(0,6).map(t=><button className="fs-job" key={t.id} onClick={()=>open(t)}>{t.title}<span className="fs-pill">{t.state}</span></button>):<p>No pending actions. Refresh to check for updates.</p>}</article>
 {admin||role==='operations'?chart:<article><h3>Latest activity</h3>{feed(events.slice(0,4))}</article>}</div></>}
 {page==='Notifications'&&<article><h3>Unread updates · {unread.length}</h3><small>Refresh to check for new events. Read status is saved on this device.</small><button disabled={!unread.length} onClick={()=>{const ts=Math.max(...unread.map(e=>Date.parse(e.at_time)));localStorage.setItem(readKey,String(ts));mark(ts)}}>Mark all read</button>{feed(unread)}</article>}
 {page==='Account'&&<article><h3>{user?.email}</h3><p>{titles[role]} · {org}</p><p>Access is determined by your verified membership. Sign out before sharing this device. Reloading the browser ends this local session.</p><button onClick={logout}>End session</button></article>}
 {page==='Analytics'&&<><div className="fs-stats">{[[total,'Total'],[total-(counts.closed||0),'Open'],[counts.closed||0,'Closed'],[total?Math.round((counts.closed||0)*100/total)+'%':'—','Closure rate']].map(([n,k])=><article key={k}>{k}<strong>{n}</strong></article>)}</div>{chart}<button onClick={()=>csv('status',[['Status','Assignments'],...states.map(k=>[k,counts[k]||0])])}>Export CSV</button></>}
 {page==='Activity'&&<article><h3>{admin?'Latest 200 task events':'Activity for visible assignments'}</h3><input placeholder="Filter by task, role or action" aria-label="Filter activity" value={filter} onChange={e=>F(e.target.value)}/><button onClick={()=>csv('activity',[['Time','Task','Action','Revision'],...events.map(e=>[e.at_time,e.task,e.action,e.version])])}>Export all events</button>{feed(events.filter(e=>[e.title,e.task,e.role,e.action].join(' ').toLowerCase().includes(filter.toLowerCase())))}</article>}
 {page==='Checklists'&&admin&&<>
 <form key={draft?.id||'new'} onSubmit={e=>{e.preventDefault();const f=e.target;tools({action:'publish',title:f.titleInput.value,steps:f.steps.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)},()=>{f.reset();D(null)})}}>
 <h3>Publish a checklist</h3><label>Checklist name<input name="titleInput" required maxLength="120" defaultValue={draft?.title}/></label>
 <Rules/><label>Checkpoints · one per line, up to 40<textarea rows="5" name="steps" required defaultValue={draft?.steps.join('\n')}/></label>
 <small>New assignments take a copy. Existing tasks keep their original steps.</small><button>Publish checklist</button></form>
 {templates.map(t=><article key={t.id}><h3>{t.title} {t.archived?'· Archived':''}</h3><small>{new Date(t.published).toLocaleString()}</small><ol>{t.steps.map((s,i)=><li key={i}>{s}</li>)}</ol><div className="row"><button onClick={()=>{D(t);window.scrollTo(0,0)}}>Copy into editor</button>{!t.archived&&<button className="alt" onClick={()=>tools({action:'archive',id:t.id})}>Archive</button>}</div></article>)}</>}
 {children}
 </fieldset></div></div>
}
