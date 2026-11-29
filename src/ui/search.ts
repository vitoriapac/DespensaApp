// Busca em tudo: telas, ações, receitas, congelador, ingredientes em casa e compras.
// Abre pela lupa, por Ctrl/Cmd+K ou "/"; setas escolhem, Enter abre.
import { setHTML } from '../core/dom';
import { NAV } from '../app/router';
import { ic, protIco } from '../core/icons';
import { $, esc, fd, norm } from '../core/utils';
import { s } from '../data/store';
import { fmtQ } from '../domain/ingredients';
import { rname } from '../domain/stock';
import { open } from './sheet';

type Hit = { g: string; t: string; sub: string; ico: string; act: string; score: number };

const ACTIONS: [string, string, string, string][] = [
  ['Nova receita', 'Cadastrar uma receita', 'plus', "A.gsDo('recipeForm')"],
  ['Importar receita', 'Colar texto de um site ou mensagem', 'ul', "A.gsDo('importForm')"],
  ['Registrar lote', 'Marmitas prontas para o congelador', 'snow', "A.gsDo('lotForm')"],
  ['Comi uma marmita', 'Escolher qual marmita você comeu', 'check', "A.gsDo('eatPick')"],
  ['Sugerir cardápio', 'Montar a próxima produção', 'spark', "A.gsGo('cozinhar','suggest')"],
  ['Planejar automático', 'Distribuir marmitas na agenda', 'cal', "A.gsDo('autoForm')"],
  ['Modo mercado', 'Lista de compras em tela cheia', 'cart', "A.gsDo('market')"],
  ['Etiquetas', 'Gerar PDF de etiquetas', 'tag', "A.gsDo('labelsForm')"],
  ['Monte sua marmita', 'Combinar proteína, carboidrato e legume', 'grid', "A.gsDo('builder')"],
  ['Trocar tema', 'Claro, escuro ou automático', 'half', "A.gsDo('theme')"],
];

function hits(q: string): Hit[] {
  const n = norm(q.trim());
  const sc = (txt: string) => { const x = norm(txt); if (!n) return 1; if (x.startsWith(n)) return 3; if (x.split(/\s+/).some((w) => w.startsWith(n))) return 2; return x.includes(n) ? 1 : 0; };
  const out: Hit[] = [];
  const push = (h: Omit<Hit, 'score'>, score: number) => { if (score) out.push({ ...h, score }); };
  if (!n) {
    ACTIONS.slice(0, 5).forEach(([t, sub, i, act]) => push({ g: 'Ações', t, sub, ico: ic(i), act }, 1));
    NAV.forEach(([k, l, i]) => push({ g: 'Ir para', t: l, sub: '', ico: ic(i), act: `A.gsGo('${k}')` }, 1));
    return out;
  }
  ACTIONS.forEach(([t, sub, i, act]) => push({ g: 'Ações', t, sub, ico: ic(i), act }, sc(t)));
  NAV.forEach(([k, l, i]) => push({ g: 'Ir para', t: l, sub: '', ico: ic(i), act: `A.gsGo('${k}')` }, sc(l)));
  s.recipes.filter((r) => !r.archived).forEach((r) => {
    const byName = sc(r.name), ing = r.ingredients.find((i) => sc(i.n));
    push({ g: 'Receitas', t: r.name, sub: byName ? `${r.protein || ''}${r.time ? ' · ' + r.time + ' min' : ''}` : `leva ${ing?.n}`, ico: protIco(r.protein, 'sm'), act: `A.gsRecipe('${r.id}')` }, byName ? byName + 1 : ing ? 1 : 0);
  });
  s.lots.filter((l) => l.qty > 0).forEach((l) => push({ g: 'Congelador', t: rname(l.rid, l.rname), sub: `${l.qty} un. · até ${fd(l.best)}${l.loc ? ' · ' + l.loc : ''}`, ico: ic('snow'), act: `A.gsLot('${l.id}')` }, sc(rname(l.rid, l.rname) + ' ' + l.loc)));
  s.pantry.forEach((p) => push({ g: 'Em casa', t: p.name, sub: p.q != null ? fmtQ(p.q, p.u) : '', ico: ic('box'), act: "A.gsGo('ingredientes')" }, sc(p.name)));
  s.shopping.items.filter((i) => !i.done).forEach((i) => push({ g: 'Compras', t: i.name, sub: fmtQ(i.q, i.u), ico: ic('cart'), act: "A.gsGo('compras')" }, sc(i.name)));
  const order = ['Ações', 'Ir para', 'Receitas', 'Congelador', 'Em casa', 'Compras'];
  return out.sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g) || b.score - a.score).slice(0, 40);
}

export function searchRun(q: string) {
  const hs = hits(q), box = $('#gres'); if (!box) return;
  let g = '', i = 0;
  const html = hs.map((h) => {
    const head = h.g !== g ? `<div class="gsh">${(g = h.g)}</div>` : '';
    return `${head}<button class="gsi ${i++ === 0 ? 'on' : ''}" onclick="${h.act}"><span class="gsic">${h.ico}</span><span class="t"><b>${esc(h.t)}</b>${h.sub ? `<span class="small muted">${esc(h.sub)}</span>` : ''}</span></button>`;
  }).join('');
  setHTML(box, html || `<p class="muted" style="padding:16px 4px">Nada encontrado para “${esc(q)}”.</p>`);
}

/** Setas e Enter dentro da busca. */
export function searchKey(e: KeyboardEvent) {
  const items = [...document.querySelectorAll<HTMLElement>('#gres .gsi')]; if (!items.length) return;
  let i = items.findIndex((x) => x.classList.contains('on'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); items[i]?.classList.remove('on');
    i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[i].classList.add('on'); items[i].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') { e.preventDefault(); (items[i] || items[0]).click(); }
}

export function openSearch() {
  open(`<div class="gsbar">${ic('search')}<input id="gq" type="text" placeholder="Buscar receitas, marmitas, ingredientes…" autocomplete="off" enterkeyhint="go" aria-label="Buscar em tudo" oninput="A.gsearch(this.value)"><kbd class="desk">Esc</kbd></div><div id="gres" class="gres" role="listbox"></div>`, 'srch');
  searchRun('');
  const inp = $('#gq') as HTMLInputElement;
  inp.addEventListener('keydown', searchKey);
  setTimeout(() => inp.focus(), 20);
}

const typing = (el: Element | null) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || (el as HTMLElement).isContentEditable);
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (e.key === '/' && !typing(document.activeElement) && $('#sheet').hidden) { e.preventDefault(); openSearch(); }
});
