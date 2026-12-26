import {dimensions} from './field'
import { width, rows, flags, decision } from './domain';
import React, { useState as S, useEffect } from 'react';
import { Mic, Camera, FileText, CheckCircle, ShieldCheck } from 'lucide-react';
import { Scene, Form } from './ui';
import { roles, actors, advance, status, steps } from './model';
export const files = t => rows(t).map(x => x.id + " · " + x.name);
export function Report({ t }) {
    const rows = [t.id + ' · ' + t.city, status(t.i) + ' · ' + t.title, t.worker + ' · Due ' + t.due, steps.slice(0, t.i).join(' → '), t.transcript || 'Sample observation', t.length + ' × ' + (t.i >= 7 ? width(t) : t.width) + ' = ' + t.area + ' ft²', files(t).join(', '), 'PH-01 rejected, PH-02 accepted', 'OBS-01 ' + t.width + ' ft vs DOC-01 ' + width(t) + ' ft', t.i >= 7 ? 'Width confirmed at ' + width(t) + ' ft' : 'Pending', t.i < 14 ? 'Professional review required' : 'See reviewer notes', t.i >= 10 ? 'Structural question referred. No safety conclusion.' : 'None', t.history.map(x => x.time + ' · ' + x.action).join(' / ') || 'Imported sample', steps[t.i], t.review || 'Awaiting human review'];
    return <section className="card"><small>SIMULATED DOSSIER · {t.id}</small><h2>{t.title}</h2>{'Assignment|Summary|Worker|Checklist|Observations|Calculations|Source evidence|Image quality|Discrepancies|Corrections|Open issues|Expert escalation|History|Next action|Human review'.split('|').map((x, j) => <div key={x}><h4>{j + 1}. {x}</h4><p>{rows[j]}</p></div>)}<button onClick={() => window.print()}>Print / Save PDF</button></section>;
}
function Voice({ confirm, offline, language, t, update }) {
    const [mode, M] = S('Ready'), [sec, T] = S(0), [lang, L] = S(language || 'Telugu + English'), [value, V] = S(t.voiceDraft??(language === 'English' ? 'Roof measures 30 by 20 feet.' : 'Length thirty feet undi, width twenty feet undi.'));
 const parsed=dimensions(value);
    useEffect(() => {
        let a;
        if (mode === 'Listening')
            a = setInterval(() => T(s => s + 1), 1000);
        if (['Processing', 'Speaking'].includes(mode))
            a = setTimeout(() => M('Awaiting confirmation'), 850);
        return () => clearInterval(a);
    }, [mode]);
    return <><select aria-label="Speech language" value={lang} onChange={e => { L(e.target.value); V(e.target.value === 'English' ? 'Roof measures 30 by 20 feet.' : 'Roof length 30 feet, width 20 feet undi.'); }}><option>Telugu + English</option><option>English</option></select><button className={"mic " + (mode === "Listening" ? "listening" : "")} onClick={() => {
            if (mode === 'Listening')
                M('Processing');
            else {
                T(0);
                M('Listening');
            }
        }}><Mic />{mode === 'Listening' ? 'Stop' : 'Simulate speech'}</button><div className="wave">{Array.from({ length: 32 }, (_, i) => <i key={i} style={{ height: 5 + (i * 17 % 30), animationDelay: i * .07 + 's', animationName: mode === 'Listening' ? 'pulse' : 'none' }}/>)}</div><p aria-live="polite">{offline ? 'Connection unavailable' : mode} · {sec}s</p><label>Transcript / manual input<textarea value={value} onChange={e=>{V(e.target.value);update({...t,voiceDraft:e.target.value},"Transcript draft")}}/></label><div className="row">{['Replay', 'Noise', 'Retry', 'Cancel'].map((x, i) => <button className="plain" key={x} onClick={() => M(['Speaking', 'Background noise detected · Speech unclear · Requesting clarification', 'Listening', 'Ready'][i])}>{x}</button>)}</div><div className="tint" aria-live="polite">{parsed?'Check before confirming · Length '+parsed.length+' ft · Width '+parsed.width+' ft':'Missing or ambiguous measurements. Enter both values with units, for example Length 30 ft, width 20 ft. Leave unknown measurements open.'}</div><button disabled={!parsed || !value.trim() || ['Listening', 'Processing'].includes(mode)} onClick={() => confirm({ transcript: value })}>Confirm transcript</button></>;
}
export default function Survey({ t, r, update, go, switchTo, ask, offline, names, page, language }) {
    const i = t.i, owner = actors[i], mine = r === owner, field = r === 0;
    const [view, J] = S(null);
    const act = (data = {}) => {
        if (i === 11 && (!t.confirmed || !t.declared))
            return alert("Review the worker declaration and final confirmation above.");
        if ([11, 14].includes(i) && flags(t).some(x => !x.startsWith("Unresolved professional")))
            return alert("Resolve open evidence issues first.");
        if (i === 13 && data.Decision === "Return for evidence")
            return update({ ...t, ...data, i: 8 }, "Expert requested evidence");
        J(null);
        update(advance(t, r, data), steps[i]);
    };
    const notes = ['Review the assignment and start when ready.', 'Describe the site dimensions in your own words.', 'Capture a wide overview. Try the low-quality sample.', 'Blur detected. Hold steady and retake the overview.', 'Confirm the extracted measurements in feet.', 'Compare the recorded values with DOC-01.', t.width === width(t) ? 'The sheet agrees. Verify the source.' : 'Width conflict. Check the signed sheet before confirming.', 'Run the completeness check.', 'Blocked · A site identifier photograph is missing.', 'Sample question • Is the installation structurally safe?', 'I cannot determine structural safety. A qualified expert must review it. Escalation opened.', 'Review the dossier and send to your supervisor.', 'Review the correction and forward the open structural question.', 'Record your own review. Do not certify safety in this prototype.', 'Read the expert note. Close documentation only.', 'Documentation complete. No technical clearance issued.'];
    const upload = e => {
        let f = e.target.files[0];
        if (f)
            update({ ...t, files: [...t.files, f.name + ' · local metadata'] }, 'Evidence added');
    };
    const comment = () => ask('Add clarification', { Comment: 'notes' }, d => update({ ...t, comments: [...t.comments, names[r] + ' · ' + d.Comment] }, 'Clarification'));
    return <><div className="row"><small>{t.id} / {t.city}</small><span className="chip">{status(i)}</span></div><h2>{t.title}</h2><p>{t.worker} · {t.priority} priority · Due {t.due}</p>
 {page === 'Report' && i >= 11 && <Report t={t}/>}
 <div className="survey"><section className="card"><h3>Checkpoints</h3><progress max="15" value={i}/><p>{i} of 15 complete</p><details open={innerWidth > 850}><summary>Protocol</summary>{steps.slice(0, 15).map((x, j) => <div key={x} className={'step ' + (j === i ? 'now' : '')}>{j < i ? <CheckCircle /> : j + 1} {x}</div>)}</details><p>{t.Instructions || 'Follow the site protocol. Retain source references.'}</p></section>
 <section className="card focus"><small><ShieldCheck /> TRAINING ONLY · SCRIPTED EVIDENCE</small><h3>{steps[i]}</h3><p>{notes[i]}</p>{i >= 2 && i < 5 && <p>I understood {t.length} ft by {t.width} ft. Please confirm at the measurement step.</p>}{i === 6 && <p>Worker clarification · “Sorry, width {width(t)} feet.”</p>}{i === 15 && <small>Task completed</small>}{[2, 3, 4, 8].includes(i) && <div style={{ filter: i === 3 ? 'blur(4px)' : '' }}><Scene /></div>}
 {i >= 5 && <div className="tint"><b>OBS-01 · {t.length} × {t.width} ft</b><p>Original area {t.length * t.width} ft²</p>{i >= 6 && <><b>DOC-01 · Width {width(t)} ft</b><p>Sheet 1 / row 3 · 96% sample confidence</p><strong>{i === 6 && t.width !== width(t) ? 'High · Width must match' : i >= 7 ? 'Confirmed · ' + t.area + ' ft²' : 'Match'}</strong></>}</div>}
 {t.review && <p>Human review · {names[2]} · {t.review}</p>}
 {i < 15 && (mine ? i === 1 ? <Voice t={t} update={update} language={language} confirm={act} offline={offline}/> : i === 4 ? <Form fields={{ length: 'number', width: 'number' }} defaults={t} label={steps[i]} done={d => act({ length: +d.length, width: +d.width })}/> : i === 13 ? <Form fields={{ review: 'notes', Decision: ['Further assessment needed', 'Documentation reviewed', 'Return for evidence'] }} label={steps[i]} done={act}/> : <button onClick={() => act()}>{steps[i]}</button> : <button className="alt" onClick={() => switchTo(owner)}>Demo Mode · Continue as {roles[owner]}</button>)}
 {r === 1 && [12, 14].includes(i) && <button className="alt" onClick={() => ask('Return to worker', { Reason: 'notes' }, d => update({ ...t, i: 8, comments: [...t.comments, d.Reason] }, 'Evidence requested'))}>Request new evidence</button>}
 {field && i < 12 && <><div className="row"><label className="alt"><Camera /> Camera<input type="file" accept="image/*" capture="environment" onChange={upload}/></label><label className="alt"><FileText /> Document<input type="file" onChange={upload}/></label></div><button className="plain" onClick={() => { update(t, 'Draft saved'); go('My Tasks'); }}>Save draft & pause</button></>}
 {i > 0 && <details><summary>Review previous checkpoints</summary><p>{steps[view ?? i]} · {notes[view ?? i]}</p><div className="row"><button disabled={(view ?? i) === 0} onClick={() => J((view ?? i) - 1)}>Previous</button><button disabled={(view ?? i) === i} onClick={() => J((view ?? i) + 1)}>Next</button></div></details>}<hr /><h4>Conversation & activity</h4>{t.history.map((a, j) => <p key={j}>{names[a.role]} · {a.transcript || a.review || a.action} <br />{a.time}</p>)}{t.comments.map((x, j) => <p key={j}>{x}</p>)}{r !== 3 && <button className="plain" onClick={comment}>Clarify / report issue</button>}</section>
 <section className="card"><h3>Evidence · {files(t).length}</h3>{files(t).map(x => <details key={x}><summary>{x}</summary>{x.startsWith('DOC') ? 'Width ' + width(t) + ' ft · Page 1' : x.startsWith('PH') ? <Scene /> : 'File contents are not retained.'}</details>)}<h4>Validation</h4><span className="chip">{decision(t)[0]}</span><p>{i < 4 ? 'Overview required' : i < 9 ? 'Site ID pending' : i < 14 ? 'Expert decision pending' : 'Review recorded'}</p>{i >= 11 && <button className="alt" onClick={() => go('Report', t.id)}>View report</button>}</section></div></>;
}
