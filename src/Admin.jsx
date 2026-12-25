import React, { useState as S } from 'react';
import { roles, menus } from './model';
import { split, download, compare, day } from './domain';
import { Form } from './ui';
import { Pick, Tabs, Drawer, Empty, Buttons, Facts } from './controls';
export function Audit({ db }) {
    const logs = [...db.logs, { event: 'EV-INIT', by: db.names[4], action: 'Organisation provisioned', role: roles[4], at: day(), time: day(), reason: 'Demo setup' }];
    const [q, Q] = S(''), [person, P] = S('All users'), [action, A] = S('All actions'), [start, F] = S(''), [end, E] = S(''), [view, V] = S('Timeline'), [sel, H] = S(null);
    const a = logs.filter(x => (!start || x.at?.slice(0, 10) >= start) && (!end || x.at?.slice(0, 10) <= end) && (person === 'All users' || x.by === person) && (action === 'All actions' || x.action === action) && JSON.stringify(x).toLowerCase().includes(q.toLowerCase()));
    return <section className="card"><div className="filters"><label>Search audit<input type="search" value={q} onChange={e => Q(e.target.value)}/></label><label>From<input type="date" onChange={e => F(e.target.value)}/></label><label>Through<input type="date" onChange={e => E(e.target.value)}/></label><Pick label="Actor" items={['All users', ...new Set(logs.map(x => x.by))]} set={P} value={person}/><Pick label="Action" items={['All actions', ...new Set(logs.map(x => x.action))]} set={A} value={action}/></div><div className="row"><Tabs items={['Timeline', 'Table']} value={view} set={V}/><button disabled={!a.length} onClick={() => download('audit.csv', a)}>Export mock CSV</button></div>
 {!a.length && <Empty />}<div className={view === 'Timeline' ? 'timeline' : ''}>{a.map((x, j) => <button key={j} className="entry" onClick={() => H(x)}><small>{x.event || j}</small><b>{x.action}</b>{x.by} · {x.id} · {x.time}</button>)}</div>{sel && <Drawer title="Audit event" close={() => H(null)}><Facts data={sel}/></Drawer>}</section>;
}
export const member = (db, i) => ({ Name: db.names[i], Role: roles[i] || roles[0], Email: 'user' + i + '@demo.invalid', Department: 'Field services', Supervisor: db.names[1], Access: 'Active', ...db.members?.[i] });
export function Team({ db, ask, commit, r }) {
    const [q, Q] = S(''), [person, P] = S(null);
    const fields = { Name: '', Email: 'email', Role: roles, Department: ['Field services', 'Quality assurance', ...(db.records.Departments || []).map(x => x.Department)], Supervisor: db.names, Access: ['Invited', 'Active', 'Inactive'] };
    function change(i, d) {
        if (db.names.some((x, j) => x === d.Name && j !== i))
            return alert('Use a unique demo employee name.');
        let names = [...db.names], prior = names[i];
        names[i] = d.Name;
        commit({ members: { ...db.members, [i]: d }, names, tasks: db.tasks.map(t => ({ ...t, worker: t.worker === prior ? d.Name : t.worker, Supervisor: prior && t.Supervisor === prior ? d.Name : t.Supervisor })) }, (prior ? 'Updated employee ' : 'Invited employee ') + d.Name);
        P(null);
    }
    return <section className="card"><div className="row"><input type="search" aria-label="Find employee" placeholder="Name or department" onChange={e => Q(e.target.value)}/>{r === 4 && <button onClick={() => ask('Invite demo employee', fields, d => change(db.names.length, d))}>Invite employee</button>}</div>
 {db.names.map((x, i) => { let d = member(db, i); return JSON.stringify(d).toLowerCase().includes(q.toLowerCase()) && <button className="entry" key={i} onClick={() => P(i)}><small>EMP-{i + 101}</small><b className="grow">{x}</b>{d.Role} · {d.Department}<span className="chip">{d.Access}</span></button>; })}
 {person != null && <Drawer title="Employee profile" close={() => P(null)}><Facts data={member(db, person)}/>{r === 4 && <Buttons items={{ 'Edit employee': () => { P(null); ask('Employee details', fields, d => change(person, d), member(db, person)); }, 'Activate / deactivate': () => change(person, { ...member(db, person), Access: member(db, person).Access === 'Active' ? 'Inactive' : 'Active' }) }}/>}<h3>Activity history</h3><p>Member of {db.name}</p>{db.logs.filter(x => x.by === db.names[person] || x.action.includes(db.names[person])).map((x, j) => <p key={j}>{x.time} · {x.action}</p>)}</Drawer>}</section>;
}
export function Permissions() {
    const labels = split('View assigned tasks|View team tasks|Create tasks|Assign tasks|Upload evidence|Review reports|Resolve discrepancies|Manage escalations|Manage templates|Manage policies|View analytics|Manage users|Access audit logs');
    const allow = ['012', '13', '1', '1', '0', '12', '01', '12', '4', '4', '13', '4', '4'];
    return <section className="card"><p>Demo role matrix · UI scope only. No production access control.</p><div className="scroll"><table><thead><tr><th>Permission</th>{roles.map(x => <th key={x}>{x}</th>)}</tr></thead><tbody>{labels.map((x, i) => <tr key={x}><th>{x}</th>{roles.map((v, j) => <td key={v}>{allow[i].includes(j) ? 'Yes' : '—'}</td>)}</tr>)}</tbody></table></div></section>;
}
export const kinds = split('Short text|Long text|Numeric measurement|Date|Dropdown|Multiple choice|Yes or no|Photograph|Document|Voice observation|Confirmation|Calculated value|Expert review');
export const publishable = db => db.templates.filter(x => !db.versions?.[x] || db.versions[x][0]?.Status === 'Published');
export function Builder({ db, commit, ask, page, go, state, set }) {
    const [selected, T] = S(db.templates.includes(state?.template) ? state.template : db.templates[0]), [preview, P] = S(false), [target, H] = S(null);
    const ver = db.versions || {}, versions = ver[selected] || [], current = versions[0] || { Name: selected, Status: 'Published', Version: 1, Industry: 'Sample field operations', Description: 'Site record and supporting evidence', Duration: 45, Role: roles[0], Language: 'English', Instructions: 'Follow the approved site checklist', Protocol: 'Sample protocol' };
    const fields = { Name: '', Industry: '', Description: 'notes', Version: 'number', Duration: 'number', Role: roles, Language: ['English', 'Telugu'], Instructions: 'notes', Protocol: '', Status: ['Draft', 'Published', 'Archived'] };
    const list = (db.records['Checklist Builder'] || []).filter(x => x.Template === selected).reverse();
    function save(d, existing = false) {
        if (!target && db.templates.includes(d.Name) && !existing)
            return alert('Choose a new template name or edit the existing version.');
        const old = ver[d.Name] || (db.templates.includes(d.Name) ? [current] : []);
        const item = { ...d, Version: Math.max(+d.Version, (+old[0]?.Version || 0) + 1), time: new Date().toLocaleString() };
        const copied = d.Name !== selected && d.Name.startsWith(selected + ' copy ') ? list.map(x => ({ ...x, Template: d.Name })).reverse() : [];
        commit({ records: copied.length ? { ...db.records, 'Checklist Builder': [...copied, ...(db.records['Checklist Builder'] || [])] } : db.records, templates: [...new Set([...db.templates, d.Name])], versions: { ...ver, [d.Name]: [item, ...old] } }, 'Template ' + d.Name + ' · ' + item.Status);
        T(d.Name);
        set({ template: d.Name });
        H(null);
    }
    function checkpoint(items) {
        const others = (db.records['Checklist Builder'] || []).filter(x => x.Template !== selected);
        commit({ records: { ...db.records, 'Checklist Builder': [...items].reverse().concat(others) } }, 'Checklist modified · ' + selected);
    }
    const sf = { Checkpoint: '', Type: kinds, Instructions: 'notes', Required: ['Yes', 'No'], Evidence: split('None|Photo|Document|Voice|Text'), Unit: ['None', 'ft', 'm', 'kg', 'kWh', 'count'], Validation: ['Required value', 'Positive', 'Non-empty', 'None'], Visibility: ['Always', 'Previous answer is Yes', 'Previous answer is No'], Source: ['Worker', 'Document', 'Camera', 'Calculation'], Retry: '', Escalation: ['Never', 'Failed validation', 'Always'], Options: '' };
    const base = { Instructions: 'Record a verified observation', Retry: 'Check the source and retry', Options: 'Yes,No' };
    return <><div className="card"><div className="row"><Pick label="Template" value={selected} items={db.templates} set={x => { T(x); set({ template: x }); H(null); }}/><span className="chip">{current.Status} · v{current.Version}</span><button onClick={() => P(true)}>Preview worker experience</button><button className="alt" onClick={() => go(page === 'Checklist Builder' ? 'Task Templates' : 'Checklist Builder')}>{page === 'Checklist Builder' ? 'Task Templates' : 'Checklist Builder'}</button></div></div>
 {page === 'Task Templates' ? <div className="two"><section className="card"><h3>{target ? 'Edit template' : 'Create template'}</h3><Form key={target || 'new'} fields={fields} defaults={target ? current : { Duration: 45, Instructions: 'Follow the field protocol', Protocol: 'Local demo protocol' }} done={save}/></section>
 <section className="card"><h3>{selected}</h3><Facts data={current}/><Buttons items={{ Edit: () => H(selected), Duplicate: () => save({ ...current, Name: selected + ' copy ' + db.templates.length, Version: 1, Status: 'Draft' }), 'Save draft': () => save({ ...current, Status: 'Draft' }, true), 'Publish authorised template': () => ask('Publish demo template', { Authorisation: ['Approved for demo', 'Cancel'] }, d => {
                    if (d.Authorisation !== 'Cancel')
                        save({ ...current, Status: 'Published' }, true);
                }), Archive: () => save({ ...current, Status: 'Archived' }, true) }}/><h3>Version history</h3>{(versions.length ? versions : [current]).map((x, j) => <details key={j}><summary>Version {x.Version} · {x.Status}</summary><Facts data={x}/></details>)}</section></div> :
            <div className="two"><section className="card"><h3>Add checkpoint</h3><p>Use Options for comma-separated choices. Calculations multiply the two preceding numeric responses.</p><Form fields={sf} defaults={base} label="Add step" done={d => checkpoint([...list, { ...d, Template: selected }])}/></section><section className="card"><h3>Protocol order</h3>{!list.length && <p>Uses assignment instructions until custom steps are added.</p>}{list.map((x, j) => <article className="assignment" key={j}><h4>{j + 1}. {x.Checkpoint}</h4>{x.Type} · {x.Required === 'Yes' ? 'Mandatory' : 'Optional'}<Buttons items={{ Edit: () => ask('Edit step', sf, d => checkpoint(list.map((v, k) => k === j ? { ...x, ...d } : v)), x), 'Move up': j > 0 && (() => { let a = list.slice(); a.splice(j, 1); a.splice(j - 1, 0, x); checkpoint(a); }), Remove: () => checkpoint(list.filter((_, k) => j !== k)) }}/></article>)}</section></div>}
 {preview && <Drawer title={selected} close={() => P(false)}><p>{current.Instructions}</p>{(list.length ? list : [{ Checkpoint: 'Assignment instructions', Type: 'Short text' }, { Checkpoint: 'Supporting evidence', Type: 'Photograph' }]).map((x, i) => <label key={i}>{x.Checkpoint} · {x.Type}<input type={['Photograph', 'Document'].includes(x.Type) ? 'file' : 'text'}/></label>)}</Drawer>}</>;
}
