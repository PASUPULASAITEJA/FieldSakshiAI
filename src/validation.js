export function problem(step,value,answers,files){
 const v=String(value??'').trim()
 if(!v)return 'Observation required'
 if(v.startsWith('EXCEPTION:')){
  return /^EXCEPTION: /u.test(v)&&Array.from(v.slice(11).trim()).length>=10?'':'Explain the exception in at least 10 characters after EXCEPTION: '
 }
 if(step.startsWith('[evidence] ')&&!files.length)return 'Attach a file to this assignment.'
 const range=step.match(/^\[range:(-?\d+\.?\d*):(-?\d+\.?\d*)\] /)
 if(range||step.startsWith('[number] ')){
  if(!/^-?\d+(\.\d+)?$/.test(v))return 'Enter a number without units.'
  if(range&&(+v<+range[1]||+v>+range[2]))return 'Expected '+range[1]+' to '+range[2]+'.'
 }
 const ref=step.match(/^\[match:(\d{1,2})\] /)
 if(ref&&v!==answers[+ref[1]]?.trim())return 'Different from checkpoint '+ref[1]+'.'
 return ''
}
export function validateSteps(steps){
 if(!steps?.length||steps.length>40||steps.some(s=>s.length>300))return 'Use 1–40 checkpoints with up to 300 characters each.'
 for(const [i,s] of steps.entries()){
  if(!/^\[(number|range|match|evidence)\b/.test(s))continue
  if(/^\[(number|evidence)\] \S/.test(s))continue
  const ref=s.match(/^\[match:(\d{1,2})\] \S/)
  if(ref&&+ref[1]>0&&+ref[1]<=i)continue
  const b=s.match(/^\[range:(-?\d+\.?\d*):(-?\d+\.?\d*)\] \S/)
  if(b&&+b[1]<=+b[2])continue
  return 'Check the rule on line '+(i+1)+'. Match rules must reference an earlier line.'
 }
}
