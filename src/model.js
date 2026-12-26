import {dimensions} from './field.js'
export const roles = ['Field Worker', 'Supervisor', 'Domain Expert', 'Operations Manager', 'Organisation Administrator'];
export const people = 'Ravi Kumar,Priya Sharma,Arjun Reddy,Ananya Rao,Manoj Datta,Anil Das,Sara Shah,Preeti Rao,Arun Kumar,Kiran Roy,Karim Ali,Meera Singh,Vishal Anand,Asha Nair,Deepak Nath,Salma Khan,Vinay Roy,Ruchi Raj,Raj Patel,Varun Rao'.split(',');
export const menus = [
    'Dashboard|My Tasks|AI Field Assistant|Active Survey|Evidence Library|My Reports|Corrections|Offline Queue',
    'Overview|Task Management|Create Task|Team Members|Review Queue|Evidence Review|Discrepancies|Corrections|Escalations|Reports|Team Analytics',
    'Dashboard|Assigned Escalations|Pending Reviews|Evidence Explorer|Review History',
    'Executive Overview|Operational Analytics|Regional Performance|Team Performance|Task Performance|Evidence Quality|Discrepancy Analytics|Escalation Analytics|Cost Analysis|Reports',
    'Admin Overview|Organisation Profile|User Management|Roles and Permissions|Departments|Regions|Task Templates|Checklist Builder|Validation Rules|AI Governance|Language Configuration|Evidence Policies|Integrations|Audit Logs|Security|Data Retention|System Settings'
].map(x => (x + '|Notifications|Help|Profile|Settings|Demo Lab').split('|'));
export const slug = x => x.toLowerCase().replaceAll(' ', '-');
export const allowed = (r, x) => menus[r].includes(x) || r < 4 && ['Task', 'Report', 'Document', 'Validation'].includes(x);
export const templates = ['Rooftop survey', 'Tower inventory', 'Motor inspection', 'Claim verification', 'Warehouse audit'];
export const cities = ['Hyderabad', 'Pune', 'Chennai', 'Bengaluru', 'Delhi'];
export const steps = ['Start guided survey', 'Confirm transcript', 'Capture blurred sample', 'Retake clear photo', 'Record measurements', 'Read measurement sheet', 'Confirm sheet width', 'Attempt completion', 'Add missing site ID', 'Ask about structural safety', 'Generate dossier', 'Submit for review', 'Refer to expert', 'Record human review', 'Close documentation', 'Documentation closed'];
export const actors = steps.map((_, i) => i < 12 ? 0 : i === 13 ? 2 : 1);
export const status = i => i === 0 ? 'Assigned' : i === 15 ? 'Closed' : i === 13 ? 'Expert review' : i >= 12 ? 'Supervisor review' : [3, 6, 8].includes(i) ? 'Correction' : 'In progress';
export function advance(t, role, data = {}) {
    if (t.i >= 15 || actors[t.i] !== role)
        throw Error('Wrong reviewer');
    if(t.i===1){
 const fields=dimensions(data.transcript)
 if(!fields)throw Error('Confirm both measurements with their units first.')
 data={...data,...fields}
 }
 const next = { ...t, ...data, i: t.i + 1 };
    return { ...next, area: next.length * (next.i >= 7 ? +(next.corrected ?? next.edits?.["DOC-01"]?.value ?? 18) : next.width), history: [...t.history, { action: steps[t.i], role, time: new Date().toLocaleString(), ...data }] };
}
export function seed(org) {
    const names = org ? [...people.slice(10), ...people.slice(0, 10)] : [...people];
    return { org, name: ['Deccan Field Services', 'Konkan Operations'][org], names, templates, logs: [], queue: [], records: {}, tasks: Array.from({ length: 32 }, (_, j) => {
            let k = j % 5, i = [0, 4, 6, 12, 13, 15, 15, 8][j % 8];
            const fields = ['Roof dimensions', 'Tower asset code', 'Motor serial', 'Claim reference', 'Bin identifier'];
            const issue = ['Missing evidence', 'Missing mandatory field', 'Conflicting measurements', 'Identifier mismatch', 'Unreadable document', 'Blurred photograph', 'Duplicate evidence', 'Unit mismatch', 'Inconsistent observation', 'Low-confidence extraction', 'Invalid calculation', 'Unresolved professional decision'];
            const templateSteps = [{ Checkpoint: fields[k], Type: 'Short text', Instructions: 'Read the identifier from the source record' }, { Checkpoint: 'Supporting photograph', Type: 'Photograph', Instructions: 'Capture the full label' }, { Checkpoint: 'Site notes', Type: 'Voice observation', Instructions: 'Record any exceptional conditions. A manual note is always available.' }];
            const done = i >= 11;
            const additional = !k ? {} : { protocol: templateSteps, answers: done ? ['REF-' + j, 'site-' + j + '.jpg', 'Sample review requested'] : i > 3 ? ['REF-' + j] : [], flags: i > 0 && i < 11 ? [issue[j % 11]] : i === 13 ? [issue[11]] : [], reason: i === 13 ? 'Unverified source requires professional assessment' : undefined, Documents: 'record-' + j + '.pdf', review: i >= 14 ? 'Sample human review recorded. No clearance issued.' : undefined };
            if (k && !done && i > 0)
                i = 1;
            return { ...additional, Site: 'SITE-' + (org * 100 + j + 1), created: new Date(Date.now() - 86400000 * (j % 28)).toISOString().slice(0, 10), Template: templates[k], id: 'FS-2027-' + String(42 + j + org * 100).padStart(4, '0'), title: templates[k] + ' · ' + ['Jubilee Hills', 'Sector 8', 'Plant B', 'Zone 4', 'Dock 3'][k], city: cities[k], worker: names[j % 3 ? 0 : j ? 5 + j % 14 : 0], priority: ['High', 'Normal', 'Low'][j % 3], due: new Date(Date.now() + 86400000 * (j % 7 - (j > 10 ? 3 : 0))).toISOString().slice(0, 10), i, length: 30, width: 20, area: i >= 7 ? 540 : 600, history: [], comments: i >= 12 ? [names[1] + ' · Verify the source references.'] : [], files: k && done ? ['site-' + j + '.jpg'] : [] };
        }) };
}
