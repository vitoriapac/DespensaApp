// Tela Ingredientes em casa.
import { catIco, ic } from '../core/icons';

import { esc, plural } from '../core/utils';
import { s } from '../data/store';
import { CATS, fmtQ } from '../domain/ingredients';
import { coverage, expDays, pantryBadge, recipesUsing } from '../domain/pantry';
import { phys } from '../domain/stock';
import { art } from '../ui/art';
import { emptyx } from '../ui/empty';

export const recipeRow=(r,sub?:string)=>`<div class="li"><div class="thumb">${art(r)}</div><div class="t"><b>${esc(r.name)}</b><span class="small muted">${sub||phys(r.id)+' no congelador'}</span></div><button class="btn sm alt" onclick="A.toProd('${r.id}',${r.yield})">${ic('chef')} Produzir</button></div>`;
export function vPantry(tabs){const ps=s.pantry.slice().sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999'));const soon=ps.filter(p=>{const d=expDays(p);return d!=null&&d<=7});const sugg=soon.length?recipesUsing(soon.map(p=>p.name)):[];
  const cov=s.recipes.filter(r=>!r.archived).map(r=>({r,...coverage(r)})).filter(x=>x.of&&x.have/x.of>=.5).sort((a,b)=>b.have/b.of-a.have/a.of).slice(0,4);
  const groups=CATS.map(c=>[c,ps.filter(p=>(p.cat||'Outros')===c)] as [string,any[]]).filter(g=>g[1].length);
  return`<div class="head"><div><h1>Ingredientes em casa</h1><p>${plural(ps.length,'item','itens')}${soon.length?' · '+soon.length+' vencem em até 7 dias':''}</p></div></div>${tabs}
  <div class="grid2"><div class="card">
   <form onsubmit="event.preventDefault();A.addPantry()"><label class="f" for="pnI" style="margin-top:0">Adicionar ingrediente</label><div class="row"><input id="pnI" placeholder="Ex.: 1 kg arroz" style="flex:2 1 160px"><input id="pnE" type="date" aria-label="Validade" style="flex:1 1 140px"><button class="btn">${ic('plus')} Adicionar</button></div><p class="note" style="margin-top:6px">A data é a validade (opcional). Os itens comprados entram aqui quando você conclui as compras.</p></form>
   ${groups.length?groups.map(([c,items])=>`<div class="cat"><h3 class="ch">${catIco(c)}${c}</h3>${items.map(p=>{const[bc,bt]=pantryBadge(p);return`<div class="item"><div class="t" onclick="A.pantryForm('${p.id}')"><b>${esc(p.name)}</b><div class="small muted">${p.q!=null?esc(fmtQ(p.q,p.u)):'quantidade não informada'}</div></div><span class="tag ${bc}">${esc(bt)}</span></div>`}).join('')}</div>`).join(''):emptyx('jar','Nada registrado ainda','Adicione o que tem em casa ou conclua uma compra para preencher automaticamente.')}
  </div><div class="stack">
   <div class="card stack"><h2>Use logo</h2>${soon.length?`<p>${soon.map(p=>`<b>${esc(p.name)}</b> (${esc(pantryBadge(p)[1])})`).join(', ')}</p>${sugg.length?`<p class="small muted">Receitas que usam esses ingredientes:</p><div class="list">${sugg.map(r=>recipeRow(r)).join('')}</div>`:'<p class="small muted">Nenhuma receita sua usa esses ingredientes ainda.</p>'}`:'<p class="muted">Nenhum ingrediente vence nos próximos 7 dias.</p>'}</div>
   <div class="card stack"><h2>Dá para fazer com o que tem</h2>${cov.length?`<div class="list">${cov.map(x=>recipeRow(x.r,`${x.have} de ${x.of} ingredientes em casa`)).join('')}</div>`:'<p class="muted">Registre ingredientes para ver sugestões.</p>'}<p class="note">Temperos não entram na conta. O nome precisa ser igual ao da receita; plural e acentos são ignorados.</p></div>
  </div></div>`}
