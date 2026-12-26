import React,{useEffect,useRef,useState as S} from 'react'
import {Mic,Square,Camera,MapPin,Check,ArrowRight,ShieldCheck,Paperclip,ClipboardList,PauseCircle} from 'lucide-react'
import {usePreview} from './controls'
import {capture} from './device'
import {fieldHint,needed,nextAnswers} from './field'
import {compare,day,stage} from './domain'
import './assistant.css'

export function Launch({tasks,go,worker,offline,active}){
 const pending=tasks.filter(t=>t.i<12)
 const [filter,F]=S(''),[q,Q]=S('')
 const list=pending.filter(t=>(filter!=='Custom'||t.protocol)&&(filter!=='Running'||t.i>0)&&[t.id,t.city,t.title].join(' ').toLowerCase().includes(q.toLowerCase()))
 return <div className="field">
 <div className="banner"><div><small>FIELD WORKSPACE · {worker}</small><h2>Choose an assignment</h2><p>Confirm the site before recording an observation.</p></div><span className="chip">{offline?'Offline simulation':'Saved on this device'}</span></div>
 <div className="row tools"><input type="search" aria-label="Find assignment" placeholder="Search by task, site or ID" value={q} onChange={e=>Q(e.target.value)}/>
 {['All','Custom','Running'].map(x=><button key={x} className={(filter||'All')===x?'':'alt'} onClick={()=>F(x)}>{x}</button>)}</div>
 {!list.length&&<p>No matching field tasks. Check My Tasks for review status.</p>}
 <div className="two">{list.sort((x,y)=>Number(y.id===active)-Number(x.id===active)).map(t=><article className="card" key={t.id}>
 <small>{t.id} · {t.protocol?'GUIDED CHECKLIST':'SCRIPTED TRAINING'}</small><h3>{t.title}</h3>
 <p><MapPin/> {t.Site} · {t.city}</p><div className="row"><span className="chip">{stage(t)}</span>{t.priority} · Due {t.due}</div>
 <p>{t.protocol?(t.answers?.length||0)+' / '+t.protocol.length+' checkpoints':'Practice only · fictional evidence'}</p>
 <button onClick={()=>go('AI Field Assistant',t.id)}>{t.i?'Resume assignment':'Start assignment'} <ArrowRight/></button></article>)}</div></div>
}

export function LocalPreview({item}){
 const [blob,B]=S(),[missing,M]=S(false)
 useEffect(()=>{let live=true;capture(item.localKey).then(b=>{if(live){B(b);M(!b)}}).catch(()=>{if(live)M(true)});return()=>{live=false}},[item.localKey])
 return missing?<p role="alert">Local file unavailable. Request a replacement.</p>:blob?<Preview file={blob}/>:<p>Opening local evidence…</p>
}
function Preview({file}){
 const url=usePreview(file)
 return <div className="localfile">{file.type.startsWith('image/')?<img className="preview" src={url} alt="Selected evidence"/>:file.type.startsWith('audio/')?<audio controls src={url}/>:null}
 <a download={file.name} href={url}>{file.name}</a> · {Math.ceil(file.size/1024)} KB</div>
}
function VoiceCapture({onFile,busy}){
 const [state,H]=S('Ready'),[time,T]=S(0),rec=useRef(null),alive=useRef(true)
 useEffect(()=>()=>{alive.current=false;rec.current?.stream.getTracks().forEach(s=>s.stop())},[])
 useEffect(()=>{if(state!=='Recording')return
 const timer=setInterval(()=>T(t=>t+1),1000);return()=>clearInterval(timer)},[state])
 useEffect(()=>{if(time>=90&&rec.current?.state==='recording')rec.current.stop()},[time])
 async function start(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return H('Microphone unavailable. Use an audio file or type your note.')
 H('Waiting for microphone');busy(true)
 let stream
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(!alive.current){stream.getTracks().forEach(s=>s.stop());return}
 const recorder=new MediaRecorder(stream),chunks=[]
 rec.current=recorder
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 recorder.onstop=()=>{
 stream.getTracks().forEach(s=>s.stop())
 if(!alive.current)return
 busy(false)
 if(!chunks.length)return H('No audio captured. Retry.')
 const mime=recorder.mimeType.split(';')[0]
 onFile(new File(chunks,['note-',Date.now(),mime.includes('mp4')?'.m4a':mime.includes('ogg')?'.ogg':'.webm'].join(''),{type:mime}))
 H('Review before saving')
 }
 recorder.start();T(0);H('Recording')
 }catch{stream?.getTracks().forEach(s=>s.stop());busy(false);H('Microphone unavailable. Check permission or use manual entry.')}
 }
 return <div className="voicebox"><small>OPTIONAL DEVICE RECORDING</small>
 <p>Record only with permission. Use fictional data. No cloud transcription. Type the observation below.</p>
 <button type="button" disabled={state==='Waiting for microphone'} onClick={state==='Recording'?()=>rec.current?.stop():start}>{state==='Recording'?<><Square/> Stop · {time}s</>:<><Mic/> Record voice note</>}</button><p role="status">{state}</p></div>
}

