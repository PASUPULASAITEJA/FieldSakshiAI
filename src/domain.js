import { roles, steps, status } from './model.js';
export const split = s => s.split('|');
export const issues = split('Missing evidence|Missing mandatory field|Conflicting measurements|Identifier mismatch|Unreadable document|Blurred photograph|Duplicate evidence|Unit mismatch|Inconsistent observation|Low-confidence extraction|Invalid calculation|Unresolved professional decision');
export const quality = split('Clear image|Blurred image|Insufficient lighting|Missing required object|Partially visible document|Unreadable text|Potential duplicate|Retake requested|Successfully verified');
export const formats = split('Photograph|Document|Voice observation|Text observation|Measurement|Form|Supporting attachment');
export const docs = split('Inspection form|Equipment record|Job assignment form|Utility bill|Measurement sheet|Service document');
export const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
export const ref = t => Number(t.id.slice(-2)) || 0;
export const type = t => t.Template || t.title.split(' · ')[0];
export const rows = t => {
    const base = { task: t.id, who: t.worker, date: t.updated?.slice(0, 10) || t.created || day(), step: t.Checklist || type(t), quality: quality[8], state: 'Verified' };
    let a = [];
    function add(id, kind, name, value, extra = {}) { a.push({ ...base, id, kind, name, value, ...extra }); }
    if (!t.protocol) {
        if (t.i >= 2)
            add('OBS-01', formats[2], 'Site observation', t.transcript || '30 × 20 ft');
        if (t.i >= 3)
            add('PH-01', formats[0], 'Original overview', 'Blurred', { quality: quality[1], state: 'Retake requested' });
        if (t.i >= 4)
            add('PH-02', formats[0], 'Site overview', 'Visible');
        if (t.i >= 5)
            add('M-01', formats[4], 'Dimensions', t.length + ' × ' + t.width + ' ft');
        if (t.i >= 6)
            add('DOC-01', formats[1], docs[4], '18', { doc: docs[4], field: 'Width (ft)', confidence: 96 });
        if (t.i >= 9)
            add('PH-03', formats[0], 'Site identifier', t.Site || t.city);
    }
    if (t.Documents)
        add('DOC-00', formats[1], t.Documents, t.Site, { doc: docs[2],state:'Reference only',quality:'Unchecked' });
    t.files.forEach((x, j) => add('ATT-' + j, formats[6], x, 'Local metadata',{state:'Reference only',quality:'Unchecked'}));
    return [...a, ...(t.attachments || [])].map(e => ({ ...e, ...t.edits?.[e.id] }));
};
export const width = t => +(t.corrected ?? t.edits?.['DOC-01']?.value ?? 18);
export function flags(t) {
    let list = [...(t.flags || [])];
    if (!t.protocol) {
        if (t.i === 3)
            list.push(issues[5]);
        if (t.i === 6 && +t.width !== width(t))
            list.push(issues[2]);
        if (t.i === 8)
            list.push(issues[0]);
        if (t.i >= 10 && t.i < 14)
            list.push(issues[11]);
    }
    return [...new Set(list)];
}
export const progress = t => t.protocol ? Math.round(100 * (t.answers || []).length / t.protocol.length) : Math.round(100 * Math.min(11, t.i) / 11);
export function stage(t) {
    return t.phase || (['Draft', 'In progress', 'Pending evidence', 'Pending evidence', 'In progress', 'In progress', 'Awaiting clarification', 'In progress', 'Pending evidence', 'In progress', 'Ready for review', 'Ready for review', 'Under review', 'Expert review required', 'Documentation accepted', 'Closed'][t.i]);
}
export function decision(t) {
    const f = flags(t), risk = f.includes(issues[11]), block = f.some(x => [0, 1, 4, 5, 10].includes(issues.indexOf(x)));
    return [block ? 'BLOCK' : risk ? 'ESCALATE' : f.length ? 'CLARIFY' : 'ALLOW', f.join(', ') || 'Current checkpoint requirements satisfied', block ? 'Supply valid evidence' : risk ? 'Qualified reviewer required' : f.length ? 'Compare sources and confirm' : 'Continue protocol'];
}
export function snapshot(t) { return t && { status: stage(t), step: t.i, assignee: t.worker, priority: t.priority, area: t.protocol ? undefined : t.area, issues: flags(t), sources: rows(t).map(x => x.id), response: t.review || t.comments.at(-1), measurement: t.protocol ? undefined : { length: t.length, width: t.width, confirmed: t.corrected, area: t.area }, transcript: t.transcript, values: t.edits }; }
export function eventFor(db, patch, action, id, r, actor) {
    const before = db.tasks.find(x => x.id === id), after = patch.tasks?.find(x => x.id === id), date = new Date();
    return { event: 'EV-' + db.org + '-' + (db.logs.length + 1), action, id, at: date.toISOString(), time: date.toLocaleString(), by: actor, role: roles[r], original: snapshot(before) || 'Local settings', updated: snapshot(after) || Object.keys(patch), reason: after?.resolutions?.at(-1)?.notes || action, evidence: after ? rows(after).map(x => x.id).join(', ') : '' };
}
export const categories = split('New assignment|Task update|Deadline reminder|Missing evidence|Correction request|New report|Critical discrepancy|Expert escalation|Review completed|System update');
export function notices(tasks, db, r, person) {
    const list = db.logs.filter(e => e.id ? tasks.some(t => t.id === e.id) : e.by === person).map(e => ({ ...e, category: categories[/assign/i.test(e.action) ? 0 : /refer|expert requested/i.test(e.action) ? 7 : /submit/i.test(e.action) ? 5 : /correct|request/i.test(e.action) ? 4 : /clos|review/i.test(e.action) ? 8 : e.id ? 1 : 9] }));
    for (const t of tasks) {
        let cats = [t.i === 0 ? 0 : t.i === 13 ? 7 : t.i === 12 ? 5 : t.i === 15 ? 8 : t.i === 6 ? 6 : t.i === 8 ? 3 : t.i === 3 ? 4 : 1];
        if (t.due <= day() && t.i < 15)
            cats.push(2);
        for (let k of cats)
            list.push({ category: categories[k], event: t.id + '-' + k + '-' + t.i, id: t.id, action: t.title, time: 'Due ' + t.due });
    }
    return [...list, { event: 'intro', category: categories[9], action: 'Demo workspace ready', time: db.name }];
}
export function download(name, value) {
    let csv = Array.isArray(value), keys = csv ? [...new Set(value.flatMap(Object.keys))] : [];
    const encode = x => { let s = typeof x === 'object' ? JSON.stringify(x) : String(x ?? ''); return '"' + (/^[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'; };
    const b = new Blob([csv ? [keys, ...value.map(row => keys.map(k => row[k]))].map(v => v.map(encode).join(',')).join('\r\n') : JSON.stringify(value, null, 2)], { type: csv ? 'text/csv' : 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function compare(a, op, b) { return op === '=' ? String(a) === String(b) : op === '>' ? +a > +b : +a < +b; }
export const report = t => ({ assignment: t.id, title: t.title, worker: t.worker, location: t.city, status: stage(t), checklist: t.protocol || steps, answers: t.answers || t.history, observations: t.transcript, area: t.protocol ? undefined : t.area, evidence: rows(t), open: flags(t), corrections: t.resolutions, comments: t.comments, review: t.review, decision: t.Decision, history: t.history });
