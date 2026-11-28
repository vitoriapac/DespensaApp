// Cardápio sugerido: escolhe receitas para a próxima produção equilibrando estoque, variedade de proteínas,
// favoritas, avaliações e ingredientes de casa que vencem logo.
import { s } from '../data/store';
import type { Recipe } from '../data/types';
import { coverage, expDays, nkey } from './pantry';
import { phys } from './stock';

export interface MenuItem { r: Recipe; n: number; why: string[]; score: number }

/** Sugere receitas e porções para somar `total` marmitas. `seed` muda a sugestão ("sugerir outra"). */
export function suggestMenu(total: number, seed = 0): MenuItem[] {
  const rs = s.recipes.filter((r) => !r.archived && r.ingredients.length);
  if (!rs.length || total <= 0) return [];
  const now = Date.now();
  const soon = s.pantry.filter((p) => { const d = expDays(p); return d != null && d <= 7; }).map((p) => nkey(p.name));
  let x = seed * 9301 + 49297; const rnd = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  const scored = rs.map((r) => {
    const why: string[] = []; let score = 0;
    const st = phys(r.id);
    score -= st * 1.5;
    if (st === 0) why.push('sem estoque no congelador'); else if (st <= 2) why.push(`só ${st} no congelador`);
    if (r.fav) { score += 4; why.push('favorita'); }
    if (r.rating >= 4) { score += r.rating - 2; why.push(`${r.rating} estrelas`); }
    const recent = s.moves.filter((m) => m.type === 'produce' && m.rid === r.id && now - m.ts < 21 * 864e5).reduce((a, m) => a + m.qty, 0);
    if (recent) score -= recent;
    const use = r.ingredients.filter((i) => soon.includes(nkey(i.n))).map((i) => i.n);
    if (use.length) { score += 4 * use.length; why.push(`usa ${use.join(', ')}, que ${use.length > 1 ? 'vencem' : 'vence'} logo`); }
    const cov = coverage(r);
    if (cov.of && cov.have / cov.of >= 0.5) { score += 2; why.push(`${cov.have} de ${cov.of} ingredientes já em casa`); }
    if (seed) score += rnd() * 6;
    return { r, n: 0, why, score };
  }).sort((a, b) => b.score - a.score);

  const k = Math.max(2, Math.min(rs.length, Math.round(total / 4) || 1));
  const pick: MenuItem[] = []; const count: Record<string, number> = {};
  const limit = Math.ceil(k / 2);
  for (const it of scored) {
    if (pick.length >= k) break;
    const p = it.r.protein || 'Outra';
    if ((count[p] || 0) >= limit) continue;
    pick.push(it); count[p] = (count[p] || 0) + 1;
  }
  for (const it of scored) { if (pick.length >= k) break; if (!pick.includes(it)) pick.push(it); }
  if (k >= 3 && !pick.some((i) => i.r.protein === 'Peixe')) {
    const fish = scored.find((i) => i.r.protein === 'Peixe');
    if (fish) { pick[pick.length - 1] = fish; fish.why.push('inclui peixe na semana'); }
  }
  const prots = new Set(pick.map((i) => i.r.protein));
  if (prots.size >= 3) pick[0].why.push(`${prots.size} proteínas diferentes no cardápio`);
  const base = Math.floor(total / pick.length); let rem = total - base * pick.length;
  pick.forEach((i) => { i.n = base + (rem-- > 0 ? 1 : 0); });
  return pick;
}