export function Checkpoint({t,db,update,go,ask}){
 const answers=t.answers||[],index=answers.length,c=t.protocol[index],kind=needed(c)
 const key='org:'+db.org+':'+t.id+':'+index
 const [draft,D]=S({}),[ready,R]=S(false),[error,E]=S(''),[busy,B]=S(false),[saving,W]=S(false),[saved,H]=S(''),[help,A]=S(false)
 const pending=useRef(Promise.resolve(true))
 useEffect(()=>{let alive=true
 capture(key).then(x=>{if(alive){D(x||{});R(true);if(x)H('Draft restored')}}).catch(()=>{R(true);E('Device storage unavailable. Drafts cannot be saved.')})
 return()=>{alive=false}},[key])
 function change(patch){
 const next={...draft,...patch};D(next);E('');H('Saving…')
 pending.current=pending.current.then(()=>capture(key,next)).then(()=>{H('Draft saved locally');return true}).catch(()=>{H('Draft save failed');return false})
 }
 const file=draft.file,answer=draft.answer||'',isFile=['Photo','Photograph','Document'].includes(c.Type),voice=c.Type==='Voice observation'||kind==='Voice observation'
 const choices=c.Type==='Yes or no'?['Yes','No']:c.Options?.split(',').map(x=>x.trim()).filter(Boolean)||[]
 const calc=answers.slice(-2)
 const computed=calc.length===2&&calc.every(x=>String(x).trim()&&Number.isFinite(+x))?calc[0]*calc[1]:null
 const input= c.Type==='Calculated value'?String(computed??''):c.Type==='Expert review'?'Qualified reviewer required':answer
 function choose(f){
 if(!f)return
 const acceptable=kind==='Voice observation'||(!kind&&voice)?f.type.startsWith('audio/'):['image/jpeg','image/png','image/webp'].includes(f.type)||(kind==='Document'&&f.type==='application/pdf')
 if(!acceptable||!f.size||f.size>12*1024*1024){change({file:null});return E('Select a supported, non-empty file up to 12 MB.')}
 change({file:f})
 }
 async function submit(ev){
 ev.preventDefault();if(busy||saving)return
 const value=(isFile?file?.name:input)?.trim()||''
 const skip=c.Required==='No'&&!value&&!file
 if(!skip&&kind&&!file)return E('Attach the required '+kind.toLowerCase()+' before confirming.')
 if(!skip&&!value)return E(c.Type==='Calculated value'?'Two preceding numeric answers are required. Ask your supervisor to check the protocol.':c.Retry||'Enter your observation first.')
 if(!skip&&c.Type==='Numeric measurement'&&!Number.isFinite(Number(value)))return E('Enter a valid number.')
 if(!skip&&c.Validation==='Positive'&&!(+value>0))return E(c.Retry||'Enter a positive value.')
 const rules=skip?[]:(t.rules||[]).filter(x=>x.Status==='Enabled'&&x.Template===t.Template&&x.Field===c.Checkpoint&&compare(value,x.Operator,x.Value))
 const stop=rules.find(x=>x.Action==='BLOCK')||rules.find(x=>x.Action==='CLARIFY')
 if(stop)return E(stop.Action+' · '+stop.Message)
 const expert=!skip&&(c.Type==='Expert review'||c.Escalation==='Always'||rules.some(x=>x.Action==='ESCALATE'))
 const a=nextAnswers(t.protocol,answers,value||'Optional · skipped')
 W(true)
 try{
 await pending.current
 const attachments=[...(t.attachments||[])]
 let id
 if(file){
 id=crypto.randomUUID()
 const localKey=key+':'+id
 await capture(localKey,file)
 attachments.push({id,index,task:t.id,localKey,step:c.Checkpoint,kind:kind||'Voice observation',name:file.name,who:t.worker,value,date:day(),time:new Date().toLocaleString(),state:'Awaiting review',quality:'Unchecked',bytes:file.size})
 }
 const done=a.length===t.protocol.length
 update({...t,answers:a,attachments,expert:expert||t.expert,expertSteps:expert?[...(t.expertSteps||[]),index]:t.expertSteps,reason:expert?c.Instructions:t.reason,
 i:done?11:1,declared:false,confirmed:false,history:[...t.history,{role:0,time:new Date().toLocaleString(),action:c.Checkpoint,index,value,unit:c.Unit,source:id,method:file?'Device attachment':'Manual entry'}]},'Confirmed · '+c.Checkpoint)
 capture(key,null).catch(()=>{})
 }catch{E('The file could not be saved on this device. Retry before leaving.')}finally{W(false)}
 }
 if(!ready)return <p role="status">Restoring checkpoint…</p>
 return <div className="field">
 <div className="stephead"><small><ClipboardList/> STEP {index+1} OF {t.protocol.length}</small><span>{c.Required==='No'?'Optional':'Required'}</span></div>
 <progress max={t.protocol.length} value={index}/>
 <h3>{c.Checkpoint}</h3><p>{fieldHint(c)}</p>
 <form onSubmit={submit}>
 {voice&&<VoiceCapture busy={B} onFile={choose}/>}
 {(kind||voice)&&<div className="filearea"><label>{kind==='Photograph'?<Camera/>:<Paperclip/>} {kind||'Optional audio'} · up to 12 MB<input key={file?.name||'none'} type="file" accept={voice&&!['Photograph','Document'].includes(kind)?'audio/*':kind==='Document'?'.pdf,image/jpeg,image/png,image/webp':'image/jpeg,image/png,image/webp'} onChange={e=>choose(e.target.files[0])}/></label>
 {kind==='Photograph'&&<label>Take photo<input type="file" capture="environment" accept="image/*" onChange={e=>choose(e.target.files[0])}/></label>}
 {file&&<><Preview file={file}/><button className="plain" type="button" onClick={()=>change({file:null})}>Remove and retry</button></>}</div>}
 {!isFile&&<fieldset><legend>{voice?'Observation in your own words':'Response'} {c.Unit&&c.Unit!=='None'?'('+c.Unit+')':''}</legend>
 {['Yes or no','Dropdown'].includes(c.Type)?<select aria-label="Response" value={answer} onChange={e=>change({answer:e.target.value})}><option value="">Choose a value</option>{choices.map(x=><option key={x}>{x}</option>)}</select>:
 c.Type==='Multiple choice'?choices.map(x=><label key={x}><input type="checkbox" checked={(draft.choices||[]).includes(x)} onChange={e=>{const chosen=e.target.checked?[...(draft.choices||[]),x]:draft.choices.filter(y=>y!==x);change({choices:chosen,answer:chosen.join(', ')})}}/>{x}</label>):
 c.Type==='Confirmation'?<label><input type="checkbox" checked={!!answer} onChange={e=>change({answer:e.target.checked?'Confirmed':''})}/> Confirm observation</label>:
 ['Voice observation','Long text'].includes(c.Type)?<textarea aria-label="Manual observation" name="answer" value={answer} onChange={e=>change({answer:e.target.value})}/>:<input aria-label="Response" name="answer" value={input} type={c.Type==='Date'?'date':c.Type==='Numeric measurement'?'number':'text'} step="any" readOnly={['Calculated value','Expert review'].includes(c.Type)} onChange={e=>change({answer:e.target.value})}/>}</fieldset>}
 <div role="status">{saved||'Device only · No server sync'}</div>
 {error&&<strong role="alert">{error}</strong>}
 <button disabled={busy||saving}><Check/> Confirm step</button></form>
 <button className="alt" disabled={busy||saving} onClick={async()=>{if(await pending.current){update(t,'Draft saved');go('My Tasks')}else E('Draft not saved. Check storage and retry.')}}><PauseCircle/> Save draft & pause</button>
 <button className="plain" onClick={()=>A(!help)}><ShieldCheck/> Need guidance?</button>
 {help&&<div className="tint"><b>Protocol guidance</b><p>{c.Retry||'If you cannot verify the answer, leave it open and request clarification.'}</p><p>Professional approvals require a qualified human reviewer.</p>
 <button type="button" onClick={()=>ask('Request supervisor help',{Question:'notes'},d=>update({...t,comments:[...t.comments,t.worker+' · '+c.Checkpoint+' · '+d.Question]},'Clarification requested'))}>Ask supervisor</button></div>}
 </div>
}

