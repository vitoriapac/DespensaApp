// Uso rápido: comer uma marmita em 1 toque, descongelar para amanhã e busca em tudo.
import { keep, render, ui, wide } from '../app/router';
import { ic } from '../core/icons';
import { add, esc, fd, plural, today, uid } from '../core/utils';
import { commit, s, snap, toast } from '../data/store';
import { free, log, mealsOn, rname } from '../domain/stock';
import { lotArt } from '../ui/art';
import { buzz } from '../ui/effects';
import { openSearch, searchRun } from '../ui/search';
import { close, open } from '../ui/sheet';

/** Marca uma unidade deste lote como comida hoje. Usa a reserva de hoje, se houver; senão registra uma refeição avulsa. */
function eatLot(id: string) {
  const l = s.lots.find((x) => x.id === id); if (!l || l.qty <= 0) return;
  const t = today();
  const planned = s.meals.find((m) => m.date === t && m.rid === l.rid && (m.status === 'planned' || m.status === 'thawing'));
  if (!planned && free(l.rid) <= 0) { toast('Todas as unidades desta receita estão reservadas na agenda'); return; }
  snap();
  l.qty--;
  if (planned) Object.assign(planned, { status: 'done', lot: l.id, doneAt: Date.now() });
  else s.meals.push({ id: uid(), date: t, rid: l.rid, rname: rname(l.rid, l.rname), status: 'done', lot: l.id, doneAt: Date.now() });
  if (!s.days[t]) s.days[t] = { type: 'work' };
  log('consume', l.rid, l.id, -1, planned ? '' : 'Pelo card');
  buzz(); close(); keep();
  commit(`Bom almoço! ${l.qty ? (l.qty === 1 ? 'Resta 1 deste lote.' : `Restam ${l.qty} deste lote.`) : 'Este lote acabou.'}`, true);
}

/** Reserva uma unidade para amanhã e já marca como descongelando. */
function thawLot(id: string) {
  const l = s.lots.find((x) => x.id === id); if (!l) return;
  const tm = add(today(), 1);
  const m = mealsOn(tm).find((x) => x.rid === l.rid && x.status === 'planned');
  if (!m && free(l.rid) <= 0) { toast('Todas as unidades desta receita já estão reservadas'); return; }
  snap();
  if (m) m.status = 'thawing';
  else s.meals.push({ id: uid(), date: tm, rid: l.rid, rname: rname(l.rid, l.rname), status: 'thawing' });
  if (!s.days[tm]) s.days[tm] = { type: 'work' };
  buzz(); keep();
  commit(`Na geladeira para amanhã: ${rname(l.rid, l.rname)}`, true);
}

/** Lista as marmitas livres para escolher qual comeu, com um toque. */
function eatPick() {
  const lots = s.lots.filter((l) => l.qty > 0 && free(l.rid) > 0).sort((a, b) => a.best.localeCompare(b.best));
  const seen = new Set<string>();
  const one = lots.filter((l) => !seen.has(l.rid) && seen.add(l.rid));
  open(`<h2>Qual você comeu?</h2><p class="muted" style="margin:4px 0 12px">Toque na marmita. A que vence antes aparece primeiro.</p>
  ${one.length ? `<div class="list pick">${one.map((l) => `<button class="li pickrow" onclick="A.eatLot('${l.id}')"><div class="thumb">${lotArt(l)}</div><div class="t"><b>${esc(rname(l.rid, l.rname))}</b><span class="small muted">${plural(free(l.rid), 'livre', 'livres')} · até ${esc(fd(l.best))}</span></div>${ic('check')}</button>`).join('')}</div>`
    : `<p class="empty">Nenhuma marmita livre no congelador.</p>`}`);
}

export const quickActions = {
  eatLot, thawLot, eatPick,
  lotSel(id: string) { if (!wide()) return; ui.lsel = id; keep(); render(); },
  setOut(v: string) { const n = Math.round(+v); if (!(n > 0)) return; snap(); s.outPrice = n; keep(); commit('Preço atualizado'); },
  search: openSearch,
  gsearch: searchRun,
  /** Abre a receita a partir da busca (fecha a busca antes). */
  gsRecipe(id: string) { close(); setTimeout(() => (window as any).A.recipe(id), 30); },
  gsLot(id: string) { close(); location.hash = 'congelador'; setTimeout(() => (window as any).A.lotForm(id), 60); },
  gsGo(v: string, then?: string) { close(); (window as any).A.go(v); if (then) setTimeout(() => (window as any).A[then](), 80); },
  gsDo(fn: string) { close(); setTimeout(() => (window as any).A[fn](), 30); },
};
