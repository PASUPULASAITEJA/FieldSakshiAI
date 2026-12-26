// Strict, local parsing for the labelled training protocol only.
export function dimensions(input=''){
 const words={thirty:30,twenty:20,eighteen:18}
 const s=input.trim().toLowerCase().replace(/\b(thirty|twenty|eighteen)\b/g,x=>words[x])
   .replace(/పొడవు/g,'length').replace(/వెడల్పు/g,'width').replace(/అడుగులు/g,'ft')
   .replace(/\b(feet|foot)\b/g,'ft').replace(/\b(undi|is|and)\b|ఉంది|[:=]/g,' ')
   .replace(/,\s*(?=[a-z])/g,' ').replace(/\.$/,'').replace(/\s+/g,' ').trim()
 const pair=s.match(/^(?:roof measures )?(\d+(?:\.\d+)?) (?:ft )?(?:by|x|×) (\d+(?:\.\d+)?) ft$/)
 const fields=s.match(/^(?:roof )?(length|width) (\d+(?:\.\d+)?) ft (length|width) (\d+(?:\.\d+)?) ft$/)
 let out=pair?{length:+pair[1],width:+pair[2]}:fields&&fields[1]!==fields[3]?{[fields[1]]:+fields[2],[fields[3]]:+fields[4]}:null
 return out&&out.length>0&&out.width>0&&Number.isFinite(out.length*out.width)?out:null
}
export function needed(c){
 if(['Photo','Photograph'].includes(c.Type))return 'Photograph'
 if(c.Type==='Document')return 'Document'
 if(c.Evidence==='Photo')return 'Photograph'
 if(c.Evidence==='Document')return 'Document'
 if(c.Evidence==='Voice')return 'Voice observation'
 return null
}
export function revise(t,index){
 const old=t.answers||[]
 const affected=(t.attachments||[]).filter(e=>e.index>=index&&!e.retired)
 return {...t,i:index?1:0,answers:old.slice(0,index),declared:false,confirmed:false,review:null,Decision:null,
  expert:(t.expertSteps||[]).some(i=>i<index),expertSteps:(t.expertSteps||[]).filter(i=>i<index),
  attachments:(t.attachments||[]).map(e=>affected.includes(e)?{...e,retired:true,state:'Superseded'}:e),
  resolutions:[...(t.resolutions||[]),{time:new Date().toLocaleString(),issue:'Revised from '+t.protocol[index].Checkpoint,original:old.slice(index),sources:affected.map(e=>e.id)}]}
}
export function missing(t){
 return t.protocol.flatMap((c,i)=>{
 const v=t.answers?.[i]
 if(v==='Not applicable'&&c.Visibility?.startsWith('Previous')&&!c.Visibility.endsWith(t.answers[i-1]))return []
 if(c.Required==='No'&&v==='Optional · skipped')return []
 if(!v||['Optional · skipped','Not applicable'].includes(v))return [c.Checkpoint]
 const kind=needed(c)
 return kind&&!(t.attachments||[]).some(x=>x.index===i&&x.kind===kind&&!x.retired&&x.localKey)?[c.Checkpoint]:[]
 })
}
export function nextAnswers(protocol,previous,value){
 const a=[...previous,value]
 while(a.length<protocol.length){
 const condition=protocol[a.length].Visibility
 if(!condition?.startsWith('Previous')||condition.endsWith(a.at(-1)))break
 a.push('Not applicable')
 }
 return a
}
export function fieldHint(c){
 if(!c)return 'Check each answer and the supporting evidence before submitting.'
 return [c.Instructions,c.Source&&'Source · '+c.Source,c.Unit&&c.Unit!=='None'&&'Unit · '+c.Unit,needed(c)&&'Attach · '+needed(c)].filter(Boolean).join('  /  ')
}

