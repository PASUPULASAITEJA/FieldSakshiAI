import Connected from './Connected'
import {Launch} from './Assistant'
import {clearLocal} from './device'
import {revise} from './field'
import { workflowService } from './services';
import { Rules } from './Rules';
import Checklist from './Checklist';
import React, { useState as S, useEffect, createContext, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useLocation, useNavigate } from 'react-router-dom';
import { PanelLeft, Moon, Sun, Bell, Search, LayoutDashboard, ClipboardList, FileCheck, Mic, Settings, Users, Layers, LogOut, Wifi, WifiOff } from 'lucide-react';
import { seed, menus, roles, slug, allowed, status } from './model';
import { Logo, Home, Access, auth, Form } from './ui';
import Survey from './Survey';
import { Config } from './Modules';
import { Board as Tasks, Analytics, Pulse } from './Operations';
import { Personal, Queue, Inbox, Lab } from './Shared';
import { Evidence } from './Evidence';
import { Detail, Resolve } from './Review';
import { Audit, Permissions, Builder, Team, member, publishable } from './Admin';
import { eventFor, notices, flags, day, issues, rows } from './domain';
import { Empty } from './controls';
import './style.css';
import './extended.css';
const State = createContext(null);
function Root() {
    const [data, set] = S(() => workflowService.read() || { org: 0, r: 1, dbs: [seed(0), seed(1)] });
    const [failed, fail] = S(false);
    useEffect(() => { fail(!workflowService.save(data)); document.body.classList.toggle('dark', !!data.dark); }, [data]);
    return <State.Provider value={[data, d => set(a => ({ ...a, ...d }))]}>{failed && <div role="alert">Local save unavailable. Export your demo records before leaving.</div>}<App /></State.Provider>;
}
function App() {
    const [state, set] = useContext(State), { r, org, dbs, dark, offline } = state, db = dbs[org], nav = useNavigate(), path = useLocation().pathname;
    const [, key, id] = path.split('/'), menu = menus[r], page = [...auth, ...menu, 'Task', 'Report', 'Validation', 'Document'].find(x => slug(x) === key) || 'Access Denied';
    const [collapsed, G] = S(false);
    const [fold, F] = S(false), [mobile, B] = S(false), [query, Q] = S(''), [modal, D] = S(null), [toast, Z] = S('');
    useEffect(() => {
        const esc = e => {
            if (e.key === 'Escape')
                B(false);
        };
        window.addEventListener('keydown', esc);
        return () => window.removeEventListener('keydown', esc);
    }, []);
    useEffect(() => { window.scrollTo(0, 0); B(false); Q(''); }, [path, r]);
    useEffect(() => {
        if (toast) {
            let a = setTimeout(() => Z(''), 2600);
            return () => clearTimeout(a);
        }
    }, [toast]);
    const go = (x, k) => {
        if (k)
            set({ active: k });
        nav('/' + slug(x) + (k ? '/' + k : ''));
    }, demo = i => { set({ r: i }); go(menus[i][0]); };
    function commit(patch, action, id) {
        let event = eventFor(db, patch, action, id, r, r === 0 ? worker : db.names[r]);
        let next = { ...db, ...patch, logs: [event, ...db.logs], queue: offline ? [event, ...db.queue] : patch.queue || db.queue };
        set({ dbs: dbs.map((v, j) => j === org ? next : v) });
        Z(action);
    }
    function update(t, a) {
        const old = db.tasks.find(x => x.id === t.id);if(a==='Transcript draft'){set({dbs:dbs.map((d,i)=>i!==org?d:{...db,tasks:db.tasks.map(x=>x.id===t.id?t:x)})});return}
        let next = { ...t, updated: new Date().toISOString() };
        if (old.i !== t.i) {
            if (old.i === 13 && t.i === 14)
                next.flags = (t.flags || []).filter(x => x !== issues[11]);
            if (t.i === 11)
                next.confirmed = false;
            if (t.phase === old.phase)
                next.phase = null;
            if (t.i === 8 && old.i >= 12) {
                next.returned = true;
                next.phase = 'Returned for correction';
                next.declared = false;
                next.confirmed = false;
                if (t.protocol) {
                    Object.assign(next,revise(next,Math.max(0,(t.answers||[]).length-1)),{phase:'Returned for correction',returned:true});
                }
            }
            if (t.i === 12 && flags(t).length)
                next.phase = 'Submitted with unresolved issues';
            if (t.i === 14 && t.resumeAt != null) {
                next.i = t.resumeAt;
                next.resumeAt = null;
                next.flags = (t.flags || []).filter(x => x !== issues[11]);
            }
        }
        commit({ tasks: db.tasks.map(v => v.id === t.id ? next : v) }, a, t.id);
    }
    function ask(title, fields, done, defaults) { D({ title, fields, done: d => { D(null); done(d); }, defaults }); }
    const workers = db.names.filter((_, i) => !i || i > 4 && member(db, i).Role === roles[0] && member(db, i).Access === 'Active'), worker = workers.includes(state.worker) ? state.worker : workers[0];
    const tasks = db.tasks.filter(t => t.Access !== 'Archived' && (r === 0 ? t.worker === worker : r === 2 ? t.i >= 13 : true)), t = id ? tasks.find(t => t.id === id) : tasks.find(t => t.id === state.active) || tasks[0];
    const open = (k) => { set({ active: k }); go('Task', k); };
    const edit = t => ask('Edit assignment', { title: '', worker: workers, priority: ['High', 'Normal', 'Low'], due: 'date', Access: ['Active', 'Archived'] }, d => update({ ...t, ...d }, 'Assignment updated'), t);
    const person = r === 0 ? worker : db.names[r], personKey = r + '-' + db.names.indexOf(person), prefs = db.prefs?.[personKey] || {};
    const inbox = notices(tasks, db, r, person), events = inbox.filter(x => prefs.Notifications !== 'Urgent only' || /Critical|Deadline|escalation|Correction/.test(x.category));
    const read = db.read?.[personKey] || [], unread = prefs.Notifications === 'Off' ? 0 : events.filter(x => !read.includes(x.event)).length;
    const mark = ids => set({ dbs: dbs.map((x, j) => org === j ? { ...db, read: { ...db.read, [personKey]: [...new Set([...read, ...ids])] } } : x) });
    if (!key)
        return <Home {...{ go, demo }}/>;
    if (auth.includes(page) || !allowed(r, page))
        return <Access key={page} {...{ page: auth.includes(page) ? page : "Access Denied", go, demo, org, organisations: dbs.map(x => x.name) }} switchOrg={org => set({ org, worker: null })} save={info => { let fresh = seed(dbs.length); fresh.name = info["Organisation name"]; fresh.info = { ...info, Logo: info.Logo?.name }; fresh.names = [...fresh.names, info.Invite]; fresh.members = { 20: { Name: info.Invite, Email: info.Invite, Role: info.Role, Department: info.Department, Supervisor: info.Supervisor, Access: "Invited" } }; set({ org: dbs.length, dbs: [...dbs, fresh], worker: null, active: null }); }}/>;
    const dashboard = page === menu[0], activeSurvey = ['Task', 'Report', 'AI Field Assistant', 'Active Survey', 'Validation', 'Document'].includes(page);
    const common = { state, set, person, personKey, events, read, mark, worker, open, offline, update, t, db, r, page, commit, ask, go, tasks, edit, query };
    function content() {
        if (page === 'Notifications')
            return <Inbox {...common}/>;
        if (page === 'Offline Queue')
            return <Queue {...common}/>;
        if (['Profile', 'Help', 'Settings'].includes(page))
            return <Personal {...common}/>;
        if (page === 'Validation Rules')
            return <Rules {...common}/>;
        if (page === 'Roles and Permissions')
            return <Permissions />;
        if (['Team Members', 'User Management'].includes(page))
            return <Team {...common}/>;
        if (page === 'Audit Logs')
            return <Audit db={db}/>;
        if (['Task Templates', 'Checklist Builder'].includes(page))
            return <Builder {...common}/>;
        if (['Evidence Explorer', 'Evidence Review', 'Evidence Library'].includes(page))
            return <Evidence {...common}/>;
        if (['Corrections', 'Discrepancies'].includes(page)) {
            const cases = tasks.filter(x => flags(x).length || x.resolutions?.length || !x.protocol && x.i >= 4);
            return <>{!cases.length && <Empty>No discrepancies for this worker.</Empty>}{cases.sort((a, b) => flags(b).length - flags(a).length).map(x => <Resolve key={x.id} {...common} t={x}/>)}</>;
        }
        if(page==="AI Field Assistant"&&!id)return <Launch {...common} active={state.active}/>; if(page==="Active Survey"&&!id&&!tasks.find(x=>x.id===state.active&&x.i<12))return <Launch {...common} active={state.active}/>;if (activeSurvey && t)
            return <><Detail key={t.id} {...common}/>{t.protocol ? <Checklist key={t.id} {...common} names={db.names} switchTo={i => { set({ r: i, worker: t.worker }); open(t.id); }}/> : <Survey key={t.id} {...common} language={prefs.Language || 'Telugu + English'} names={db.names} switchTo={i => { set({ r: i, worker: t.worker }); open(t.id); }}/>}</>;
        if (activeSurvey)
            return <p>Assignment unavailable for this role. Choose another task.</p>;
        if (page === 'Demo Lab')
            return <Lab db={db} open={() => { set({ r: 1 }); open(db.tasks.at(-32).id); }} reset={() => ask('Reset this organisation', { Confirm: ['Reset sample data', 'Cancel'] }, d => {
                    if (d.Confirm !== 'Cancel') {
                        clearLocal(org).catch(()=>Z("Could not clear local media")); set({ dbs: dbs.map((x, i) => i === org ? { ...seed(org), name: db.name } : x), worker: null, active: null, offline: false });
                        demo(1);
                    }
                })}/>;
        if (page === 'Create Task' && !publishable(db).length)
            return <Empty>No published templates. Publish a demo template in the administrator workspace first.</Empty>;
        if (page === 'Create Task')
            return <section className="card"><Form fields={{ title: '', id: '', Template: publishable(db), Industry: '', Description: 'notes', Site: '', city: '', worker: workers, Supervisor: [db.names[1]], priority: ['High', 'Normal', 'Low'], due: 'date', Checklist: '', Evidence: '', Documents: 'file', Instructions: 'notes', Language: ['English', 'Telugu'] }} defaults={{ id: 'FS-2027-' + (42 + org * 100 + db.tasks.length) }} label="Assign task" done={d => {
                    if (db.tasks.some(t => t.id === d.id) || !/^[\w-]+$/.test(d.id))
                        return Z('Use a unique ID with letters, digits or hyphens');
                    let protocol = (db.records["Checklist Builder"] || []).filter(x => x.Template === d.Template).reverse();
                    if (!protocol.length)
                        protocol = [{ Checkpoint: d.Checklist, Instructions: d.Instructions }, { Checkpoint: d.Evidence, Type: "Photo", Instructions: "Attach sample evidence" }];
                    let task = { created: day(), rules: (db.records["Validation Rules"] || []).filter((rule, i, a) => a.findIndex(x => x.Name === rule.Name) === i), Duration: db.versions?.[d.Template]?.[0].Duration, Protocol: db.versions?.[d.Template]?.[0].Protocol, protocol, ...d, Documents: d.Documents.name, i: 0, files: [], history: [], comments: [], review: null };
                    commit({ tasks: [task, ...db.tasks] }, 'Task assigned', task.id);
                    set({ worker: d.worker });
                    open(d.id);
                }}/></section>;
        if (dashboard)
            return <><div className="banner"><div><small>{new Date().toDateString()} · {roles[r]}</small><h2>Welcome, {person.split(' ')[0]}</h2><p>{['Continue your field assignment', 'Track assignments and resolve open reviews', 'Review professional questions', 'Monitor delivery across regions', 'Manage your organisation'][r]}</p></div><button onClick={() => r < 2 && tasks.length ? open((r === 0 ? tasks.find(x => x.id === state.active && x.i < 12) || tasks.find(x => x.i < 12) : tasks.find(x => x.id === db.tasks.at(-32).id))?.id || tasks[0].id) : go(menu[1])}>{['Resume task', 'Open demo task', 'Review escalations', 'Explore analytics', 'Organisation profile'][r]}</button></div><div className="stats">{Object.entries(r === 4 ? { Employees: db.names.length, Templates: db.templates.length, Roles: 5, Events: db.logs.length } : { Assignments: tasks.length, Active: tasks.filter(t => t.i > 0 && t.i < 12).length, Review: tasks.filter(t => t.i >= 12 && t.i < 15).length, Closed: tasks.filter(t => t.i === 15).length }).map(([x, v]) => <section key={x} className="card">{x}<h2>{v}</h2></section>)}</div><Pulse {...common}/>{r === 4 ? <Audit db={db}/> : r === 3 ? <Analytics {...common}/> : <Tasks {...common}/>}</>;
        if (r === 4 || ['Profile', 'Help', 'Settings'].includes(page))
            return <Config {...common}/>;
        if ((r === 3 && page !== 'Reports') || page === 'Team Analytics')
            return <Analytics {...common}/>;
        return <Tasks {...common}/>;
    }
    return <div className={'shell ' + (state.large ? "large " : "") + (state.motion ? "reduce " : "") + (fold ? 'fold ' : '') + (mobile ? 'show' : '')}><aside><Logo /><p>{db.name}</p><button aria-label="Toggle workspace group" onClick={() => G(!collapsed)}>☰ <span>{collapsed ? "Expand workspace" : "Workspace"}</span></button>{menu.map((x, i) => {
            if (collapsed && i > 0 && i < menu.length - 5)
                return null;
            let Icon = [LayoutDashboard, ClipboardList, Mic, FileCheck, Layers, Users, Settings][i % 7];
            if (x === "Demo Lab")
                return <div className="devgroup" key={x}><small>DEVELOPER TOOLS</small><button title={x} onClick={() => { B(false); go(x); }}><Icon /><span>{x}</span></button></div>;
            return <button title={x} className={page === x ? 'selected' : ''} key={x} onClick={() => { B(false); go(x); }}><Icon /><span>{x}{x === "Notifications" && unread > 0 ? " · " + unread : ""}</span></button>;
        })}<button onClick={() => nav('/')}><LogOut /><span>Log out</span></button></aside>
 {mobile && <button aria-label="Dismiss navigation" className="scrim" onClick={() => B(false)}/>}
 <div className="body"><header><button aria-label="Menu" className="plain" onClick={() => innerWidth <= 850 ? B(!mobile) : F(!fold)}><PanelLeft /></button><div className="row grow"><Search /><input placeholder="Search workspace" aria-label="Search workspace" value={query} onChange={e => Q(e.target.value)}/></div><button className="plain" title="Simulate connectivity" onClick={() => set({ offline: !offline })}>{offline ? <WifiOff /> : <Wifi />}</button><button className="plain" title="Switch theme" onClick={() => set({ dark: !dark })}>{dark ? <Sun /> : <Moon />}</button><button className="plain" title="Notifications" onClick={() => go('Notifications')}><Bell />{unread}</button><select aria-label="Demo Mode" value={r} onChange={e => demo(+e.target.value)}>{roles.map((x, i) => <option key={x} value={i}>Demo Mode · {x}</option>)}</select><details className="account"><summary aria-label="Account menu">{person.split(" ").map(x => x[0]).join("")}</summary><div className="card"><b>{person}</b>{['Profile', 'Settings', 'Help', 'Choose Organisation', 'Sign In'].map(x => <button key={x} className="plain" onClick={e => { e.target.closest('details').open = false; go(x); }}>{x === 'Sign In' ? 'Log out' : x}</button>)}</div></details></header>
 <main key={path + r}><div className="row"><small>{offline ? 'OFFLINE SIMULATION' : 'SAMPLE DATA'} / {db.name}</small>{!r && <select aria-label="Demo worker" value={worker} onChange={e => { set({ worker: e.target.value }); go('My Tasks'); }}>{workers.map(x => <option key={x}>{x}</option>)}</select>}<select aria-label="Preferred language" value={prefs.Language || 'Telugu + English'} onChange={e => commit({ prefs: { ...db.prefs, [personKey]: { ...prefs, Language: e.target.value } } }, 'Language preference saved')}><option>English</option><option>Telugu + English</option></select><button className="plain" onClick={() => go(menu[1])}>Quick access · {menu[1]}</button></div><h2>{page}</h2>
 {query ? <section className="card">{menu.filter(x => x.toLowerCase().includes(query.toLowerCase())).map(x => <button className="plain" key={x} onClick={() => { go(x); Q(''); }}>{x}</button>)}{[1, 4].includes(r) && db.names.filter(x => x.toLowerCase().includes(query.toLowerCase())).map(x => <button key={x} className="plain" onClick={() => go(r === 4 ? 'User Management' : 'Team Members')}>{x}</button>)}{r === 4 && db.templates.filter(x => x.toLowerCase().includes(query.toLowerCase())).map(x => <button className="plain" key={x} onClick={() => go('Task Templates')}>{x}</button>)}{r !== 4 && <Tasks {...common} page="Search"/>}</section> : content()}</main>{!r && <nav className="bottom">{['Dashboard', 'My Tasks', 'AI Field Assistant', 'My Reports', 'Profile'].map((x, i) => <button key={x} onClick={() => go(x)} className="plain">{['Home', 'Tasks', 'Assistant', 'Reports', 'Profile'][i]}</button>)}</nav>}</div>
 {modal && <dialog ref={e => {
                if (e && !e.open)
                    e.showModal();
            }} onCancel={() => D(null)}><h3>{modal.title}</h3><Form {...modal}/><button className="plain" onClick={() => D(null)}>Cancel</button></dialog>}{toast && <div className="toast" role="status">{toast}</div>}</div>;
}
createRoot(document.getElementById('root')).render(<HashRouter><Entry /></HashRouter>);

function Entry(){return useLocation().pathname==='/connected'?<Connected/>:<Root/>}
