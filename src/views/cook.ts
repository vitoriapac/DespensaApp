// Tela Cozinhar: plano de produção e cálculo de ingredientes.
import { ui } from '../app/router';
import { ic } from '../core/icons';

import { esc, fd, money, norm, plural, today } from '../core/utils';
import { s } from '../data/store';
import { CATS, catOf, fmtQ } from '../domain/ingredients';
import { recipeCost } from '../domain/pantry';
import { phys, totPhys, workDaysBetween } from '../domain/stock';
import { art } from '../ui/art';
import { vCrono } from './crono';
import { vPantry } from './pantry';
import { vShop } from './shopping';

export function need(){const p=s.prod;const wdays=workDaysBetween(p.start<today()?today():p.start,p.end);const ph=totPhys();return{wdays,ph,safety:+p.safety||0,n:Math.max(0,wdays+(+p.safety||0)-ph)}}
export function vCook(){const tabs=`<div class="seg scrollseg" style="margin-bottom:16px">${[['plano','Plano'],['compras','Compras'],['casa','Em casa'],['crono','Etapas']].map(([k,l])=>`<button class="${ui.ck===k?'on':''}" onclick="A.ck('${k}')">${l}</button>`).join('')}</div>`;
  if(ui.ck==='compras')return vShop(tabs);if(ui.ck==='crono'||ui.ck==='check')return vCrono(tabs);if(ui.ck==='casa')return vPantry(tabs);
  const N=need(),p=s.prod,rs=s.recipes.filter(r=>!r.archived);const tot=Object.values(p.targets).reduce((a,b)=>a+(+b||0),0);
  const cost=rs.reduce((a,r)=>a+recipeCost(r).v*(p.targets[r.id]||0)/r.yield,0);const pct=N.n?Math.min(100,tot/N.n*100):100;
  return`<div class="head"><div><h1>Cozinhar</h1><p>Quanto preparar e o que comprar.</p></div></div>${tabs}
  <div class="grid2"><div class="stack">
   <div class="card"><h2>Período a abastecer</h2><div class="fields"><div><label class="f" for="pS">De</label><input type="date" id="pS" value="${p.start}" onchange="A.prod('start',this.value)"></div><div><label class="f" for="pE">Até</label><input type="date" id="pE" value="${p.end}" onchange="A.prod('end',this.value)"></div><div><label class="f" for="pF">Margem de segurança</label><input type="number" min="0" id="pF" value="${p.safety}" onchange="A.prod('safety',this.value)"></div></div>
    <div class="chips" style="margin-top:12px">${[['1 semana',6],['2 semanas',13],['1 mês',29]].map(([l,d])=>`<button class="chip" onclick="A.period(${d})">${l}</button>`).join('')}</div></div>
   <div class="card"><div class="row between"><h2>Receitas e porções</h2><div class="row" style="gap:6px"><button class="btn sm" onclick="A.suggest(0)">${ic('spark')} Sugerir cardápio</button><button class="btn sm alt" onclick="A.distribute()">Distribuir</button></div></div>
    <div class="list" style="margin-top:6px">${rs.map(r=>{const n=p.targets[r.id]||0;return`<div class="li"><div class="thumb">${art(r)}</div><div class="t"><b>${esc(r.name)}</b><span class="small muted">${n?(Math.round(n/r.yield*100)/100).toLocaleString('pt-BR')+'× a receita':'Rende '+r.yield+' por receita'} · ${phys(r.id)} no congelador</span></div><div class="stepper"><button onclick="A.tgt('${r.id}',-1)" aria-label="Menos">${ic('minus')}</button><span>${n}</span><button onclick="A.tgt('${r.id}',1)" aria-label="Mais">${ic('plus')}</button></div></div>`}).join('')}</div></div></div>
  <div class="stack" style="position:sticky;top:16px">
   <div class="card stack"><span class="kicker">Você precisa de</span><div class="fig" style="font-size:52px">${N.n}<span style="font-size:20px"> marmitas</span></div>
    <p class="small muted">${plural(N.wdays,'dia de trabalho','dias de trabalho')} no período + ${N.safety} de segurança − ${N.ph} no congelador.</p>
    <div class="bar"><i style="width:${pct}%"></i></div><p><b>${tot}</b> planejadas${N.n?' de '+N.n:''}${cost?` · custo estimado <b class="nowrap">${money(cost)}</b>`:''}</p>
    ${!N.wdays?`<div class="alert">${ic('users')}<div class="grow">Nenhum dia de trabalho no período.</div><button class="btn sm ghost" onclick="A.scheduleForm()">Escala</button></div>`:''}
    <div class="acts"><button class="btn" onclick="A.genShop()" ${tot?'':'disabled'}>${ic('cart')} Gerar lista de compras</button><button class="btn alt" onclick="A.ck('crono')">${ic('clock')} Cronograma</button></div>
    <button class="btn warn" onclick="A.finishForm()" ${tot?'':'disabled'}>${ic('snow')} Finalizar produção</button>
    <button class="btn ghost sm" onclick="A.zero()">Zerar porções</button></div>
   ${histCard()}
   <div class="card"><h3>Ingredientes do plano</h3><div class="list small" style="margin-top:6px">${aggregate().slice(0,40).map(i=>`<div class="ing"><span class="q">${esc(fmtQ(i.q,i.u))}</span><span>${esc(i.name)}</span></div>`).join('')||'<p class="muted">Escolha porções para ver os ingredientes.</p>'}</div></div></div></div>`}
export function aggregate(){const map:Record<string,any>={};s.recipes.forEach(r=>{const f=(s.prod.targets[r.id]||0)/r.yield;if(!f)return;r.ingredients.forEach(i=>{const key=norm(i.n)+'|'+(i.q==null?'':i.u);if(!map[key])map[key]={name:i.n,u:i.u,q:i.q==null?null:0,cat:catOf(i.n)};if(i.q!=null)map[key].q+=i.q*f})});
  return Object.values(map).sort((a,b)=>CATS.indexOf(a.cat)-CATS.indexOf(b.cat)||a.name.localeCompare(b.name))}

/** Últimas produções finalizadas, com botão para repetir. */
export function histCard(){const h=(s.prodHist||[]).slice(-5).reverse();if(!h.length)return'';
  return`<div class="card"><h3>Produções anteriores</h3><div class="list" style="margin-top:4px">${h.map(x=>{const tot=x.items.reduce((a,i)=>a+i.q,0);return`<div class="li"><div class="t"><b>${esc(fd(x.date,{day:'numeric',month:'long'}))} · ${plural(tot,'marmita','marmitas')}</b><span class="small muted">${x.items.map(i=>esc(i.rname)+' '+i.q).join(' · ')}</span></div><button class="btn sm alt" onclick="A.repeat('${x.id}')">${ic('undo')} Repetir</button></div>`}).join('')}</div></div>`}
