// Gráficos em SVG (sem biblioteca): barras por mês, barras empilhadas e rosca.
// Marcas finas com pontas arredondadas, grade discreta, dica ao passar o dedo/mouse (<title>)
// e tabela opcional com os mesmos números.
import { esc } from '../core/utils';

export type Bar = { label: string; value: number; tip: string };

const W = 320, H = 150, PADL = 4, PADB = 22, PADT = 18;

/** Barras verticais de uma série (ex.: gasto por mês). O último valor e o maior ganham rótulo. */
export function barChart(data: Bar[], color = 'var(--moss)', fmt: (n: number) => string = String) {
  const mx = Math.max(1, ...data.map((d) => d.value));
  const n = data.length, slot = (W - PADL * 2) / n, bw = Math.min(34, slot * 0.56);
  const ih = H - PADB - PADT;
  const imax = data.findIndex((d) => d.value === mx);
  const bars = data.map((d, i) => {
    const h = d.value ? Math.max(4, (d.value / mx) * ih) : 0;
    const x = PADL + slot * i + (slot - bw) / 2, y = H - PADB - h;
    const label = d.value && (i === n - 1 || i === imax) ? `<text x="${x + bw / 2}" y="${y - 5}" class="cv">${esc(fmt(d.value))}</text>` : '';
    return `<g class="cb"><rect x="${PADL + slot * i}" y="${PADT - 6}" width="${slot}" height="${ih + 6}" fill="transparent"/><title>${esc(d.tip)}</title>
      ${h ? `<path d="${topRounded(x, y, bw, h)}" fill="${color}"/>` : ''}${label}
      <text x="${x + bw / 2}" y="${H - 6}" class="cx">${esc(d.label)}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img">${grid(ih)}${bars}</svg>`;
}

/** Duas séries empilhadas por mês (ex.: consumidas e descartadas). 2px de folga entre os segmentos. */
export function stackChart(rows: { label: string; a: number; b: number }[], names: [string, string], colors: [string, string]) {
  const mx = Math.max(1, ...rows.map((r) => r.a + r.b));
  const n = rows.length, slot = (W - PADL * 2) / n, bw = Math.min(34, slot * 0.56), ih = H - PADB - PADT;
  const bars = rows.map((r, i) => {
    const x = PADL + slot * i + (slot - bw) / 2;
    const ha = r.a ? Math.max(3, (r.a / mx) * ih) : 0, hb = r.b ? Math.max(4, (r.b / mx) * ih) : 0;
    const ya = H - PADB - ha, yb = ya - hb - (ha && hb ? 2 : 0);
    const pa = ha ? (hb ? `<rect x="${x}" y="${ya}" width="${bw}" height="${ha}" fill="${colors[0]}"/>` : `<path d="${topRounded(x, ya, bw, ha)}" fill="${colors[0]}"/>`) : '';
    const pb = hb ? `<path d="${topRounded(x, yb, bw, hb)}" fill="${colors[1]}"/>` : '';
    return `<g class="cb"><rect x="${PADL + slot * i}" y="${PADT - 6}" width="${slot}" height="${ih + 6}" fill="transparent"/><title>${esc(`${r.label}: ${r.a} ${names[0].toLowerCase()} · ${r.b} ${names[1].toLowerCase()}`)}</title>${pa}${pb}
      <text x="${x + bw / 2}" y="${H - 6}" class="cx">${esc(r.label)}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img">${grid(ih)}${bars}</svg>
  <div class="clegend"><span><i style="background:${colors[0]}"></i>${esc(names[0])}</span><span><i style="background:${colors[1]}"></i>${esc(names[1])}</span></div>`;
}

/** Rosca com total no centro; legenda ao lado com nome, quantidade e %. */
export function donut(parts: { name: string; value: number; color: string; icon?: string }[], center: string, sub: string) {
  const tot = parts.reduce((a, p) => a + p.value, 0) || 1, r = 52, C = 2 * Math.PI * r, gap = parts.length > 1 ? 2.5 : 0;
  let acc = 0;
  const arcs = parts.map((p) => {
    const len = (p.value / tot) * C, rot = (acc / tot) * 360 - 90; acc += p.value;
    return `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${p.color}" stroke-width="18" stroke-dasharray="${Math.max(0.5, len - gap).toFixed(1)} ${C.toFixed(1)}" transform="rotate(${rot.toFixed(1)} 70 70)"><title>${esc(`${p.name}: ${p.value} (${Math.round((p.value / tot) * 100)}%)`)}</title></circle>`;
  }).join('');
  return `<div class="donut"><div class="dring"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(parts.map((p) => `${p.name} ${p.value}`).join(', '))}"><circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="18"/>${arcs}</svg><div class="dc"><b>${esc(center)}</b><span>${esc(sub)}</span></div></div>
  <div class="dleg">${parts.map((p) => `<div class="row" style="gap:8px"><i style="background:${p.color}"></i>${p.icon || ''}<span class="grow">${esc(p.name)}</span><b class="num">${p.value}</b><span class="muted small num">${Math.round((p.value / tot) * 100)}%</span></div>`).join('')}</div></div>`;
}

/** Tabela com os mesmos números do gráfico (acessibilidade e conferência). */
export function chartTable(head: string[], rows: (string | number)[][]) {
  return `<details class="ctable"><summary>Ver em tabela</summary><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
}

function grid(ih: number) {
  return [0, 0.5, 1].map((f) => `<line x1="0" x2="${W}" y1="${(H - PADB - ih * f).toFixed(1)}" y2="${(H - PADB - ih * f).toFixed(1)}" class="cg"/>`).join('');
}
/** Retângulo com só as pontas de cima arredondadas (4px), apoiado na base. */
function topRounded(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
}
