import React,{useState} from 'react'

const examples=[
 ['Construction','Two columns were poured today.','ఈ రోజు రెండు స్తంభాలకు కాంక్రీటు పోశారు.','आज दो स्तंभों की ढलाई हुई।'],
 ['Agriculture','Water reached the third row.','మూడో వరుసకు నీరు చేరింది.','तीसरी कतार तक पानी पहुँच गया।'],
 ['Solar energy','Panel four is shaded.','నాలుగో ప్యానెల్‌పై నీడ ఉంది.','चौथे पैनल पर छाया है।'],
 ['Telecommunications','The antenna cable is loose.','యాంటెన్నా కేబుల్ వదులుగా ఉంది.','एंटीना की केबल ढीली है।'],
 ['Manufacturing','Three parts have scratches.','మూడు భాగాలపై గీతలు ఉన్నాయి.','तीन पुर्जों पर खरोंचें हैं।'],
 ['Insurance','The left door has a dent.','ఎడమ తలుపుపై సొట్ట ఉంది.','बाएँ दरवाज़े पर डेंट है।'],
 ['Healthcare','Five supply boxes arrived.','ఐదు సరఫరా పెట్టెలు వచ్చాయి.','सामग्री के पाँच डिब्बे आए।'],
 ['Logistics','Two packages are missing.','రెండు ప్యాకెట్లు కనిపించడం లేదు.','दो पैकेट गायब हैं।'],
 ['Electrical maintenance','The switch cover is cracked.','స్విచ్ కవర్‌పై పగులు ఉంది.','स्विच के कवर में दरार है।'],
 ['Water infrastructure','Water is leaking near the valve.','వాల్వ్ దగ్గర నీరు కారుతోంది.','वाल्व के पास पानी रिस रहा है।']
]

function Demo(){
 const [sector,pick]=useState(0),[lang,choose]=useState(1),[edits,edit]=useState({})
 const key=sector+'-'+lang
 return <section className="fs-note">
 <p>Practice only. Edits stay here and are never transcribed or saved to your assignment.</p>
 <label>Demo industry<select value={sector} onChange={e=>pick(+e.target.value)}>{examples.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select></label>
 <label>Demo language<select value={lang} onChange={e=>choose(+e.target.value)}><option value="1">English</option><option value="2">తెలుగు</option><option value="3">हिन्दी</option></select></label>
 <label>Editable demo<textarea lang={['','en','te','hi'][lang]} maxLength={4000} value={edits[key]??examples[sector][lang]} onChange={e=>edit({...edits,[key]:e.target.value})}/></label>
 <button onClick={()=>edit({...edits,[key]:undefined})}>Reset example</button>
 </section>
}

function Chat({task,tools,memory,files}){
 const [source,pick]=useState("")
 const saved=memory.get(task.id)
 const prior=saved?.version===task.version?saved:null
 const [step,setStep]=useState(prior?.step??Math.max(1,task.steps.findIndex((_,i)=>!task.answers[i+1])+1))
 const [question,type]=useState(''),[turns,setTurns]=useState(prior?.turns??[])
 function ask(e){
  e.preventDefault()
  tools({action:'chat',source:source||null,task:task.id,version:task.version,step,question,history:turns.slice(-3).map(t=>({step:t.step,question:t.question}))},result=>{
   const updated=[...turns.slice(-5),{question,answer:result.answer,step:result.step}]
   memory.set(task.id,{version:task.version,step:result.step,turns:updated})
   setTurns(updated)
   setStep(result.step)
   type('')
  })
 }
 return <form className="fs-note" onSubmit={ask}>
 <p>Ask about saved observations, progress or the next checkpoint. Only saved records count. Verify before acting.</p>
 <label>Chat checkpoint<select value={step} onChange={e=>{setStep(+e.target.value);memory.set(task.id,{version:task.version,step:+e.target.value,turns})}}>{task.steps.map((s,i)=><option key={i} value={i+1}>{i+1}. {s}</option>)}</select></label>
 <div aria-live="polite">{turns.map((t,i)=><div key={i}><b>{t.question}</b><p>{t.answer}</p></div>)}</div>
 <label>Answer source<select value={source} onChange={e=>pick(e.target.value)}><option value="">Saved assignment</option>{files.filter(f=>/\.(txt|pdf)$/i.test(f.name)).map(f=><option key={f.id} value={f.id}>Search SOP · {f.name}</option>)}</select></label>
 <label>Ask Sakshi<input required maxLength={400} value={question} onChange={e=>type(e.target.value)}/></label>
 <button disabled={!question.trim()}>Ask about assignment</button>
 <button type="button" className="alt" onClick={()=>{memory.delete(task.id);setTurns([]);type('')}}>Clear chat</button>
 </form>
}

export default function WorkerHelp({task,tools,memory,files}){
 const [demo,show]=useState(false),[chat,open]=useState(false)
 return <>
 <details onToggle={e=>show(e.currentTarget.open)}><summary>Demo examples · practice only</summary>{demo&&<Demo/>}</details>
 <details onToggle={e=>open(e.currentTarget.open)}><summary>Ask Sakshi · local Ollama</summary>{chat&&<Chat files={files} memory={memory} key={task.id+':'+task.version} task={task} tools={tools}/>}</details>
 </>
}
