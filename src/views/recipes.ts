// Tela Receitas.
import { ui, wide } from '../app/router';
import { recipeHtml } from '../actions/recipes';
import { splitView } from '../ui/split';
import { ic, pcol, protIco } from '../core/icons';

import { esc, money, norm, plural } from '../core/utils';
import { s } from '../data/store';
import { recipeCost } from '../domain/pantry';
import { R, phys } from '../domain/stock';
import { art, photoSrc } from '../ui/art';
import { emptyx } from '../ui/empty';
import { nutrition } from '../domain/nutrition';

export function vRecipes(){if(!wide())return vRecipeList();
  const live=s.recipes.filter(r=>!r.archived);if(!ui.rsel||!R(ui.rsel))ui.rsel=live[0]?.id;
  return splitView(vRecipeList(),ui.rsel?recipeHtml(ui.rsel):'<p class="muted">Escolha uma receita.</p>')}
export function vRecipeList(){const q=norm(ui.rq),f=ui.rf;const prots=[...new Set(s.recipes.filter(r=>!r.archived).map(r=>r.protein).filter(Boolean))];
  const list=s.recipes.filter(r=>(f==='Arquivadas'?r.archived:!r.archived)&&(f==='Todas'||f==='Arquivadas'||(f==='Favoritas'&&r.fav)||r.protein===f)&&(!q||norm(r.name+' '+r.category+' '+r.ingredients.map(i=>i.n).join(' ')).includes(q)));
  return`<div class="head"><div><h1>Receitas</h1><p>${plural(s.recipes.filter(r=>!r.archived).length,'receita','receitas')} na sua biblioteca</p></div><div class="row"><button class="btn alt" onclick="A.importForm()">${ic('ul')} Importar receita</button><button class="btn alt" onclick="A.builder()">${ic('grid')} Monte sua marmita</button><button class="btn desk" onclick="A.recipeForm()">${ic('plus')} Nova receita</button></div></div>
  <div class="row" style="margin-bottom:10px"><div style="position:relative;flex:1 1 220px"><span style="position:absolute;left:12px;top:12px;color:var(--muted)">${ic('search')}</span><input id="rq" value="${esc(ui.rq)}" placeholder="Buscar por nome ou ingrediente" style="padding-left:40px" oninput="A.search(this.value)" aria-label="Buscar receitas"></div></div>
  <div class="chips" style="margin-bottom:14px">${['Todas','Favoritas',...prots,'Arquivadas'].map(k=>`<button class="chip ichip ${f===k?'on':''}" onclick="A.set('rf','${esc(k)}')">${k==='Todas'?ic('grid'):k==='Favoritas'?ic('heart'):k==='Arquivadas'?ic('box'):protIco(k,'sm')}${esc(k)}</button>`).join('')}</div>
  <div class="cards" id="rlist">${list.map(r=>`<div class="card rcard ${photoSrc(r)?'hasph':''} ${wide()&&ui.rsel===r.id?'sel':''}" style="--pc:${pcol(r.protein)}" role="button" tabindex="0" onclick="A.recipe('${r.id}')" onkeydown="if(event.key==='Enter')A.recipe('${r.id}')"><div style="position:relative">${art(r)}<button class="fav ${r.fav?'on':''}" onclick="event.stopPropagation();A.fav('${r.id}')" aria-label="Favoritar">${ic('heart')}</button></div>
   <div class="b"><div class="row" style="gap:6px"><span class="tag ptag">${protIco(r.protein,'xs')}${esc(r.protein||'Outra')}</span>${phys(r.id)?`<span class="tag ok">${ic('snow')} ${phys(r.id)}</span>`:''}${(()=>{const x=nutrition(r);return x.reliable?`<span class="tag">${x.prot} g prot.</span>`:''})()}</div><h3>${esc(r.name)}</h3><span class="small muted">${r.time?r.time+' min · ':''}${r.yield} porções${recipeCost(r).v?' · '+money(recipeCost(r).v/r.yield)+'/porção':''}</span></div></div>`).join('')||emptyx('book','Nenhuma receita encontrada','Tente outra busca, outro filtro ou cadastre uma receita nova.',`<button class="btn" onclick="A.recipeForm()">${ic('plus')} Nova receita</button>`)}</div>
`}
