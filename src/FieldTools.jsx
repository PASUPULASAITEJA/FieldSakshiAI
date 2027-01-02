import React,{useEffect,useRef,useState} from 'react'
export function Rules(){
 return <details><summary>Validation rules and examples</summary>
 <p>Use one prefix per line. A plain line requires text. Match compares the exact text with an earlier line. Evidence applies to the assignment.</p>
 <pre>{['[number] Expected quantity','[match:1] Verified quantity','[range:0:100] Charge percentage','[evidence] Describe supporting evidence'].join('\n')}</pre>
 <p>For genuine discrepancies, record EXCEPTION: followed by the observed value and at least ten characters of explanation. Reviewers see a warning.</p></details>
}
export function Recorder({onReady}){
 const rec=useRef(null),timer=useRef(null),[recording,R]=useState(false),[clip,C]=useState(null),[err,E]=useState('')
 useEffect(()=>()=>{clearTimeout(timer.current);if(rec.current){rec.current.onstop=null;rec.current.stream.getTracks().forEach(t=>t.stop())}},[])
 useEffect(()=>()=>{if(clip)URL.revokeObjectURL(clip.url)},[clip])
 async function start(){
  E('')
  let stream
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   const m=rec.current=new MediaRecorder(stream),parts=[]
   m.ondataavailable=e=>parts.push(e.data)
   m.onstop=()=>{
    clearTimeout(timer.current);stream.getTracks().forEach(t=>t.stop());R(false)
    const file=new File(parts,'voice-'+Date.now()+(m.mimeType.includes('mp4')?'.m4a':'.webm'),{type:m.mimeType})
    C({file,url:URL.createObjectURL(file)})
   }
   m.start();R(true);timer.current=setTimeout(()=>{if(m.state==='recording')m.stop()},60000)
  }catch{stream?.getTracks().forEach(t=>t.stop());E('Microphone unavailable. You can attach an audio file instead.')}
 }
 return <div><button type="button" className="alt" onClick={()=>recording?rec.current.stop():start()}>{recording?'Stop recording':'Record voice note · 60s'}</button>
 {err&&<p>{err}</p>}{clip&&<><audio controls src={clip.url}/><div className="row"><button onClick={()=>onReady(clip.file,()=>C(null))}>Attach voice note</button><button className="alt" onClick={()=>C(null)}>Discard recording</button></div></>}</div>
}
export function Media({attach}){
 const [msg,M]=useState('')
 async function inspect(file){
  M('')
  if(!file)return
  if(file.size>2097152)return M('Too large. Choose a file up to 2 MiB.')
  if(!file.type.startsWith('image/'))return
  try{
   const img=await createImageBitmap(file),c=document.createElement('canvas')
   c.width=c.height=64
   const ctx=c.getContext('2d')
   ctx.drawImage(img,0,0,64,64)
   const pixels=ctx.getImageData(0,0,64,64).data
   let total=0
   for(let i=0;i<pixels.length;i+=4)total+=(pixels[i]+pixels[i+1]+pixels[i+2])/3
   const l=total/4096
   M(img.width+' × '+img.height+' · '+(Math.min(img.width,img.height)<400?'Low resolution. Consider retaking.':l<40?'Dark image. Check lighting.':l>240?'Very bright image. Check exposure.':'Review legibility before attaching.'))
   img.close()
  }catch{M('Cannot preview this image. Check the original file.')}
 }
 return <><form onSubmit={e=>{e.preventDefault();const f=e.target;attach(f.elements.media.files[0],()=>{f.reset();M('')})}}>
 <label>Photo, document or audio · 2 MiB maximum<input type="file" name="media" required accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,audio/*" onChange={e=>inspect(e.target.files[0])}/></label>
 {msg&&<small>{msg}</small>}<button>Attach evidence</button></form><Recorder onReady={attach}/></>
}
