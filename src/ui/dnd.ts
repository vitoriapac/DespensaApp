// Arrastar marmitas entre os dias da agenda (mouse/trackpad no computador).
import { A } from '../core/registry';

let mid = '';
document.addEventListener('dragstart', (e) => {
  const el = (e.target as Element).closest?.('[data-mid]') as HTMLElement | null;
  if (!el) return;
  mid = el.dataset.mid || '';
  e.dataTransfer?.setData('text/plain', mid);
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  document.body.classList.add('dragging');
});
document.addEventListener('dragend', () => { mid = ''; document.body.classList.remove('dragging'); document.querySelectorAll('.dropon').forEach((x) => x.classList.remove('dropon')); });
document.addEventListener('dragover', (e) => {
  if (!mid) return;
  const t = (e.target as Element).closest?.('[data-date]');
  if (!t) return;
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  document.querySelectorAll('.dropon').forEach((x) => x !== t && x.classList.remove('dropon'));
  t.classList.add('dropon');
});
document.addEventListener('drop', (e) => {
  const t = (e.target as Element).closest?.('[data-date]') as HTMLElement | null;
  if (!t || !mid) return;
  e.preventDefault();
  const id = mid; mid = '';
  A.moveMeal(id, t.dataset.date);
});
