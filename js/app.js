// 介面共用狀態與小工具
export const G = { S: null, view: 'map', city: 0, speed: 1, sheet: null, place: null, sel: null, form: {}, cam: { map: null, city: null }, art: {}, battle: null, w: 0, h: 0, dpr: 1, t: 0 };
export const $ = (s) => document.querySelector(s);
export const n0 = (v) => Math.floor(v + 1e-6).toLocaleString();
export const sgn = (v, d = 1) => { const r = +Math.abs(v).toFixed(d); return (r === 0 ? '' : v > 0 ? '+' : '−') + r; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function toast(text, kind = '') { const el = document.createElement('div'); el.className = 'toast ' + kind; el.textContent = text; const box = $('#toasts'); for (const x of [...box.children]) if (x.textContent === text) x.remove(); box.append(el); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => el.remove(), kind === 'bad' ? 5200 : 3400); }
