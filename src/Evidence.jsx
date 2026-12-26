import {LocalPreview} from './Assistant'
import { ocrService } from './services';
import React, { useState as S } from 'react';
import { Scene } from './ui';
import { Pick, Drawer, Empty, Facts, Tabs, usePreview, Buttons } from './controls';
import { issues, formats, quality, docs, rows, day, flags, width, decision, split } from './domain';
import { steps } from './model';
const previews = new Map();
function Media({ e }) {if(e.localKey)return <LocalPreview item={e}/>;return <SampleMedia e={e}/>;} function SampleMedia({e}){
    const file = previews.get(e.uid), url = usePreview(file);
    if (file && url)
        return file.type.startsWith('image/') ? <img className="preview" src={url} alt={e.name}/> : file.type === 'application/pdf' ? <object aria-label="PDF preview" type="application/pdf" width="100%" height="380" data={url}>Preview unavailable</object> : <p>{file.name} · {file.size} bytes</p>;
    if (e.uid)
        return <p>Local preview expired. Reattach the sample file.</p>;
    return e.kind === formats[0] ? <div style={{ filter: e.quality === quality[1] ? 'blur(3px)' : 'none' }}><Scene /></div> : <div className="tint">{e.doc || e.kind} · {e.value || 'Missing value'}</div>;
}
function Capture({ t, update, close, replace }) {
    const [file, F] = S(), [kind, K] = S(replace?.kind || formats[0]), [q, Q] = S(quality[0]), [doc, D] = S(docs[0]), [error, E] = S('');
    const accept = f => {
        if (f) {
            F(f);
            E('');
            if (f.type === 'application/pdf')
                K(formats[1]);
        }
    };
    const needs = [0, 1, 6].includes(formats.indexOf(kind));
    function save(ev) {
        ev.preventDefault();
        const data = Object.fromEntries(new FormData(ev.target));
        if (needs && !file)
            return E('Select a fictional file or take a photo.');
        const id = 'EV-' + Date.now(), uid = t.id + id;
        if (file)
            previews.set(uid, file);
        const duplicate = file && rows(t).some(e => e.name === file.name && e.id !== replace?.id);
        const rating = duplicate ? quality[6] : q;
        const item = { ...data, id, task: t.id, kind, name: file?.name || data.description, uid: file ? uid : null, doc: kind === formats[1] ? doc : null, confidence: rating === quality[0] ? 96 : 52, quality: rating, state: [quality[0], quality[8]].includes(rating) ? 'Verified' : 'Retake requested', date: day(), time: new Date().toLocaleString(), who: t.worker, replaces: replace?.id };
        if (item.doc)
            Object.assign(item, ocrService.extract({ doc, value: data.value, state: rating }));
        const issue = [null, 5, 5, 0, 4, 4, 6, 5, null][quality.indexOf(rating)];
        const edits = replace ? { ...t.edits, [replace.id]: { ...t.edits?.[replace.id], state: 'Replaced by ' + id } } : t.edits;
        const extra = (t.flags || []).filter(x => !replace || x !== replace.issue);
        if (issue != null) {
            item.issue = issues[issue];
            extra.push(item.issue);
        }
        update({ ...t, edits, attachments: [item, ...(t.attachments || [])], flags: extra }, replace ? 'Evidence replaced' : 'Evidence uploaded');
        close();
    }
    return <Drawer title={replace ? 'Replace evidence' : 'Capture evidence'} close={close}><form onSubmit={save}><Pick label="Evidence type" items={formats} value={kind} set={K}/>{kind === formats[1] && <Pick label="Document category" items={docs} value={doc} set={D}/>}
 {needs && <div className="drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); accept(e.dataTransfer.files[0]); }}>Drop a sample file here or browse<label>Upload from device<input type="file" onChange={e => accept(e.target.files[0])}/></label>{kind === formats[0] && <label>Camera · mobile capture<input type="file" capture="environment" accept="image/*" onChange={e => accept(e.target.files[0])}/></label>}{file && <><Local file={file}/><button type="button" className="alt" onClick={() => F(null)}>Retake / remove</button></>}</div>}
 <label>Checkpoint<select name="step">{(t.protocol?.map(x => x.Checkpoint) || steps.slice(0, 11)).map((x, i) => <option key={i}>{x}</option>)}</select></label>
 <label>Evidence description<input required name="description"/></label><label>Observation / extracted value<input required={!needs} name="value"/></label>
 <Pick label="Simulate quality check" items={quality} value={q} set={Q}/>{needs && <QualityDemo state={q}/>}<p>Session-only preview. Metadata is saved locally. Use fictional data.</p>{error && <strong role="alert">{error}</strong>}<button>Confirm upload</button></form></Drawer>;
}
function QualityDemo({ state }) {
    const j = quality.indexOf(state);
    return <div><small>SIMULATED SAMPLE · {state}</small><div className={"sample q" + j}><Scene />{j === 6 && <Scene />}{j === 5 && <b>Unreadable source</b>}</div><p>{[0, 8].includes(j) ? "Usable source" : "Review required · " + ["", "Retake with steady framing", "Increase lighting", "Include the required object", "Include all four corners", "Replace the document", "Check the original evidence ID", "Provide a replacement"][j]}</p></div>;
}
function Local({ file }) { let u = usePreview(file); return <>{file.type.startsWith('image/') ? <img className="preview" alt="Selected preview" src={u}/> : file.type === 'application/pdf' ? <object type="application/pdf" data={u} width="100%" height="300" aria-label="Preview"/> : null}<p>{file.name} · {file.size} bytes</p></>; }
function Document({ e, t, r, update, close }) {
    const [p, P] = S(1), [zoom, Z] = S(100), [v, V] = S(e.value || ''), [err, E] = S('');
    const confirm = () => {
        if (!v.trim() || e.id === 'DOC-01' && !(Number(v) > 0 && Number.isFinite(+v)))
            return E('Enter a valid source value.');
        const before = e.value, edit = { ...t.edits?.[e.id], value: v, state: 'Worker confirmed' };
        const patch = { ...t, edits: { ...t.edits, [e.id]: edit }, resolutions: [...(t.resolutions || []), { issue: e.id, original: before, value: v, notes: 'Confirmed document extraction', time: new Date().toLocaleString() }] };
        if (e.id === 'DOC-01' && t.i >= 7) {
            patch.corrected = +v;
            patch.area = t.length * Number(v);
        }
        update(patch, 'Document extraction confirmed');
        close();
    };
    return <><Media e={e}/><h4>Sample extraction overlay · {e.doc}</h4><div className="row"><button className="alt" disabled={p === 1} onClick={() => P(1)}>Previous page</button>{p}/2<button className="alt" disabled={p === 2} onClick={() => P(2)}>Next page</button><button aria-label="Zoom out" disabled={zoom <= 60} onClick={() => Z(zoom - 20)}>−</button>{zoom}%<button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => Z(zoom + 20)}>+</button></div>
 <div className="paperFrame"><div className="paper" style={{ width: zoom + '%', fontSize: zoom * .15 }}><b>{e.doc}</b><p>{t.id} / {t.city} · Page {p}</p>{p === 1 ? <><hr />1 · Site reference {t.Site || t.city}<hr />2 · Worker {t.worker}<hr /><mark>3 · {e.field || 'Reference'} · {e.value || 'Missing field'}</mark></> : <><mark>1 · Protocol {t.Template || t.title}</mark><p>2 · Reviewer signature pending</p></>}</div></div>
 <p>Source {e.id} / p.{p} / row {p === 1 ? 3 : 1} · {e.confidence || 94}% simulated confidence</p><div className="pair"><div>Observation<br />{e.id === 'DOC-01' ? t.width + ' ft' : t.Site || t.city}</div><div>Document<br />{v || 'Missing field'}</div></div>
 {r === 0 && t.i < 12 && <><label>{e.field || 'Extracted value'}<input value={v} onChange={ev => V(ev.target.value)}/></label>{err && <p role="alert">{err}</p>}<button onClick={confirm}>Confirm extracted value</button></>}</>;
}
export function Evidence({ tasks, r, update, go, embedded = false }) {
    const [task, T] = S('All tasks'), [kind, K] = S('All types'), [state, A] = S('All statuses'), [date, D] = S(''), [q, Q] = S(''), [view, V] = S('Grid'), [sel, H] = S(null), [cap, C] = S(null);
    const list = tasks.flatMap(t => rows(t).map(e => ({ t, e }))), a = list.filter(({ e, t }) => (task === 'All tasks' || task === t.id) && (kind === 'All types' || kind === e.kind) && (state === 'All statuses' || state === e.state) && (!date || date === e.date) && [e.name, e.id, e.value, t.id, t.title].join(' ').toLowerCase().includes(q.toLowerCase()));
    const t = sel?.t, e = sel?.e, active = tasks.find(x => x.id === task) || tasks.find(x => x.i < 12);
    return <section className="card"><div className="row"><h3 className="grow">Evidence · {a.length}</h3>{r === 0 && active?.i < 12 && <button onClick={() => C({ t: active })}>Add evidence · {active.id}</button>}</div>
 <div className="filters"><label>Search evidence<input type="search" value={q} onChange={ev => Q(ev.target.value)}/></label>{!embedded && <Pick label="Task" items={['All tasks', ...tasks.map(x => x.id)]} value={task} set={T}/>}<Pick label="File type" items={['All types', ...formats]} value={kind} set={K}/><Pick label="Verification" items={['All statuses', ...new Set(list.map(x => x.e.state))]} value={state} set={A}/><label>Capture date<input type="date" value={date} onChange={ev => D(ev.target.value)}/></label></div>
 <Tabs items={['Grid', 'Table']} value={view} set={V}/>{!a.length && <Empty />}<div className={view === 'Grid' ? 'tiles' : ''}>{a.map(({ t, e }) => <button className={'entry ' + (view === 'Grid' ? 'tile' : '')} key={t.id + e.id} onClick={() => H({ t, e })}>{view === 'Grid' && <Media e={e}/>}<small>{t.id} / {e.id}</small><b>{e.name}</b><span>{e.kind} · {e.date}</span><span className="chip">{e.state}</span></button>)}</div>
 {sel && <Drawer title={e.name} close={() => H(null)}>{e.kind === formats[1] && !e.localKey ? <Document {...{ t, e, r, update }} close={() => H(null)}/> : <Media e={e}/>}<Facts data={{ Source: t.id + ' / ' + e.id, Timestamp: e.time || e.date + ' · sample 10:30', Submitter: e.who, Checkpoint: e.step, Description: e.description, Value: e.value, Quality: e.quality, Verification: e.state, Discrepancies: flags(t).join(', ') || 'None', History: t.resolutions || [] }}/><Buttons items={{ 'Open task': !embedded && (() => go('Task', t.id)), 'Replace attachment': r === 0 && t.i < 12 && (() => { C({ t, replace: e }); H(null); }) }}/></Drawer>}
 {cap && <Capture {...cap} update={update} close={() => C(null)}/>}</section>;
}
