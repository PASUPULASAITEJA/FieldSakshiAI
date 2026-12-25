import React, { useState as S } from 'react';
import { Form } from './ui';
import { compare } from './domain';
import { Pick, Buttons, Facts } from './controls';
const examples = [
    ['Document readability', 'unreadable', 'BLOCK', 'Request a clear replacement.'],
    ['Width conflict', 'different', 'CLARIFY', 'Confirm the source measurement.'],
    ['Mandatory evidence', 'missing', 'BLOCK', 'Collect the missing evidence.'],
    ['Professional certification', 'requested', 'ESCALATE', 'Send to a qualified reviewer.']
];
export function Rules({ db, commit, ask }) {
    const list = db.records['Validation Rules'] || [];
    const [result, R] = S(''), [idx, I] = S(0), [choice, C] = S('Trigger condition'), [editing, E] = S(null);
    const labels = [...new Set(list.map(x => x.Name))];
    const fields = { Name: '', Description: '', Template: db.templates, Field: '', Operator: ['=', '>', '<'], Value: 'number', Group: ['AND', 'OR'], Severity: ['High', 'Medium', 'Low'], Action: ['ALLOW', 'CLARIFY', 'BLOCK', 'ESCALATE'], Message: '', Reviewer: db.names, Status: ['Enabled', 'Disabled'] };
    function save(d) {
        let v = { ...d, Version: list.filter(x => x.Name === d.Name).length + 1 };
        commit({ records: { ...db.records, 'Validation Rules': [v, ...list] } }, 'Validation rule · ' + d.Name + ' v' + v.Version);
        E(null);
    }
    const selected = examples[idx];
    return <div className="two"><section className="card"><h3>{editing ? 'Revise rule' : 'Create rule'}</h3><p>Field must match a numeric checkpoint label. New assignments snapshot enabled rules.</p><Form key={editing?.Name || list.length} fields={fields} done={save} defaults={editing || {}}/></section>
 <section className="card"><small>SIMULATED VALIDATION</small><h3>Protocol examples</h3><Pick label="Rule" items={examples.map(x => x[0])} value={selected[0]} set={v => { I(examples.findIndex(x => x[0] === v)); R(''); }}/><p>If {selected[0].toLowerCase()} is {selected[1]} → {selected[2]}</p><Pick label="Input case" items={['Trigger condition', 'Valid input']} value={choice} set={x => { C(x); R(''); }}/><button onClick={() => R(choice === 'Valid input' ? 'ALLOW · Continue' : selected[2] + ' · ' + selected[3])}>Run condition</button>
 {result && <div role="status" className="tint">{result}</div>}<h3>Configured rules · {labels.length}</h3>{labels.map(name => {
            const versions = list.filter(x => x.Name === name), v = versions[0];
            return <article className="assignment" key={name}><b>{name} · {v.Status}</b><p>If {v.Field} {v.Operator} {v.Value} → {v.Action}</p><Buttons items={{ Edit: () => E(v), 'Test rule': () => ask('Test numeric rule', { Sample: 'number' }, d => R(v.Status === 'Disabled' ? 'Disabled' : compare(d.Sample, v.Operator, v.Value) ? v.Action + ' · ' + v.Message : 'No match')), Toggle: () => save({ ...v, Status: v.Status === 'Enabled' ? 'Disabled' : 'Enabled' }) }}/><details><summary>Version history</summary>{versions.map((x, i) => <Facts key={i} data={x}/>)}</details></article>;
        })}</section></div>;
}
