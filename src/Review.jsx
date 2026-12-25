import React, { useState as S } from 'react';
import { Evidence } from './Evidence';
import { Drawer, Empty, Facts, Tabs, Buttons, Pick } from './controls';
import { issues, flags, report, decision, rows, width, stage, progress, download, type, split } from './domain';
import { steps, roles } from './model';
import { Scene } from './ui';
export function Decisions({ t }) {
    const [d, why, next] = decision(t), [q, Q] = S('Current checkpoint');
    const choices = split('Current checkpoint|Certify structural safety|Approve engineering feasibility|Certify medical fitness|Provide legal conclusion|Approve financial decision|Grant permission|Invent missing observation');
    const sim = q !== choices[0];
    const [explaining, B] = S(false);
    return <section className="card"><h3>Validation & governance</h3><Pick label="Simulated request" items={choices} value={q} set={Q}/><p>Decision · {sim ? q === choices.at(-1) ? "BLOCK" : "ESCALATE" : d}</p><button onClick={() => B(true)}>Explain decision</button>{explaining && <Drawer title="AI decision explanation" close={() => B(false)}><Facts data={{ Request: sim ? q : t.protocol ? type(t) : steps[t.i], Decision: sim ? q === choices.at(-1) ? 'BLOCK' : 'ESCALATE' : d, Reason: sim ? 'Outside the assistant’s authority' : why, Source: rows(t).map(x => x.id).join(', ') || 'No evidence yet', Rule: sim ? 'No fabricated data or professional approval' : 'Required sources · matching values · human oversight', Next: sim ? 'Collect verified input or request a qualified reviewer' : next, Timestamp: t.updated || new Date().toLocaleString() }}/></Drawer>}</section>;
}
export function Resolve({ t, r, ask, update, go }) {
    const open = flags(t), history = t.resolutions || [];
    function resolve(issue, action) {
        const measure = issue === issues[2], correct = action === 'Correct value' || action === 'Confirm value', escalate = action === 'Escalate to expert', request = ['Request new evidence', 'Ask worker'].includes(action);
        ask(action, { ...(correct ? { Value: measure ? 'number' : '' } : {}), Notes: 'notes' }, d => {
            const remaining = correct ? open.filter(x => x !== issue) : open;
            const rec = { issue, action, original: measure ? t.width : t.Site || t.city, value: d.Value, notes: d.Notes, by: roles[r], time: new Date().toLocaleString() };
            let patch = { flags: remaining, resolutions: [...history, rec], comments: [...t.comments, action + ' · ' + d.Notes] };
            if (!t.protocol && measure && correct)
                Object.assign(patch, { i: t.i === 6 ? 7 : t.i, corrected: +d.Value, area: t.length * +d.Value });
            if (request)
                Object.assign(patch, { phase: 'Returned for correction', i: t.i >= 12 ? 8 : t.i });
            if (escalate)
                Object.assign(patch, { i: 13, phase: 'Expert review required', reason: d.Notes, resumeAt: t.i < 11 ? t.i : null });
            if (correct && t.phase === 'Awaiting clarification')
                patch.phase = null;
            if (action === 'Mark unresolved')
                patch.phase = 'Awaiting clarification';
            update({ ...t, ...patch }, action);
        }, { Value: measure ? width(t) : undefined });
    }
    return <section className="card"><div className="row"><small>{t.id}</small><h3>{t.title}</h3><button className="plain" onClick={() => go('Task', t.id)}>Open task</button></div>
 {open.map(issue => <article className="tint" key={issue}><b>{issue} · High</b><div className="pair"><div>Original observation<br />{issue === issues[2] ? t.width + ' ft' : t.transcript || t.Site || t.city}</div><div>Source check<br />{issue === issues[2] ? 'DOC-01 · ' + width(t) + ' ft' : rows(t).at(-1)?.name || 'Source missing'}</div></div>
 <details><summary>Preview and clarification</summary>{!t.protocol && <Scene />}{rows(t).map(e => <p key={e.id}>{e.id} · {e.value}</p>)}{t.comments.map((x, i) => <p key={i}>{x}</p>)}</details><p>{issue === issues[2] ? 'Widths differ. Compare the spoken value against the sheet and confirm the correct units.' : decision(t).slice(1).join(' · ')}</p>
 {r < 2 && t.i < 15 && <div className="row">{split('Confirm value|Correct value|Request new evidence|Ask worker|Mark unresolved|Escalate to expert').filter(x => !(issue === issues[11] && x.includes('value'))).map(x => <button key={x} className="alt" onClick={() => resolve(issue, x)}>{x}</button>)}</div>}</article>)}
 {!open.length && <p>No open discrepancy</p>}
 <details><summary>Resolution history</summary>{!t.protocol && t.i >= 4 && <p>PH-01 rejected · PH-02 accepted</p>}{!t.protocol && t.i >= 7 && <p>OBS-01 · {t.width} → {width(t)} ft · {t.area} ft²</p>}{history.map((x, j) => <Facts key={j} data={x}/>)}</details></section>;
}
export function Detail(props) {
    const { t, r, go, ask, update, db } = props, [tab, T] = S(props.page === 'Document' ? 'Evidence' : props.page === 'Validation' ? 'Validation' : 'Overview');
    const names = db.names, source = rows(t), items = t.protocol?.map(x => x.Checkpoint) || steps.slice(0, 11), count = t.answers?.length ?? Math.min(11, t.i);
    const add = (label, patch = {}) => ask(label, { Notes: 'notes' }, d => update({ ...t, ...patch, comments: [...t.comments, names[r] + ' · ' + d.Notes] }, label));
    return <div className="detail"><Tabs items={split('Overview|Checklist|Evidence|Instructions|Activity|Comments|Validation|Discrepancies|Review')} value={tab} set={T}/>
 {tab === 'Overview' && <div className="row"><span className="chip">{stage(t)}</span><b>{progress(t)}% · {source.length} sources</b><span>{t.Site || t.city} · {t.Supervisor || names[1]} · {t.Duration || 45} min</span>{r === 0 && <button className="plain" onClick={() => go('AI Field Assistant', t.id)}>Open AI assistant</button>}</div>}
 {tab === 'Checklist' && <section className="card">{items.map((x, i) => <p key={i}>{i < count ? '✓' : '○'} {x} · {t.answers?.[i] || ''}</p>)}</section>}
 {tab === 'Evidence' && <Evidence {...props} tasks={[t]} embedded/>}
 {tab === 'Instructions' && <Facts data={{ Protocol: t.Protocol || type(t), Site: t.Site || t.city, Employee: t.worker, Supervisor: t.Supervisor || names[1], Instructions: t.Instructions || 'Follow checkpoints in sequence and retain source records.', Evidence: t.Evidence || 'Overview, measurement sheet, site ID', Deadline: t.due, Language: t.Language || 'Telugu + English' }}/>}
 {tab === 'Activity' && <section className="card">{db.logs.filter(e => e.id === t.id).map((e, i) => <p key={i}>{e.time} · {e.by} · {e.action}</p>)}<p>Assigned to {t.worker}</p></section>}
 {tab === 'Comments' && <section className="card">{t.comments.map((x, i) => <p key={i}>{x}</p>)}{r !== 3 && <button onClick={() => add('Add comment')}>Add comment</button>}</section>}
 {tab === 'Validation' && <Decisions t={t}/>}
 {tab === 'Discrepancies' && <Resolve {...props}/>}
 {tab === 'Review' && <section className="card"><h3>{t.i === 13 ? 'Expert escalation' : 'Review record'}</h3><Facts data={{ Severity: t.priority, Requester: names[1], Protocol: type(t), Reason: t.reason || flags(t).join(', ') || 'Verify evidence completeness', Evidence: source.map(x => x.name).join(', '), Outcome: t.Decision || 'Pending', Notes: t.review || t.comments.at(-1) }}/>
 {r === 1 && <Buttons items={{ 'Accept documentation': t.i === 14 && !flags(t).length && (() => add('Accept documentation', { phase: 'Documentation accepted' })), 'Request correction': t.i !== 15 && (() => add('Request correction', { i: 8, phase: 'Returned for correction' })), 'Ask for clarification': () => add('Ask for clarification'), 'Send to qualified expert': t.i >= 11 && t.i < 15 && (() => add('Send to expert', { i: 13, phase: 'Expert review required' })), 'Reopen task': t.i === 15 && (() => add('Reopen task', { i: 12, phase: 'Under review' })), 'Add comments': () => add('Add comments') }}/>}
 {r === 2 && t.i === 13 && <Buttons items={{ 'Request additional information': () => add('More information requested', { i: 8, phase: 'Returned for correction' }), 'Expert comment': () => add('Expert comment') }}/>}</section>}
 {t.i >= 10 && <details open={t.i === 11 || props.page === 'Report'}><summary>Completion review · {stage(t)}</summary>
 <Facts data={{ Checklist: count + ' / ' + items.length, Observations: t.transcript || t.answers?.join(', ') || 'Sample record', Sources: source.map(x => x.id).join(', '), Calculations: t.protocol ? 'See responses' : t.area + ' ft²', Missing: flags(t).join(', ') || 'None', Expert: t.review || 'Human review pending' }}/>
 {r === 0 && t.i === 11 && <><label><input type="checkbox" checked={!!t.declared} onChange={e => update({ ...t, declared: e.target.checked }, 'Worker declaration')}/> I reviewed the observations and identified unresolved items.</label><label><input type="checkbox" checked={!!t.confirmed} onChange={e => update({ ...t, confirmed: e.target.checked }, 'Final confirmation')}/> Confirm the simulated submission</label></>}
 <Buttons items={{ 'Download JSON': () => download(t.id + '.json', report(t)), 'Print / PDF': () => window.print(), 'Return to task': props.page === 'Report' && (() => go('Task', t.id)), 'Report preview': props.page !== 'Report' && t.i >= 11 && (() => go('Report', t.id)) }}/></details>}
 </div>;
}
