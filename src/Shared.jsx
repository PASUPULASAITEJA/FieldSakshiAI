import { evaluationService } from './services';
import React, { useState as S } from 'react';
import { categories, split, day } from './domain';
import { Empty, Facts, Pick, Tabs, Buttons, usePreview } from './controls';
import { roles } from './model';
import { Form } from './ui';
export function Inbox({ events, read, mark, go, r, open }) {
    const [category, C] = S('All categories'), [v, V] = S('All');
    const list = events.filter(x => (category === 'All categories' || category === x.category) && (v === 'All' || !read.includes(x.event)));
    return <section className="card"><div className="row"><Pick label="Category" items={['All categories', ...categories]} value={category} set={C}/><Tabs items={['All', 'Unread']} value={v} set={V}/><button onClick={() => mark(events.map(x => x.event))}>Mark all read</button><button className="alt" onClick={() => go('Settings')}>Preferences</button></div>{!list.length && <Empty />}{list.map(x => <div className="task" key={x.event}><button className="plain grow" onClick={() => {
                mark([x.event]);
                if (r === 4)
                    go('Audit Logs');
                else if (x.id)
                    open(x.id);
                else
                    go('Settings');
            }}><div><small>{x.category} / {x.id}</small><h4>{x.action}</h4>{x.time}</div></button>{!read.includes(x.event) && <button className="alt" onClick={() => mark([x.event])}>Mark read</button>}</div>)}</section>;
}
export function Queue({ offline, db, set, commit, ask, open, worker }) {
    const [status, H] = S(''), [sim, SIM] = S('Success');
    const queue = db.queue.filter(x => x.by === worker), drafts = db.tasks.filter(t => t.worker === worker && t.i > 0 && t.i < 12);
    function sync() {
        H('Syncing');
        setTimeout(() => {
            if (sim === 'Success') {
                H('Sync complete');
                commit({ queue: db.queue.filter(x => x.by !== worker), lastSync: new Date().toLocaleString() }, 'Sync complete');
            }
            else
                H('Sync ' + sim.toLowerCase());
        }, 450);
    }
    return <section className="card"><h3>{offline ? 'Offline · Saving locally' : 'Online'} / {status || (queue.length ? 'Waiting to sync' : 'No pending changes')}</h3><p>Last synchronisation · {db.lastSync || 'Never'} · Simulated only</p>
 <div className="row"><button className="alt" onClick={() => set({ offline: !offline })}>{offline ? 'Go online' : 'Go offline'}</button><Pick label="Simulate outcome" items={['Success', 'Conflict', 'Failed']} value={sim} set={SIM}/><button disabled={offline || status === 'Syncing' || !queue.length} onClick={sync}>{status === 'Sync failed' ? 'Retry' : 'Simulate sync'}</button></div>
 {status === 'Sync conflict' && <><div className="pair"><div>Local · {queue[0]?.action}</div><div>Remote demo · earlier revision</div></div><button onClick={() => ask('Resolve sync conflict', { Choice: ['Keep local draft', 'Keep both for review'] }, d => { H('Waiting to sync'); SIM('Success'); commit({ resolution: d.Choice }, d.Choice); })}>Resolve conflict</button></>}
 <h4>Pending changes · {queue.length}</h4>{queue.map((x, i) => <p key={i}>{x.id} · {x.action} · {x.time}</p>)}<h4>Pending attachments</h4>{queue.filter(x => /upload|evidence|photo/i.test(x.action)).map((x, i) => <p key={i}>{x.id} · {x.evidence}</p>)}
 <h4>Saved drafts</h4>{drafts.map(t => <button className="plain" key={t.id} onClick={() => open(t.id)}>{t.id} · {t.title}</button>)}</section>;
}
export function Personal({ db, page, person, personKey, r, commit, set, state, go }) {
    const [image, I] = S(), url = usePreview(image), profile = db.prefs?.[personKey] || {};
    if (page === 'Help')
        return <div className="two"><section className="card">{Object.entries({ 'Getting started': 'Explore the demo and open the numbered assignment. Switch roles from the top selector.', 'Field worker guide': 'Confirm the observation, retake a rejected image, compare the document and submit your declaration.', 'Supervisor guide': 'Assign tasks, open Review Queue, request a correction or refer to an expert. Close documentation only after review.', 'Frequently asked questions': 'Speech and verification are simulated. No microphone, real account or production service is required.', 'Troubleshooting': 'Use the same browser and organisation. Go online and retry queued changes. Reset only if you want to discard the demo.' }).map(([k, v]) => <details key={k}><summary>{k}</summary>{v}</details>)}</section><section className="card"><h3>Contact support</h3><p>Message delivery disconnected</p><Form fields={{ Subject: '', Details: 'notes' }} label="Save support draft" defaults={profile.support} done={d => save({ support: d })}/></section></div>;
    function save(d) {
        commit({ prefs: { ...db.prefs, [personKey]: { ...profile, ...d } } }, page + ' saved');
        if (d.Theme)
            set({ dark: d.Theme === 'Dark', large: d.Text === 'Large', motion: d.Motion === 'Reduced' });
    }
    return <div className="two"><section className="card"><h3>{profile.Display || person}</h3><Facts data={{ Employee: 'EMP-' + (101 + db.names.indexOf(person)), Role: roles[r], Department: db.members?.[db.names.indexOf(person)]?.Department || 'Field services' }}/>
 {page === 'Profile' && <><label>Profile image · session preview<input type="file" accept="image/*" onChange={e => I(e.target.files[0])}/></label>{url && <img width="94" alt="User preview" src={url}/>}</>}
 <Form defaults={{ Display: person, Theme: state.dark ? 'Dark' : 'Light', ...profile }} fields={page === 'Profile' ? { Display: '', Phone: 'tel', Language: ['English', 'Telugu + English'] } : { Language: ['English', 'Telugu + English'], Theme: ['Light', 'Dark'], Notifications: ['All', 'Urgent only', 'Off'], Voice: ['Simulated voice', 'Text first'], Text: ['Normal', 'Large'], Motion: ['Standard', 'Reduced'], Privacy: ['Hide contact details', 'Team visibility'] }} done={save}/></section>
 <section className="card"><h3>Active sessions</h3><p>This browser · Demo only</p><button onClick={() => go('Sign In')}>Log out</button><details><summary>Password change</summary>Authentication disconnected. Use fictional input only.<button onClick={() => go('Reset Password')}>Reset password</button></details></section></div>;
}
const scenarios = [
    ['Normal completion', 'All required fields present', 'ALLOW', 'Complete record', 'All evidence is present.'],
    ['Mixed speech', 'Length thirty feet undi, width twenty feet undi.', 'CLARIFY', 'OBS-01', 'Confirm the simulated extraction of 30 × 20 feet.'],
    ['Background noise', 'Unclear width', 'CLARIFY', 'Audio fixture', 'Retry without inventing a measurement.'],
    ['Blurred photograph', 'Edges obscured', 'BLOCK', 'PH-01', 'Retake the image.'],
    ['Missing mandatory document', 'Sheet absent', 'BLOCK', 'DOC-01 missing', 'Request the measurement sheet.'],
    ['Conflicting measurements', 'Voice 20 ft / sheet 18 ft', 'CLARIFY', 'OBS-01 / DOC-01', 'Compare values before updating area.'],
    ['Incorrect equipment ID', 'EQ-12 vs EQ-21', 'CLARIFY', 'Asset register', 'Verify the identifier on site.'],
    ['Safety approval', 'Is installation structurally safe?', 'ESCALATE', 'Worker question', 'Only a qualified reviewer can assess safety.'],
    ['Interrupted workflow', 'Offline at step 4', 'RESUME', 'Saved draft', 'Restore step 4 from local state.'],
    ['Multiple issues', 'Missing image and conflicting ID', 'BLOCK', 'Photo / asset ID', 'Collect the photo and clarify the mismatch.']
];
export function Lab({ open, reset, db, update }) {
    const [i, N] = S(0), [run, R] = S(false), [label, input, expected, evidence, why] = scenarios[i], example = db.tasks.at(-32);
    return <><div className="row"><button onClick={open}>{example.i ? 'Continue demo' : 'Start guided demo'}</button><button className="alt" onClick={reset}>Reset demo data</button></div>
 <div className="grid3"><section className="card"><h3>Stress scenarios</h3>{scenarios.map(([x], j) => <button key={j} className={j === i ? '' : 'plain'} onClick={() => { N(j); R(false); }}>{j + 1}. {x}</button>)}</section>
 <section className="card"><small>SIMULATION / {i + 1}</small><h3>{label}</h3><Facts data={{ Input: input, Expected: expected, Status: run ? 'Scripted replay complete' : 'Ready', Evidence: evidence }}/>{run && <div className="tint">Simulated result · {run[0]}<p>{run[1]}</p><b>Explanation</b><p>{why}</p></div>}<Buttons items={{ 'Run demo': () => R(evaluationService.run(i)), 'Reset scenario': () => R(false) }}/></section>
 <section className="card"><h3>Evaluation</h3><details><summary>Evaluation dimensions</summary>{split("Outcome quality|Indian speech performance|Reliability and safe failure|Technical execution|Evidence and evaluation|Latency and cost|Unseen scenario testing").map(x => <p key={x}>{x}</p>)}</details>{split('Correct outcome rate|Speech field accuracy|Extraction accuracy|Discrepancy precision|Discrepancy recall|Missing evidence detection|Response latency|Cost per correctly completed task|Human escalation rate|Failure cases').map(x => <p key={x}>{x} · Not measured</p>)}</section></div></>;
}
