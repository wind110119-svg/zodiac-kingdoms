import { VERSION } from './data.js';
const KEY = 'zodiac-kingdoms:';
export const SLOTS = ['auto', '1', '2', '3'];
const strip = (S) => JSON.stringify({ ...S, ev: [] }, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v));
export function save(S, slot = 'auto') { try { localStorage.setItem(KEY + slot, JSON.stringify({ at: Date.now(), v: VERSION, s: strip(S) })); return true; } catch { return false; } }
export function peek(slot) { try { const o = JSON.parse(localStorage.getItem(KEY + slot)); return o && { at: o.at, S: check(JSON.parse(o.s)) }; } catch { return null; } }
export const drop = (slot) => localStorage.removeItem(KEY + slot);
export function check(S) { if (!S || S.v !== VERSION || !S.nations || !Array.isArray(S.cities) || !S.nations[S.player]) throw new Error('bad save'); S.ev = []; return S; }
export function exportFile(S) { return new File([strip(S)], `十二生肖國存檔_${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' }); }
export const importText = (t) => check(JSON.parse(t));
export const pref = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(KEY + 'pref:' + k)); localStorage.setItem(KEY + 'pref:' + k, JSON.stringify(v)); } catch { return null; } };
