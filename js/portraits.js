// 將領頭像（SVG）：物種臉型 × 服裝 × 個別變化
import { NATIONS, GENERALS } from './data.js';
import { shade } from './draw-util.js';
const FUR = {
  ox: ['#8b5a3c', '#5b4a44', '#c08a5a', '#a86b45', '#d8c4a8', '#6d4a38'],
  tiger: ['#f0a03c', '#e88a2c', '#f5b961', '#f4ead8', '#e2923a', '#d97a22'],
  horse: ['#a8643a', '#5a4a48', '#c98d55', '#e9ddc9', '#7a4a30', '#b9764a'],
  rooster: ['#fbf3e2', '#f2c877', '#d98a4a', '#fff8ec', '#8a5a48', '#efd9a8'],
  pig: ['#f6b6bd', '#f3a3ae', '#5d5358', '#f9c9c9', '#e89aa0', '#c98d86'],
};
const eye = (x, y, s, m) => (m === 1 ? `<path d="M${x - 5} ${y}q5 -5 10 0" stroke="#2a2024" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 1.15}" fill="#2a2024"/><circle cx="${x + s * 0.35}" cy="${y - s * 0.4}" r="${s * 0.36}" fill="#fff"/>`);
const brow = (x, y, d, fierce) => (fierce ? `<path d="M${x - 7} ${y - 3 * d}L${x + 7} ${y + 3 * d}" stroke="#2a2024" stroke-width="3.4" stroke-linecap="round"/>` : `<path d="M${x - 6} ${y + d}q6 -4 12 ${-2 * d}" stroke="#2a2024" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".75"/>`);
const HEAD = {
  ox: (f, v) => `<path d="M27 40Q8 36 9 14Q19 27 33 27Z" fill="#f3e6c8" stroke="#b79f74" stroke-width="1.4"/><path d="M73 40Q92 36 91 14Q81 27 67 27Z" fill="#f3e6c8" stroke="#b79f74" stroke-width="1.4"/>
    <ellipse cx="20" cy="47" rx="11" ry="6.5" transform="rotate(18 20 47)" fill="${shade(f, -0.15)}"/><ellipse cx="80" cy="47" rx="11" ry="6.5" transform="rotate(-18 80 47)" fill="${shade(f, -0.15)}"/>
    <path d="M27 42Q28 24 50 24Q72 24 73 42L71 66Q68 82 50 82Q32 82 29 66Z" fill="${f}"/><path d="M41 25Q50 40 59 25Q54 20 50 20Q46 20 41 25Z" fill="${shade(f, -0.35)}"/>
    <ellipse cx="50" cy="69" rx="20" ry="13.5" fill="${shade(f, 0.55)}"/><ellipse cx="42.5" cy="67" rx="3" ry="3.8" fill="#6b4438"/><ellipse cx="57.5" cy="67" rx="3" ry="3.8" fill="#6b4438"/><path d="M44 76q6 4 12 0" stroke="#6b4438" stroke-width="2" fill="none" stroke-linecap="round"/>${v % 3 === 1 ? '<path d="M46 71.5a4.5 5 0 1 0 8 0" fill="none" stroke="#e2b63c" stroke-width="2.4"/>' : ''}`,
  tiger: (f) => `<circle cx="27" cy="31" r="11" fill="${f}"/><circle cx="73" cy="31" r="11" fill="${f}"/><circle cx="27" cy="32" r="5.5" fill="#6d4a3a"/><circle cx="73" cy="32" r="5.5" fill="#6d4a3a"/>
    <path d="M22 52Q20 25 50 25Q80 25 78 52Q79 82 50 82Q21 82 22 52Z" fill="${f}"/><path d="M50 26v11M43 27l2 8M57 27l-2 8M43 33h14" stroke="#3a2a26" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 50l9 2M22 59l9 0M78 50l-9 2M78 59l-9 0M25 67l7 -2M75 67l-7 -2" stroke="#3a2a26" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse cx="42" cy="68" rx="11.5" ry="9.5" fill="#fff6e6"/><ellipse cx="58" cy="68" rx="11.5" ry="9.5" fill="#fff6e6"/><path d="M45 60h10l-5 6Z" fill="#c4574e"/><path d="M50 66v4M43 73q3.500 3 7 -1.500q3.500 4.500 7 1.500" stroke="#3a2a26" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  horse: (f) => `<path d="M33 30L29 9L44 24Z" fill="${f}"/><path d="M67 30L71 9L56 24Z" fill="${f}"/><path d="M34 26L32 15L40 23Z" fill="${shade(f, -0.3)}"/><path d="M66 26L68 15L60 23Z" fill="${shade(f, -0.3)}"/>
    <path d="M31 40Q31 22 50 22Q69 22 69 40L65 68Q63 86 50 86Q37 86 35 68Z" fill="${f}"/><path d="M50 22L45 60Q50 64 55 60Z" fill="#fff" opacity=".82"/>
    <path d="M35 68Q37 86 50 86Q63 86 65 68Q58 62 50 62Q42 62 35 68Z" fill="${shade(f, -0.22)}"/><ellipse cx="43.500" cy="72" rx="2.600" ry="3.600" fill="#2f2322"/><ellipse cx="56.500" cy="72" rx="2.600" ry="3.600" fill="#2f2322"/><path d="M45 80q5 2.500 10 0" stroke="#2f2322" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M50 8Q34 12 41 36Q46 30 47 24Q50 32 55 37Q63 14 50 8Z" fill="${shade(f, -0.5)}"/>`,
  rooster: (f) => `<path d="M34 28Q28 10 40 14Q42 2 51 11Q61 2 62 14Q74 11 67 29Z" fill="#d93a35"/><path d="M25 56Q24 26 50 26Q76 26 75 56Q75 82 50 82Q25 82 25 56Z" fill="${f}"/>
    <path d="M25 58Q20 74 30 84Q31 70 34 64ZM75 58Q80 74 70 84Q69 70 66 64Z" fill="${shade(f, -0.18)}"/><path d="M43 68Q40 86 48 84Q50 78 50 72Q50 78 52 84Q60 86 57 68Z" fill="#d93a35"/>
    <path d="M36 58Q50 46 64 58Q58 72 50 73Q42 72 36 58Z" fill="#f2ac2e"/><path d="M36 58Q50 65 64 58" stroke="#b5741a" stroke-width="2" fill="none"/>`,
  pig: (f, v) => `<path d="M26 40L15 17Q32 17 42 29Z" fill="${shade(f, -0.1)}"/><path d="M74 40L85 17Q68 17 58 29Z" fill="${shade(f, -0.1)}"/><path d="M26 34L21 22Q31 23 36 29Z" fill="${shade(f, -0.32)}"/><path d="M74 34L79 22Q69 23 64 29Z" fill="${shade(f, -0.32)}"/>
    <path d="M20 54Q19 25 50 25Q81 25 80 54Q80 83 50 83Q20 83 20 54Z" fill="${f}"/><ellipse cx="50" cy="63" rx="14" ry="10" fill="${shade(f, -0.14)}"/><ellipse cx="45" cy="63" rx="2.600" ry="4" fill="#7a4048"/><ellipse cx="55" cy="63" rx="2.600" ry="4" fill="#7a4048"/><path d="M42 76q8 4.500 16 0" stroke="#7a4048" stroke-width="2.200" fill="none" stroke-linecap="round"/>
    <circle cx="29" cy="63" r="5" fill="#ef7d8c" opacity=".45"/><circle cx="71" cy="63" r="5" fill="#ef7d8c" opacity=".45"/>${v % 3 === 2 ? '<path d="M37 73q-4 -4 -3 -11q5 3 7 9ZM63 73q4 -4 3 -11q-5 3 -7 9Z" fill="#fffaf0" stroke="#cfc0a5"/>' : ''}`,
};
const EYES = { ox: [37, 50, 4], tiger: [37, 51, 4.6], horse: [38.5, 47, 4], rooster: [36.5, 47, 4.2], pig: [36, 49, 3.8] };
function hat(type, v, col, dark, sp) {
  const y = sp === 'horse' ? -5 : 0, metal = v % 2 ? '#c9a548' : '#8c97a3', md = v % 2 ? '#8f6d1e' : '#5a6572';
  if (type === 'c') return v % 2
    ? `<g transform="translate(0 ${y})"><path d="M33 27Q33 7 50 7Q67 7 67 27Q50 21 33 27Z" fill="#2c2f3b"/><path d="M3 22Q18 16 34 22L34 26Q18 21 4 27ZM97 22Q82 16 66 22L66 26Q82 21 96 27Z" fill="#2c2f3b"/><rect x="46" y="14" width="8" height="8" rx="2" fill="#5bbf9a" stroke="#e2b63c" stroke-width="1.600"/></g>`
    : `<g transform="translate(0 ${y})"><path d="M35 26L38 6Q50 1 62 6L65 26Q50 20 35 26Z" fill="${dark}"/><path d="M38 6Q50 1 62 6L62.500 10Q50 5 37.500 10Z" fill="#e2b63c"/><path d="M24 17L76 13" stroke="#e2b63c" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="17" r="3" fill="#5bbf9a"/></g>`;
  if (type === 'm') return `<g transform="translate(0 ${y})"><path d="M50 -4Q61 -9 72 1Q61 0 53 8Z" fill="${col}"/><rect x="48" y="0" width="4" height="9" fill="${md}"/><path d="M26 36Q24 7 50 7Q76 7 74 36Q66 26 50 25Q34 26 26 36Z" fill="${metal}"/><path d="M50 7Q76 7 74 36Q66 26 50 25Z" fill="${md}" opacity=".55"/><path d="M26 36Q34 26 50 25Q66 26 74 36L73 40Q64 31 50 30Q36 31 27 40Z" fill="${dark}"/><path d="M45 14L50 9L55 14L50 26Z" fill="#e8503a" stroke="#f0c446" stroke-width="1.600"/></g>`;
  return `<g transform="translate(0 ${y})"><path d="M26 31Q50 17 74 31L73.500 37Q50 23 26.500 37Z" fill="${col}"/><circle cx="50" cy="26.500" r="4.500" fill="#f0c446" stroke="${dark}" stroke-width="1.500"/><path d="M74 32q12 0 15 10q-9 -3 -15 -5Z" fill="${col}"/></g>`;
}
export function portrait(nation, i, size = 56, o = {}) {
  const g = GENERALS[nation][i], N = NATIONS[nation], v = i, f = FUR[nation][(i * 5 + 1) % 6], [ex, ey, es] = EYES[nation], fierce = g.type === 'm' || g.mig > 80;
  const m = g.type === 'c' && v % 4 === 3 ? 1 : 0, bg = g.title ? `<rect width="100" height="100" fill="${shade(N.color, 0.35)}"/><path d="M50 50L${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * 0.7854, b = a + 0.39; return `${(50 + Math.cos(a) * 90).toFixed(0)} ${(50 + Math.sin(a) * 90).toFixed(0)}L${(50 + Math.cos(b) * 90).toFixed(0)} ${(50 + Math.sin(b) * 90).toFixed(0)}L50 50`; }).join('L')}Z" fill="#fff" opacity=".22"/>` : `<rect width="100" height="100" fill="${shade(N.color, 0.6)}"/>`;
  const robe = g.type === 'm' ? `<path d="M10 104Q12 78 36 76L64 76Q88 78 90 104Z" fill="#6c7884"/><path d="M8 100Q8 80 28 78L34 100ZM92 100Q92 80 72 78L66 100Z" fill="${N.color}"/><path d="M8 91l24 -2M10 85l20 -2M92 91l-24 -2M90 85l-20 -2" stroke="${N.dark}" stroke-width="1.800"/><path d="M40 77L50 90L60 77Z" fill="#c8402f"/>`
    : `<path d="M12 104Q14 80 38 77L62 77Q86 80 88 104Z" fill="${g.type === 'c' ? ['#f2ede0', '#3f7f86', '#7b5a9c', '#c9853a'][v % 4] : N.color}"/><path d="M36 78L50 98L64 78L58 76L50 88L42 76Z" fill="${g.type === 'c' ? N.color : '#f2ede0'}"/>`;
  const beard = nation !== 'rooster' && v % 5 === 3 ? `<path d="M41 80Q50 100 59 80Q50 84 41 80Z" fill="#e9e4da"/>` : '';
  const scar = v % 6 === 5 && g.type !== 'c' ? '<path d="M66 40l-5 16" stroke="#b0423c" stroke-width="2.200" stroke-linecap="round"/>' : '';
  return `<svg class="pt${o.gray ? ' gray' : ''}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${bg}${robe}<g transform="translate(6.500 9) scale(.87)">${HEAD[nation](f, v)}${eye(ex, ey, es, m)}${eye(100 - ex, ey, es, m)}${brow(ex, ey - 9, 1, fierce)}<g transform="translate(100 0) scale(-1 1)">${brow(ex, ey - 9, 1, fierce)}</g>${scar}${beard}${hat(g.type, v, N.color, N.dark, nation)}</g></svg>`;
}
export function nationFace(nation, size) { return portrait(nation, { ox: 1, tiger: 0, horse: 0, rooster: 0, pig: 0 }[nation], size); }
