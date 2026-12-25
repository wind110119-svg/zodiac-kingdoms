// 可存檔、可重現的亂數
export function makeRng(seed) {
  const o = { s: seed >>> 0 };
  o.next = () => {
    o.s = (o.s + 0x6D2B79F5) >>> 0;
    let t = o.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  o.range = (a, b) => a + (b - a) * o.next();
  o.int = (a, b) => Math.floor(a + (b - a + 1) * o.next());
  o.pick = (arr) => arr[Math.floor(o.next() * arr.length)];
  o.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(o.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return o;
}
// 平滑值雜訊
export function makeNoise(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const f = (t) => t * t * (3 - 2 * t);
  const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = f(x - xi), v = f(y - yi); return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
  return (x, y, oct = 3) => { let a = 1, s = 0, t = 0; for (let i = 0; i < oct; i++) { s += a * n2(x + i * 17.3, y - i * 9.1); t += a; a *= 0.5; x *= 2; y *= 2; } return s / t; };
}
