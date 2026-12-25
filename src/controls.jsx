import React, { useState as S, useEffect } from 'react';
export function Pick({ label, items, value, set }) { return <label>{label}<select aria-label={label} value={value} onChange={e => set(e.target.value)}>{items.map(x => <option key={x}>{x}</option>)}</select></label>; }
export function Drawer({ title, close, children }) {
    return <dialog className="drawer" aria-label={title} ref={el => {
            if (el && !el.open)
                el.showModal();
        }} onCancel={close}><div className="row"><h3 className="grow">{title}</h3><button className="alt" onClick={close}>Close</button></div>{children}</dialog>;
}
export function Tabs({ items, value, set }) { return <div className="row tabs">{items.map(x => <button aria-pressed={x === value} className={x === value ? '' : 'plain'} key={x} onClick={() => set(x)}>{x}</button>)}</div>; }
export function Empty({ children }) { return <div className="tint">{children || 'No matching records. Try a different filter.'}</div>; }
export function Facts({ data }) { return <dl>{Object.entries(data).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}</dd></div>)}</dl>; }
export function usePreview(file) {
    const [url, U] = S('');
    useEffect(() => {
        if (!file) {
            U('');
            return;
        }
        let u = URL.createObjectURL(file);
        U(u);
        return () => URL.revokeObjectURL(u);
    }, [file]);
    return url;
}
export function Buttons({ items }) { return <div className="row">{Object.entries(items).filter(([, fn]) => fn).map(([label, fn]) => <button className="alt" key={label} onClick={fn}>{label}</button>)}</div>; }
