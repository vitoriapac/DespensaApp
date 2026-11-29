// Deslizar cards no celular: para a direita "comi uma", para a esquerda "descongelar para amanhã".
// O card precisa de data-swr / data-swl com o código da ação (ex.: "A.eatLot('id')").
import { runH } from '../core/dom';
import { buzz } from './effects';

const LIMIT = 0.32;           // fração da largura para confirmar
let st: { el: HTMLElement; x: number; y: number; dx: number; lock: '' | 'x' | 'y'; id: number } | null = null;
let blockClick = false;

function setX(el: HTMLElement, dx: number) {
  el.style.transform = dx ? `translateX(${dx}px)` : '';
  const w = el.offsetWidth || 1, wrap = el.parentElement;
  if (wrap) {
    wrap.classList.toggle('swr', dx > 8);
    wrap.classList.toggle('swl', dx < -8);
    wrap.classList.toggle('swok', Math.abs(dx) / w >= LIMIT);
  }
}

document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  const el = (e.target as Element).closest?.('[data-swr],[data-swl]') as HTMLElement | null;
  if (!el || (e.target as Element).closest('button,input,select,a,label')) return;
  st = { el, x: e.clientX, y: e.clientY, dx: 0, lock: '', id: e.pointerId };
}, { passive: true });

document.addEventListener('pointermove', (e) => {
  if (!st || e.pointerId !== st.id) return;
  const dx = e.clientX - st.x, dy = e.clientY - st.y;
  if (!st.lock) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    st.lock = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y';
    if (st.lock === 'x') st.el.classList.add('swiping');
  }
  if (st.lock !== 'x') return;
  const can = (dx > 0 && st.el.dataset.swr) || (dx < 0 && st.el.dataset.swl);
  st.dx = can ? dx : dx / 6;
  setX(st.el, st.dx);
}, { passive: true });

function end(e: PointerEvent) {
  if (!st || e.pointerId !== st.id) return;
  const { el, dx, lock } = st; st = null;
  el.classList.remove('swiping');
  if (lock !== 'x') { setX(el, 0); return; }
  blockClick = true; setTimeout(() => { blockClick = false; }, 350);
  const ok = Math.abs(dx) / (el.offsetWidth || 1) >= LIMIT;
  const code = dx > 0 ? el.dataset.swr : el.dataset.swl;
  setX(el, 0);
  el.parentElement?.classList.remove('swr', 'swl', 'swok');
  if (ok && code) { buzz(); runH(code, el, e); }
}
document.addEventListener('pointerup', end);
document.addEventListener('pointercancel', end);
// Depois de deslizar, o toque não deve abrir o card.
document.addEventListener('click', (e) => { if (blockClick) { e.stopPropagation(); e.preventDefault(); blockClick = false; } }, true);

/** Envolve um card com o fundo que aparece ao deslizar. */
export function swipeWrap(inner: string, right: string, left: string) {
  return `<div class="swwrap"><div class="swbg"><span class="swR">${right}</span><span class="swL">${left}</span></div>${inner}</div>`;
}
