import React,{useEffect,useRef,useState} from 'react'

function wav(samples){
 const buf=new ArrayBuffer(44+2*samples.length),v=new DataView(buf)
 const str=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)))
 str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
 for(const [p,n] of [[4,buf.byteLength-8],[16,16],[24,16000],[28,32000],[40,buf.byteLength-44]])v.setUint32(p,n,true)
 for(const [p,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(p,n,true)
 samples.forEach((s,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,s))*32767,true))
 return new Blob([buf],{type:'audio/wav'})
}

export default function Dictation({task,command,insert}){
 const [language,setLanguage]=useState('en')
 const [step,S]=useState(1),[drafts,setDrafts]=useState({}),[mode,M]=useState('idle'),[error,E]=useState('')
 const draftKey=step+':'+language
 const text=drafts[draftKey]??''
 function T(value){
  setDrafts(previous=>({...previous,[draftKey]:typeof value==='function'?value(previous[draftKey]??''):value}))
 }
 const sending=useRef(false),paused=useRef(false)
 const recognized=useRef(false)
 const current=useRef(null),alive=useRef(true),pending=useRef([])
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false;current.current?.stop(false)}},[])
 async function send(){
  if(sending.current||paused.current)return
  sending.current=true
  E('')
  while(pending.current.length&&alive.current){
   try{
    const r=await command({action:'transcribe',language,task:task.id,audio:pending.current[0]})
    recognized.current=true
    if(alive.current)E('')
    pending.current.shift()
    if(alive.current)T(old=>(old+' '+r.text).trim())
   }catch(e){
    if(e.message.startsWith('No clear speech')){pending.current.shift();if(alive.current&&!recognized.current)E(e.message);continue}
    paused.current=true;if(alive.current)E(e.message);break
   }
  }
  sending.current=false
  if(alive.current&&!current.current)M('idle')
 }
 async function start(){
  recognized.current=false
  E('');M('starting')
  let stream,ctx
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!alive.current){stream.getTracks().forEach(t=>t.stop());return}
   ctx=new AudioContext({sampleRate:16000})
   const source=ctx.createMediaStreamSource(stream),processor=ctx.createScriptProcessor(4096,1,1)
   const data=new Float32Array(960000)
   let count=0,finished=false,timer,offset=0
   function enqueue(){
    if(count>offset)pending.current.push(wav(data.subarray(offset,count)))
    offset=count
    send()
   }
   function stop(upload=true){
    if(finished)return
    finished=true;clearTimeout(timer);processor.onaudioprocess=null
    source.disconnect();processor.disconnect();stream.getTracks().forEach(t=>t.stop());ctx.close()
    current.current=null
    if(!upload)return
    if(count<4800){E('Record at least a second of speech.');M('idle');return}
    M(paused.current?'idle':'transcribing');enqueue()
   }
   current.current={stop}
   processor.onaudioprocess=e=>{
    const a=e.inputBuffer.getChannelData(0).subarray(0,data.length-count)
    data.set(a,count);count+=a.length
    if(count===data.length){stop();return}
    const span=count-offset
    if(span>=16000*5){
     const power=a.reduce((n,v)=>n+v*v,0)/a.length
     if(power<0.00015||span>=16000*12)enqueue()
    }
   }
   source.connect(processor);processor.connect(ctx.destination)
   timer=setTimeout(()=>stop(),60000);M('recording')
  }catch{stream?.getTracks().forEach(t=>t.stop());ctx?.close();E('Microphone unavailable. Check permission or type the observation.');M('idle')}
 }
 return <section className="fs-note"><b>Voice dictation · Whisper</b>
 <small>Record up to 60 seconds. Audio goes to the local server for transcription in short segments. Review the draft before saving.</small>
 <label>Spoken language<select value={language} disabled={mode!=='idle'||!!pending.current.length} onChange={e=>{setLanguage(e.target.value);E('')}}>
  <option value="en">English</option>
  <option value="te" lang="te">తెలుగు (Telugu)</option>
  <option value="hi" lang="hi">हिन्दी (Hindi)</option>
 </select></label>
 <label>Target checkpoint<select value={step} disabled={mode!=='idle'||!!pending.current.length} onChange={e=>{S(+e.target.value);E('')}}>{task.steps.map((s,i)=><option key={i} value={i+1}>{i+1}. {s}</option>)}</select></label>
 {Object.keys(drafts).some(key=>key!==draftKey&&drafts[key])&&<small>Other drafts are kept separately. Switch back to their checkpoint and language to review them.</small>}
 <div className="row">{mode==='recording'?<button type="button" onClick={()=>current.current.stop()}>Stop and transcribe</button>:<button type="button" disabled={mode!=='idle'||!!pending.current.length} onClick={start}>{mode==='idle'?'Dictate observation':mode==='starting'?'Starting microphone…':'Transcribing…'}</button>}
 {mode==='idle'&&error&&pending.current.length>0&&<><button onClick={()=>{paused.current=false;M('transcribing');send()}}>Retry transcription</button><button onClick={()=>{pending.current=[];paused.current=false;E('')}}>Discard audio</button></>}</div>
 {error&&<p role="alert">{error}</p>}
 {text&&<><label>Review transcript<textarea dir="auto" value={text} onChange={e=>T(e.target.value)}/></label><button disabled={mode!=='idle'} onClick={()=>{if(insert(step,text))T('');else E('Observation would exceed 4,000 characters. Shorten the draft.')}}>Append to observation</button></>}
 </section>
}
