// Ações da produção: porções, lista de compras, finalizar produção.
import { keep, render, ui } from '../app/router';
import { ic } from '../core/icons';
import { A } from '../core/registry';
import { $, add, esc, fd, plural, today, uid } from '../core/utils';
import { commit, s, snap, toast } from '../data/store';

import { fmtQ } from '../domain/ingredients';
import { nkey, pantryQty, unitPrice, usePantry } from '../domain/pantry';
import { log, phys, R } from '../domain/stock';
import { art } from '../ui/art';
import { confetti } from '../ui/effects';
import { ask, close, open, val } from '../ui/sheet';
import { aggregate, need } from '../views/cook';
import { suggestMenu } from '../domain/menu';

export const cookActions={
 ck(v){ui.ck=v;const h=v==='compras'?'compras':v==='casa'?'ingredientes':'cozinhar';if(location.hash!=='#'+h)location.hash=h;else render()},
 prod(k,v){s.prod[k]=k==='safety'?Math.max(0,+v||0):v;keep();commit()},
 period(d){s.prod.start=today();s.prod.end=add(today(),d);commit()},
 tgt(id,n){s.prod.targets[id]=Math.max(0,(s.prod.targets[id]||0)+n);keep();commit()},
 zero(){snap();s.prod.targets={};commit('Porções zeradas',true)},
 suggest(seed){const N=need().n||12;const items=suggestMenu(N,+seed||0);if(!items.length)return toast('Cadastre receitas para receber sugestões');ui.sug={seed:+seed||0,items:items.map(i=>({rid:i.r.id,n:i.n}))};
  open(`<h2>Cardápio sugerido</h2><p class="muted">${need().n?`${N} marmitas para o período escolhido`:`O estoque já cobre o período; sugestão para ${N} marmitas`}, equilibrando estoque, variedade, favoritas e o que vence em casa.</p>
  <div class="list" style="margin-top:10px">${items.map(i=>`<div class="li" style="align-items:flex-start"><div class="thumb">${art(i.r)}</div><div class="t"><b>${esc(i.r.name)}</b><span class="small muted">${i.n} porções · ${esc(i.r.protein||'')}</span>${i.why.length?`<span class="small" style="display:block;margin-top:2px">${esc(i.why.join(' · '))}</span>`:''}</div></div>`).join('')}</div>
  <div class="acts" style="margin-top:16px"><button class="btn" onclick="A.applySuggest()">${ic('check')} Usar este cardápio</button><button class="btn ghost" onclick="A.suggest(${(+seed||0)+1})">${ic('spark')} Sugerir outro</button></div>`)},
 applySuggest(){const sg=ui.sug;if(!sg)return;snap();s.prod.targets={};sg.items.forEach(i=>{s.prod.targets[i.rid]=i.n});close();ui.ck='plano';commit('Cardápio aplicado ao plano',true)},
 repeat(id){const h=(s.prodHist||[]).find(x=>x.id===id);if(!h)return;snap();s.prod.targets={};let miss=0;h.items.forEach(i=>{const r=R(i.rid);if(r&&!r.archived)s.prod.targets[i.rid]=(s.prod.targets[i.rid]||0)+i.q;else miss++});
  commit('Produção de '+fd(h.date,{day:'numeric',month:'long'})+' copiada para o plano'+(miss?` · ${miss} receita(s) não existem mais`:''),true)},
 distribute(){const N=need().n;if(!N)return toast('O estoque já cobre o período');const rs=s.recipes.filter(r=>!r.archived);
  let pick=rs.filter(r=>(s.prod.targets[r.id]||0)>0);if(!pick.length){pick=rs.slice().sort((a,b)=>(+b.fav-+a.fav)||(phys(a.id)-phys(b.id))).slice(0,Math.min(rs.length,Math.max(2,Math.ceil(N/4))))}
  snap();s.prod.targets={};const base=Math.floor(N/pick.length);let rem=N-base*pick.length;pick.forEach(r=>{s.prod.targets[r.id]=base+(rem-->0?1:0)});commit(`${N} marmitas distribuídas em ${plural(pick.length,'receita','receitas')}`,true)},
 genShop(){const go=()=>{const keepM=s.shopping.items.filter(i=>i.src==='manual');const items=aggregate().map(i=>{let q=i.q,have=false,note='';const av=i.q==null?(s.pantry.some(p=>nkey(p.name)===nkey(i.name))?Infinity:0):pantryQty(i.name,i.u);
     if(av===Infinity){have=true;note='em casa'}else if(av>0){const d=Math.min(av,q);q-=d;if(q<=1e-6){have=true;q=i.q;note='em casa'}else note=fmtQ(d,i.u)+' já em casa'}
     if(q!=null&&i.u!=='g'&&i.u!=='ml')q=Math.ceil(q-1e-9);const up=q!=null?unitPrice(i.name,i.u):null;
     return{id:uid(),name:i.name,q,u:i.u,cat:i.cat,done:false,have,note,price:0,est:up!=null?Math.round(up*q*100)/100:0,src:'plan'}});
   s.shopping={items:[...items,...keepM],created:today()};ui.ck='compras';const hv=items.filter(i=>i.have).length;commit(plural(items.length-hv,'item para comprar','itens para comprar')+(hv?' · '+hv+' já em casa':''),true)};
  snap();if(s.shopping.items.some(i=>i.src==='plan'&&(i.done||i.price||i.have)))ask('Recalcular a lista?','Itens do plano já marcados serão recalculados. Itens adicionados à mão continuam.','Recalcular',go);else go()},
 step(k,v){s.prod.check=s.prod.check||{};s.prod.check[k]=v;keep();commit()},
 resetCheck(){s.prod.check={};commit()},
 finishForm(){const rs=s.recipes.filter(r=>(s.prod.targets[r.id]||0)>0);open(`<h2>Finalizar produção</h2><p class="muted">Confirme quantas marmitas saíram de cada receita. Elas entram no congelador como lotes.</p>
  ${rs.map(r=>`<div class="li"><div class="thumb">${art(r)}</div><div class="t"><b>${esc(r.name)}</b><span class="small muted">Consumir até ${esc(fd(add(today(),r.bestDays||60)))}</span></div><input type="number" min="0" id="fp-${r.id}" value="${s.prod.targets[r.id]}" style="width:80px" aria-label="Quantidade produzida"></div>`).join('')}
  <div class="fields"><div><label class="f" for="fpD">Data de preparo</label><input type="date" id="fpD" value="${today()}"></div><div><label class="f" for="fpL">Local</label><input id="fpL" placeholder="Ex.: gaveta 1"></div></div>
  ${s.pantry.length?'<label class="row" style="margin-top:14px"><input type="checkbox" id="fpP" checked> Dar baixa nos ingredientes usados em Ingredientes em casa</label>':''}
  <div class="acts" style="margin-top:16px"><button class="btn" onclick="A.finish()">${ic('snow')} Adicionar ao congelador</button></div>`)},
 finish(){const rs=s.recipes.filter(r=>(s.prod.targets[r.id]||0)>0);const d=val('fpD')||today(),loc=val('fpL');snap();let n=0;
  const dp=$('#fpP')?.checked;const ids=[];let used=0;
  rs.forEach(r=>{const q=Math.max(0,Math.floor(+val('fp-'+r.id)||0));if(!q)return;const l={id:uid(),rid:r.id,rname:r.name,qty:q,produced:q,made:d,frozen:d,best:add(d,r.bestDays||60),loc,weight:0,notes:''};s.lots.push(l);ids.push(l.id);log('produce',r.id,l.id,q,'Produção');n+=q;
   if(dp)r.ingredients.forEach(i=>{if(i.q!=null&&usePantry(i.n,i.u,i.q*q/r.yield))used++})});
  const items=rs.map(r=>({rid:r.id,rname:r.name,q:Math.max(0,Math.floor(+val('fp-'+r.id)||0))})).filter(x=>x.q);if(items.length){s.prodHist=s.prodHist||[];s.prodHist.push({id:uid(),date:d,items});if(s.prodHist.length>20)s.prodHist.shift()}
  s.prod.targets={};s.prod.check={};close();ui.ck='plano';commit(`${n} marmitas no congelador`+(used?` · ${used} ingredientes baixados`:''),true);if(n)confetti();location.hash='congelador';
  if(ids.length)setTimeout(()=>A.labelsForm(ids.join(','),'Produção registrada!'),60)},
};
