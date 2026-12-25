import React, { useState as S } from 'react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Pick, Drawer, Empty, Tabs, Buttons, Facts } from './controls';
import { rows, stage, flags, progress, day, type, ref, split, download } from './domain';
import { status } from './model';
export function Board({ tasks, page, r, go, edit, query, db, update, ask }) {
    const [opts, O] = S({}), [offset, N] = S(0);
    const set = (k, v) => { O({ ...opts, [k]: v }); N(0); };
    const choose = (k, items) => <Pick label={k} items={items} value={opts[k] || items[0]} set={v => set(k, v)}/>;
    const overdue = t => t.due < day() && t.i !== 15;
    const report = /Reports/.test(page), review = page === 'Review Queue';
    let list = tasks.filter(t => report ? t.i >= 11 : review ? [12, 14].includes(t.i) : /Escalations|Pending Reviews/.test(page) ? t.i === 13 : page === 'Review History' ? t.i >= 14 : true);
    const match = (k, v) => !opts[k] || opts[k].startsWith('All ') || opts[k] === v;
    list = list.filter(t => [opts.search, query].every(x => !x || [t.id, t.title, t.worker, t.city, t.priority, t.Template, t.reason, stage(t), ...rows(t).map(e => e.name)].join(' ').toLowerCase().includes(x.toLowerCase())) && (!opts.date || t.due === opts.date) && match('Priority', t.priority) && match('Type', type(t)) && (match('Status', status(t.i)) || match('Status', stage(t)) || opts.Status === 'Overdue' && overdue(t) || opts.Status === 'Submitted' && t.i >= 12));
    const sort = opts.Sort || (review ? 'Priority' : 'Default');
    if (sort !== 'Default')
        list.sort((a, b) => sort === 'Priority' ? ['High', 'Normal', 'Low'].indexOf(a.priority) - ['High', 'Normal', 'Low'].indexOf(b.priority) : a[sort === 'Title' ? 'title' : 'due'].localeCompare(b[sort === 'Title' ? 'title' : 'due']));
    const view = opts.View || 'List', group = t => view === 'Kanban' ? status(t.i) : view === 'Calendar' ? t.due : '';
    const slice = ['List', 'Cards'].includes(view) ? list.slice(offset, offset + 8) : list, groups = [...new Set(slice.map(group))].sort();
    return <section className="card"><div className="filters"><label>Search tasks<input aria-label="Search tasks" placeholder="ID, worker, site…" type="search" value={opts.search || ''} onChange={e => set('search', e.target.value)}/></label>
 {choose('Status', ['All statuses', ...new Set([...tasks.map(t => status(t.i)), ...tasks.map(stage), 'Submitted', 'Overdue'])])}{choose('Priority', ['All priorities', 'High', 'Normal', 'Low'])}{choose('Type', ['All types', ...new Set(tasks.map(type))])}<label>Due date<input type="date" value={opts.date || ''} onChange={e => set('date', e.target.value)}/></label>{choose('Sort', review ? ['Priority', 'Title', 'Date'] : ['Default', 'Priority', 'Title', 'Date'])}</div>
 <Tabs items={['List', 'Cards', 'Kanban', 'Calendar']} value={view} set={v => set('View', v)}/><div className="row"><p className="grow">{list.length} matching assignments</p><button className="plain" onClick={() => { O({}); N(0); }}>Clear filters</button></div>
 {!list.length && <Empty />}<div className={groups.length > 1 ? 'tiles' : ''}>{groups.map(g => <div key={g}>{g && <h3>{g}</h3>}<div className={view === 'Cards' ? 'tiles' : ''}>{slice.filter(t => group(t) === g).map(t => <article key={t.id} className="assignment"><button className="entry" onClick={() => go(report ? 'Report' : 'Task', t.id)}><div className="grow"><small>{t.id} / {t.city}</small><h4>{t.title}</h4><span>{t.worker} · {t.Supervisor || db.names[1]}</span><p>{t.priority} · {overdue(t) ? 'Overdue ' : ''}{t.due} · {rows(t).length} collected / {t.protocol ? t.protocol.filter(x => ['Photo', 'Document', 'Photograph'].includes(x.Type)).length : 3} required</p>
 {(review || r === 2) && <p>{flags(t).join(', ') || t.reason || 'Review source evidence'} · {t.history.find(x => /Submit/.test(x.action))?.time || t.created || 'Imported case'}</p>}</div><div><span className="chip">{stage(t)}</span><progress max="100" value={progress(t)}/>{progress(t)}%</div></button>
 {r === 1 && <Buttons items={{ Edit: () => edit(t), 'Request update': () => ask('Request update', { Question: 'notes' }, d => update({ ...t, comments: [...t.comments, d.Question] }, 'Update requested')) }}/>}</article>)}</div></div>)}</div>
 {['List', 'Cards'].includes(view) && list.length > 8 && <div className="row"><button disabled={!offset} onClick={() => N(offset - 8)}>Previous</button>{offset / 8 + 1} / {Math.ceil(list.length / 8)}<button disabled={offset + 8 >= list.length} onClick={() => N(offset + 8)}>Next</button></div>}</section>;
}
const sum = (list, fn) => list.reduce((n, t) => n + fn(t), 0), dept = t => t.Department || ['Field services', 'Quality assurance'][ref(t) % 2];
function metrics(a) {
    const closed = a.filter(t => t.i === 15), all = a.flatMap(rows), rejected = all.filter(e => e.state === 'Retake requested').length, repeat = closed.filter(t => t.returned || t.resolutions?.length).length;
    const percent = (n, d) => d ? Math.round(100 * n / d) + '%' : '—';
    return { 'Tasks': a.length, 'Closed': closed.length, 'First-time completion': percent(closed.length - repeat, closed.length), 'Repeat visits': percent(repeat, closed.length), 'Rejected evidence': percent(rejected, all.length), 'Mean duration': closed.length ? Math.round(sum(closed, t => 35 + ref(t) % 25) / closed.length) + ' min' : '—', 'Mean review': closed.length ? Math.round(sum(closed, t => 5 + ref(t) % 12) / closed.length) + ' min' : '—', 'Open discrepancies': sum(a, t => flags(t).length), 'Escalations': a.filter(t => t.i >= 13 || !t.protocol && t.i >= 10).length, 'AI cost (₹)': a.length * 12, 'Savings (₹)': (closed.length - repeat) * 90 - a.length * 12 };
}
export function Analytics({ tasks, page, go }) {
    const [from, F] = S(day(-90)), [to, D] = S(day()), [region, R] = S('All regions'), [department, H] = S('All departments'), [period, P] = S('Daily'), [metric, M] = S(({ 'Evidence Quality': 'Rejected', 'Discrepancy Analytics': 'Issues', 'Escalation Analytics': 'Escalations', 'Cost Analysis': 'Cost' })[page] || 'Closed'), [detail, L] = S(null);
    const date = t => t.updated?.slice(0, 10) || t.created || day();
    const group = page.includes('Regional') ? 'Region' : page.includes('Team') ? 'Worker' : 'Category';
    const base = tasks.filter(t => (region === 'All regions' || t.city === region) && (department === 'All departments' || dept(t) === department));
    const current = base.filter(t => date(t) >= from && date(t) <= to);
    const span = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1) || 1;
    const past = base.filter(t => date(t) < from && Date.parse(date(t)) >= Date.parse(from) - span * 86400000);
    const currentStats = metrics(current), prev = metrics(past);
    function series(key) {
        return [...new Set(current.map(key))].sort().map(label => {
            let a = current.filter(t => key(t) === label), v = metrics(a);
            return { label, Tasks: a.length, Closed: v.Closed, Issues: v['Open discrepancies'], Escalations: v.Escalations, Cost: v['AI cost (₹)'], Rejected: a.flatMap(rows).filter(x => x.state === 'Retake requested').length, items: a };
        });
    }
    const line = series(t => {
        let d = date(t);
        if (period === 'Daily')
            return d;
        if (period === 'Monthly')
            return d.slice(0, 7);
        let x = new Date(d);
        x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7);
        return x.toISOString().slice(0, 10);
    });
    const bars = series(t => group === 'Region' ? t.city : group === 'Worker' ? t.worker : type(t));
    const chart = (data, isBar) => {
        const Chart = isBar ? BarChart : LineChart;
        return <section className="card"><h3>{isBar ? 'Volume by ' + group : period + ' · ' + metric}</h3><ResponsiveContainer height={240} width="100%"><Chart data={data} onClick={e => {
                if (data[e?.activeTooltipIndex])
                    L(data[e.activeTooltipIndex]);
            }}><CartesianGrid vertical={false} stroke="#7894a433"/><XAxis dataKey="label" fontSize={11}/><YAxis width={32}/><Tooltip contentStyle={{ color: '#132a40' }}/>{isBar ? <Bar fill="#0f9f8f" dataKey="Tasks" radius={[6, 6, 0, 0]}/> : <Line dataKey={metric} type="monotone" stroke="#0f9f8f" strokeWidth={3}/>}</Chart></ResponsiveContainer><details><summary>Drill down</summary>{data.map(x => <button className="plain" key={x.label} onClick={() => L(x)}>{x.label} · {x.Tasks} tasks</button>)}</details></section>;
    };
    return <><section className="card"><div className="filters"><label>From<input type="date" value={from} onChange={e => F(e.target.value)}/></label><label>Through<input type="date" value={to} onChange={e => D(e.target.value)}/></label><Pick label="Region" items={['All regions', ...new Set(tasks.map(x => x.city))]} value={region} set={R}/><Pick label="Department" items={['All departments', ...new Set(tasks.map(dept))]} value={department} set={H}/><Pick label="Period" items={['Daily', 'Weekly', 'Monthly']} value={period} set={P}/><Pick label="Trend" items={split('Closed|Tasks|Cost|Escalations|Rejected|Issues')} value={metric} set={M}/></div><p>Illustrative data by latest activity. Comparison covers the preceding {span} days. Durations are simulated. Returned or corrected cases proxy repeat visits. Model assumes ₹12 per task and ₹90 saved per first-time close.</p><button disabled={!current.length} onClick={() => download('operations.csv', current.map(t => ({ id: t.id, date: date(t), region: t.city, department: dept(t), ...metrics([t]) })))}>Export mock CSV</button></section>
 {!current.length ? <Empty /> : <><div className="stats">{Object.entries(currentStats).map(([x, v]) => <section key={x} className="card">{x}<h3>{v}</h3><small>Prior · {prev[x]}</small></section>)}</div><div className="two">{chart(line, false)}{chart(bars, true)}</div></>}
 {detail && <Drawer title={detail.label} close={() => L(null)}>{detail.items.map(t => <button className="entry" key={t.id} onClick={() => go('Task', t.id)}>{t.id} · {t.title}</button>)}</Drawer>}</>;
}
export function Pulse({ r, db, tasks, go, worker }) {
    const today = tasks.filter(t => t.due === day()), queue = tasks.filter(t => [12, 14].includes(t.i)), urgent = tasks.filter(t => flags(t).length);
    if (r > 2)
        return null;
    return <section className="card pulse"><div className="row"><h3 className="grow">{['Today’s schedule', 'Team workload', 'Expert desk'][r]}</h3>{r === 1 && <button onClick={() => go('Create Task')}>Create Task</button>}</div>
 <div className="row">{Object.entries(r === 1 ? { 'Field workers': new Set(tasks.map(t => t.worker)).size, 'Closed today': tasks.filter(t => t.i === 15 && t.updated?.startsWith(day())).length, 'Pending reviews': queue.length, 'Critical issues': urgent.filter(t => t.priority === 'High').length, Returned: tasks.filter(t => t.returned).length, Overdue: tasks.filter(t => t.due < day() && t.i < 15).length, 'Evidence complete': tasks.filter(t => t.i >= 9).length } : { Pending: tasks.filter(t => !t.i).length, Corrections: urgent.length, 'Due today': today.length }).map(([x, v]) => <span className="chip" key={x}>{x} · {v}</span>)}</div>
 {r === 1 && <details><summary>Workload & daily completion trends</summary><Analytics tasks={tasks} go={go} page="Team Analytics"/></details>}
 <div className="two"><div><h4>{r === 1 ? 'Priority reviews' : r === 2 ? 'Waiting for review' : 'Due today'}</h4>{(r === 1 ? queue : r === 2 ? tasks.filter(t => t.i === 13) : today).slice().sort((a, b) => a.priority.localeCompare(b.priority)).slice(0, 3).map(t => <button className="plain" key={t.id} onClick={() => go('Task', t.id)}>{t.id} · {t.title}</button>)}</div><div><h4>Recent activity</h4>{db.logs.filter(x => tasks.some(t => t.id === x.id)).slice(0, 3).map((x, j) => <p key={j}>{x.id} · {x.action}</p>)}<p>{r === 1 ? queue.length + ' submitted reports' : (worker || db.names[r]) + ' · Workspace ready'}</p></div></div></section>;
}
