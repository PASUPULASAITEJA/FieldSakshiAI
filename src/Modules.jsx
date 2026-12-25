import React from 'react';
import { roles, cities } from './model';
import { Form } from './ui';
import { Facts } from './controls';
export function Config({ page, db, commit }) {
    const fields = {
        'Organisation Profile': { Name: '', Industry: '', Region: '', Country: '', 'Time zone': '', Email: 'email', Logo: 'file' },
        Departments: { Department: '', Lead: db.names }, Regions: { Region: '', Manager: db.names },
        'AI Governance': { Decision: ['Allow', 'Clarify', 'Block', 'Escalate'], Condition: 'notes', Reviewer: roles },
        'Evidence Policies': { Type: ['Image', 'Voice', 'Document'], Requirement: 'notes' },
        'Data Retention': { Category: ['Evidence', 'Audit log', 'Transcripts'], Days: 'number' },
        'Language Configuration': { Language: ['English', 'Telugu', 'Hindi · planned', 'Tamil · planned', 'Kannada · planned', 'Malayalam · planned', 'Marathi · planned', 'Other · planned'], Default: ['Yes', 'No'] },
        Security: { MFA: ['Required', 'Optional'], Timeout: 'number' },
        'System Settings': { Language: ['English', 'Telugu'], Notifications: ['All', 'Urgent', 'None'], Display: ['Comfortable', 'Compact'] }
    };
    if (page === 'Integrations')
        return <div className="tiles">{['Supabase authentication', 'PostgreSQL', 'Private storage', 'FastAPI', 'Speech recognition', 'Speech output', 'OCR', 'Computer vision', 'Multimodal model', 'Rules engine', 'PDF service'].map(x => <div className="card" key={x}><small>DISCONNECTED</small><h3>{x}</h3>External service · No keys required</div>)}</div>;
    const list = db.records[page] || [];
    function save(d) {
        const row = { ...d, time: new Date().toLocaleString() };
        if (row.Logo)
            row.Logo = row.Logo.name || 'No logo selected';
        const patch = { records: { ...db.records, [page]: [row, ...list] } };
        if (page === 'Organisation Profile')
            patch.name = d.Name;
        commit(patch, page + ' saved');
    }
    const saved = page === 'Regions' ? cities : page === 'Departments' ? ['Field services', 'Quality assurance'] : page === 'AI Governance' ? ['Do not invent observations', 'No professional certifications', 'Refer safety decisions to a qualified human'] : page === 'Language Configuration' ? ['English', 'Telugu + English'] : page === 'Evidence Policies' ? ['Reject blurred sample images', 'Keep original observations'] : ['Local demo configuration', db.name];
    return <div className="two"><section className="card"><h3>{page}</h3><p>Local policy preview. No external security, deletion or delivery actions.</p><Form fields={fields[page]} done={save} defaults={list[0] || { Name: db.name }}/></section>
 <section className="card"><h3>Current settings</h3>{saved.map(x => <p key={x}>{x}</p>)}{list[0] && <Facts data={list[0]}/>}<h4>Revision history · {list.length}</h4>{list.map((d, i) => <details key={i}><summary>Version {list.length - i} · {Object.values(d)[0]}</summary><Facts data={d}/></details>)}</section></div>;
}
