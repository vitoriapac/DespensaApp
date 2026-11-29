// Atalhos de teclado no computador. "?" mostra a lista.
import { NAV, ui } from '../app/router';
import { A } from '../core/registry';
import { $ } from '../core/utils';
import { open } from './sheet';

const typing = (el: Element | null) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || (el as HTMLElement).isContentEditable);

export const SHORTCUTS: [string, string][] = [
  ['Ctrl K  ou  /', 'Buscar em tudo'],
  ['N', 'Novo item da tela (receita, lote, item de compra…)'],
  ['C', 'Comi uma marmita'],
  ['1 – 8', NAV.map((n, i) => `${i + 1} ${n[1]}`).join(' · ')],
  ['J  /  K', 'Próximo / anterior na lista (Receitas e Congelador)'],
  ['Esc', 'Fechar janela'],
  ['?', 'Mostrar estes atalhos'],
];

export function showKeys() {
  open(`<h2>Atalhos de teclado</h2><div class="list keys">${SHORTCUTS.map(([k, d]) => `<div class="li"><span class="kk">${k.split('  ').map((x) => `<kbd>${x.trim()}</kbd>`).join(' ')}</span><span class="t small">${d}</span></div>`).join('')}</div>`);
}

function newHere() {
  const v = ui.view;
  if (v === 'receitas') return A.recipeForm();
  if (v === 'congelador') return A.lotForm();
  if (v === 'cozinhar' && ui.ck === 'compras') return A.qa('item');
  if (v === 'cozinhar' && ui.ck === 'casa') return A.qa('pantry');
  if (v === 'agenda') return A.day(ui.sel);
  return A.quick();
}

/** Move a seleção do painel (receita ou lote) para o próximo/anterior. */
function step(d: number) {
  const sel = ui.view === 'receitas' ? '.rcard' : ui.view === 'congelador' ? '.lot' : '';
  if (!sel) return;
  const els = [...document.querySelectorAll<HTMLElement>(sel)];
  if (!els.length) return;
  const i = els.findIndex((e) => e.classList.contains('sel'));
  const n = els[Math.max(0, Math.min(els.length - 1, i + d))];
  n.click(); setTimeout(() => document.querySelector<HTMLElement>(sel + '.sel')?.scrollIntoView({ block: 'nearest' }), 30);
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || typing(document.activeElement) || !$('#sheet').hidden) return;
  const k = e.key;
  if (k === '?') { e.preventDefault(); showKeys(); }
  else if (k === 'n' || k === 'N') { e.preventDefault(); newHere(); }
  else if (k === 'c' || k === 'C') { e.preventDefault(); A.eatPick(); }
  else if (k === 'j' || k === 'J') { e.preventDefault(); step(1); }
  else if (k === 'k' || k === 'K') { e.preventDefault(); step(-1); }
  else if (/^[1-8]$/.test(k)) { e.preventDefault(); location.hash = NAV[+k - 1][0]; }
});
