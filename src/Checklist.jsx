import React, { useState as S } from 'react';
import { roles } from './model';
import { compare, flags, rows } from './domain';
import { Form } from './ui';
import { Facts, Buttons } from './controls';
export default function Checklist({ t, r, update, switchTo, ask, names, go, page }) {
    const [error, E] = S(''), answers = t.answers || [], j = answers.length, c = t.protocol[j], owner = t.i === 12 ? 1 : t.i === 13 ? 2 : t.i === 14 ? 1 : 0;
    function record(action, patch) { E(''); update({ ...t, ...patch, history: [...t.history, { action, role: r, time: new Date().toLocaleString() }] }, action); }
    function submit(e) {
        e.preventDefault();
        const data = new FormData(e.target), file = data.get('file');
        const v = file?.name || data.getAll('answer').join(', ').trim();
        if (!v && c.Required !== 'No')
            return E(c.Retry || 'Provide the requested response.');
        if (c.Validation === 'Positive' && !(+v > 0))
            return E('Enter a positive number.');
        const rules = (t.rules || []).filter(x => x.Status === 'Enabled' && x.Template === t.Template && x.Field === c.Checkpoint && compare(v, x.Operator, x.Value));
        let hit = rules.find(x => x.Action === 'BLOCK' || x.Action === 'CLARIFY');
        if (hit)
            return E(hit.Action + ' · ' + hit.Message);
        const a = [...answers, v || 'Optional · skipped'];
        let next = t.protocol[a.length];
        while (next?.Visibility?.startsWith('Previous') && !next.Visibility.endsWith(a.at(-1))) {
            a.push('Not applicable');
            next = t.protocol[a.length];
        }
        const expert = c.Type === 'Expert review' || c.Escalation === 'Always' || rules.some(x => x.Action === 'ESCALATE');
        record(c.Checkpoint, { answers: a, files: file?.name ? [...t.files, file.name] : t.files, reason: expert ? c.Instructions : t.reason, expert: expert || t.expert, i: next ? 1 : 11 });
    }
    const opts = c?.Options?.split(',').map(x => x.trim()).filter(Boolean) || ['Yes', 'No'];
    const a = answers.slice(-2);
    const calc = a.length === 2 && a.every(x => Number.isFinite(+x)) ? +a[0] * +a[1] : '';
    const required = c?.Required !== 'No';
    const fields = () => {
        switch (c.Type) {
            case 'Photo':
            case 'Photograph':
            case 'Document': return <input name="file" type="file" accept={c.Type === 'Document' ? '.pdf,image/*' : 'image/*'} required={required}/>;
            case 'Dropdown':
            case 'Yes or no': return <select name="answer">{(c.Type === 'Dropdown' ? opts : ['Yes', 'No']).map(x => <option key={x}>{x}</option>)}</select>;
            case 'Multiple choice': return opts.map(x => <label key={x}><input type="checkbox" name="answer" value={x}/>{x}</label>);
            case 'Confirmation': return <label><input name="answer" type="checkbox" value="Confirmed" required={required}/> Confirm</label>;
            case 'Expert review': return <input name="answer" defaultValue="Request human review" readOnly/>;
            case 'Voice observation': return <textarea name="answer" placeholder="Enter simulated transcript" required={required}/>;
            case 'Calculated value': return <input name="answer" readOnly value={calc} placeholder="Two prior numeric inputs required"/>;
            case 'Long text': return <textarea name="answer" required={required}/>;
            default: return <input name="answer" type={c.Type === 'Numeric measurement' ? 'number' : c.Type === 'Date' ? 'date' : 'text'} step="any" required={required}/>;
        }
    };
    return <><small>{t.id} / {t.Template} · {t.city}</small><h2>{t.title}</h2>
 <div className="grid3"><section className="card"><h3>{t.Template}</h3><progress value={j} max={t.protocol.length}/>{t.protocol.map((x, k) => <p key={k}>{k + 1}. {x.Checkpoint} · {answers[k] || 'Pending'}</p>)}<p>{t.Instructions}</p></section>
 <section className="card"><small>GUIDED CHECKLIST · DEMO</small><h3>{c?.Checkpoint || 'Field report'}</h3><p>{c?.Instructions || t.Description}</p>
 {t.i === 15 ? 'Documentation closed' : owner !== r ? <button onClick={() => switchTo(owner)}>Demo Mode · {roles[owner]}</button> : t.i === 13 ? <Form fields={{ review: 'notes', Decision: ['Documentation reviewed', 'Return for evidence'] }} done={d => record('Human review', { ...d, i: d.Decision === 'Return for evidence' ? 8 : 14 })}/> : c ? <form key={j} onSubmit={submit}><p>{c.Type} · {required ? 'Required' : 'Optional'} · {c.Source} {c.Unit}</p><fieldset><legend>Response</legend>{fields()}</fieldset><button>Confirm step</button></form> : t.i === 11 ? <button onClick={() => {
                if (!t.declared || !t.confirmed)
                    return E('Confirm both declarations in Completion review.');
                if (flags(t).length)
                    return E('Resolve evidence concerns before submitting.');
                record('Submitted report', { i: 12 });
            }}>Submit for review</button> : <><button disabled={t.expert && t.i !== 14 || flags(t).length > 0} onClick={() => record('Closed', { i: 15 })}>Close documentation</button><button className="alt" onClick={() => record('Expert requested', { i: 13 })}>Refer to expert</button></>}
 {error && <p role="alert">{error}</p>}
 {r === 0 && t.i < 12 && <Buttons items={{ 'Previous step': j > 0 && (() => record('Revise step', { answers: answers.slice(0, -1), i: 1, confirmed: false, declared: false })), 'Save draft & pause': () => { record('Draft saved', {}); go('My Tasks'); } }}/>}
 {t.review && <p>{names[2]} · {t.review}</p>}{!c && <button className="plain" onClick={() => print()}>Print report</button>}</section>
 <section className="card"><h3>Source history</h3><p>{t.worker} · {t.Site}</p>{rows(t).map(e => <p key={e.id}>{e.id} · {e.name}</p>)}{t.history.map((x, k) => <p key={k}>{x.action} · {x.time}</p>)}{t.comments.map((x, k) => <p key={k}>{x}</p>)}{r !== 3 && <button className="alt" onClick={() => ask('Clarification', { Question: 'notes' }, d => record('Clarification', { comments: [...t.comments, d.Question] }))}>Request clarification</button>}</section></div></>;
}
