export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
export function fill(c, col) { c.fillStyle = col; c.fill(); }
export function circle(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export function tree(c, x, y, r, kind = 0) {
  circle(c, x + r * 0.3, y + r * 0.35, r, 'rgba(24,60,40,.25)');
  if (kind === 0) { circle(c, x, y, r, '#2f8a5b'); circle(c, x - r * 0.22, y - r * 0.24, r * 0.62, '#46a56e'); circle(c, x - r * 0.35, y - r * 0.38, r * 0.25, '#6cc08a'); return; }
  const star = (R, k, col) => { c.beginPath(); for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, q = i % 2 ? R * k : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); };
  star(r * 1.12, 0.72, '#22704f'); star(r * 0.72, 0.68, '#33895f'); circle(c, x, y, r * 0.18, '#58a97d');
}
export function rock(c, x, y, r, col = '#a3a7a6') {
  poly(c, [[x - r + 2, y + r * 0.7 + 2], [x - r * 0.5, y - r * 0.5], [x + r * 0.7, y - r * 0.4], [x + r * 1.25, y + r * 0.95], [x, y + r * 1.05]]); fill(c, 'rgba(24,50,40,.22)');
  poly(c, [[x - r, y + r * 0.5], [x - r * 0.6, y - r * 0.6], [x + r * 0.2, y - r * 0.9], [x + r * 0.9, y - r * 0.2], [x + r * 0.8, y + r * 0.7], [x - r * 0.2, y + r * 0.8]]); fill(c, col);
  poly(c, [[x - r, y + r * 0.5], [x - r * 0.6, y - r * 0.6], [x + r * 0.2, y - r * 0.9], [x - r * 0.05, y - r * 0.05]]); fill(c, shade(col, 0.32));
  poly(c, [[x + r * 0.9, y - r * 0.2], [x + r * 0.8, y + r * 0.7], [x - r * 0.2, y + r * 0.8], [x - r * 0.05, y - r * 0.05]]); fill(c, shade(col, -0.2));
}
export function banner(c, x, y, s, ch, col, dark, font) {
  // 旗桿立在 (x,y)，s 為旗面寬
  c.fillStyle = '#5b4630'; c.fillRect(x - s * 0.06, y - s * 1.75, s * 0.12, s * 1.75);
  circle(c, x, y - s * 1.78, s * 0.11, '#e9bd45');
  const l = x + s * 0.06, t = y - s * 1.66, h = s * 1.12;
  c.beginPath(); c.moveTo(l, t); c.lineTo(l + s, t); c.lineTo(l + s, t + h); c.lineTo(l + s * 0.5, t + h - s * 0.2); c.lineTo(l, t + h); c.closePath(); c.fillStyle = col; c.fill();
  c.fillStyle = dark; c.fillRect(l, t, s, s * 0.1);
  if (ch) { c.fillStyle = '#fff'; c.font = `${s * 0.74}px ${font || 'ZodiacTitle,Zodiac,sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, l + s / 2, t + s * 0.55); }
}
// 微翹屋簷的中式屋頂（俯視略斜），x,y 為左上，含前牆高度 fh
export function hipRoof(c, x, y, w, h, col, o = {}) {
  const fh = o.front ?? 6, e = o.eave ?? 3, up = o.up ?? 2.5, L = shade(col, 0.16), D = shade(col, -0.18), DD = shade(col, -0.36);
  if (!o.noShadow) { rr(c, x + 5, y + 6, w + 1, h + fh, 3); fill(c, 'rgba(22,48,38,.26)'); }
  if (fh > 0) {
    c.fillStyle = o.wall || '#efe3cd'; c.fillRect(x + 1, y + h - 2, w - 2, fh + 2);
    c.fillStyle = o.pillar || '#a5392b'; const n = Math.max(2, Math.round(w / 12)); for (let i = 0; i <= n; i++) c.fillRect(x + 1 + (w - 4) * i / n, y + h - 2, 2, fh + 2);
    c.fillStyle = o.door || '#6b3a26'; c.fillRect(x + w / 2 - 3.5, y + h, 7, fh);
  }
  const x0 = x - e, x1 = x + w + e, y0 = y - e, y1 = y + h + e * 0.6, my = y + h * 0.44, rx0 = x + w * 0.2, rx1 = x + w * 0.8;
  c.beginPath(); c.moveTo(x0 - 1, y0); c.quadraticCurveTo(x + w / 2, y0 + 2, x1 + 1, y0); c.lineTo(rx1, my); c.lineTo(rx0, my); c.closePath(); fill(c, D);
  c.beginPath(); c.moveTo(x0 - 1.5, y1 - up); c.quadraticCurveTo(x + w / 2, y1 + up, x1 + 1.5, y1 - up); c.lineTo(rx1, my); c.lineTo(rx0, my); c.closePath(); fill(c, L);
  poly(c, [[x0 - 1, y0], [rx0, my], [x0 - 1.5, y1 - up]]); fill(c, col); poly(c, [[x1 + 1, y0], [rx1, my], [x1 + 1.5, y1 - up]]); fill(c, DD);
  c.strokeStyle = shade(col, -0.1); c.lineWidth = 0.8; c.beginPath(); for (let i = 1; i < 8; i++) { const t = i / 8; c.moveTo(rx0 + (rx1 - rx0) * t, my); c.lineTo(x0 + (x1 - x0) * t, y1 + up * 0.4 - Math.abs(t - 0.5) * 2); } c.stroke();
  c.strokeStyle = o.ridge || DD; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(rx0 - 1, my); c.lineTo(rx1 + 1, my); c.stroke();
  c.lineWidth = 1.3; c.beginPath(); c.moveTo(rx0, my); c.lineTo(x0 - 1.5, y1 - up); c.moveTo(rx1, my); c.lineTo(x1 + 1.5, y1 - up); c.stroke();
  if (o.gold) { circle(c, rx0 - 1, my - 1, 1.9, '#f0c446'); circle(c, rx1 + 1, my - 1, 1.9, '#f0c446'); }
}
