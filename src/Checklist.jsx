import React,{useState as S} from 'react'
import {roles} from './model'
import {flags,rows} from './domain'
import {Form} from './ui'
import {Buttons} from './controls'
import {Checkpoint,LocalPreview} from './Assistant'
import {missing,revise} from './field'
import {checkMedia} from './device'

export default function Checklist(props){
 const {t,r,update,switchTo,ask,names,go}=props
 const [error,E]=S(''),[checking,W]=S(false)
 const answers=t.answers||[],j=answers.length,c=t.protocol[j]
 const owner=[12,14].includes(t.i)?1:t.i===13?2:0
 function record(action,patch){
  E('')
  update({...t,...patch,history:[...t.history,{action,role:r,time:new Date().toLocaleString()}]},action)
 }
 function back(index){
  while(index>0&&answers[index]==='Not applicable')index--
  record('Revise from '+t.protocol[index].Checkpoint,revise(t,index))
 }
 async function verify(close=false){
  if(!close&&(!t.declared||!t.confirmed))return E('Confirm both declarations in Completion review.')
  if(flags(t).length)return E('Resolve open evidence issues first.')
  const gaps=missing(t)
  if(gaps.length)return E('Incomplete response or missing evidence · '+gaps.join(', ')+'. Return the affected step for correction.')
  W(true)
  try{
   const lost=await checkMedia(t)
   if(lost)return E('File unavailable · '+lost.step+'. Capture it again before continuing.')
   record(close?'Closed':'Submitted report',{i:close?15:12})
  }catch{E('Cannot verify local evidence. Check device storage and retry.')}
  finally{W(false)}
 }
 const editable=r===0&&t.i<12
 return <><small>{t.id} / {t.Template} · {t.city}</small><h2>{t.title}</h2>
 <div className="grid3 runner">
 <section className="card"><h3>Checklist · {j}/{t.protocol.length}</h3>
 {t.protocol.map((step,k)=><div key={k} className={'step '+(k===j?'now':'')}><div><b>{k+1}. {step.Checkpoint}</b><br/>{answers[k]||'Pending'}{editable&&k<j&&answers[k]!=='Not applicable'&&<button className="plain" onClick={()=>ask('Recheck this and all following steps',{Action:['Revise and retain history','Cancel']},d=>{if(d.Action!=='Cancel')back(k)})}>Revise</button>}</div></div>)}
 <p>{t.Instructions}</p></section>
 <section className="card current">
 {t.i===15?<h3>Documentation closed</h3>:owner!==r?<><h3>{roles[owner]} action required</h3><button onClick={()=>switchTo(owner)}>Demo Mode · {roles[owner]}</button></>:t.i===13?
 <Form fields={{review:'notes',Decision:['Documentation reviewed','Return for evidence']}} done={d=>record('Human review',{...d,i:d.Decision==='Return for evidence'?8:14})}/>:c?
 <Checkpoint key={t.id+'-'+j} {...props}/>:t.i===11?<><h3>Ready for review</h3><p>Confirm both declarations above. Attachments remain in this browser.</p><button disabled={checking} onClick={()=>verify()}>Submit for review</button></>:
 <><h3>Supervisor review</h3><button disabled={checking||t.expert&&t.i!==14||flags(t).length>0} onClick={()=>verify(true)}>Close documentation</button>
 <button className="alt" onClick={()=>record('Expert requested',{i:13})}>Refer to expert</button></>}
 {error&&<p role="alert">{error}</p>}
 {editable&&<Buttons items={{'Previous step':j>0&&(()=>back(j-1)),'Save draft & pause':!c&&(()=>{record('Draft saved',{});go('My Tasks')})}}/>}
 {t.review&&<p>{names[2]} · {t.review}</p>}
 {!c&&<button className="plain" onClick={()=>window.print()}>Print report</button>}</section>
 <section className="card"><h3>Source history</h3><p>{t.worker} · {t.Site}</p>
 {rows(t).map(e=><details key={e.id}><summary>{e.name} · {e.state}</summary><p>{e.step} · {e.who}</p>{e.localKey&&<LocalPreview item={e}/>}</details>)}
 {t.history.map((x,k)=><p key={k}>{x.action} · {x.time}</p>)}
 {t.comments.map((x,k)=><p key={k}>{x}</p>)}
 {r!==3&&<button className="alt" onClick={()=>ask('Clarification',{Question:'notes'},d=>record('Clarification',{comments:[...t.comments,d.Question]}))}>Request clarification</button>}
 </section></div></>
}
