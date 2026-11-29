// Tela Início: anel de estoque, hoje/amanhã, avisos, semana, produção, compras.
import { keep, render, ui } from '../app/router';
import { catIco, ic } from '../core/icons';

import { add, cap, diff, esc, fd, fdw, pd, plural, today, wdn } from '../core/utils';
import { s } from '../data/store';
import { fmtQ } from '../domain/ingredients';
import { expDays } from '../domain/pantry';
import { R, TYPES, active, bestBadge, dayType, forecast, mealsOn, rname, shortSet, totPhys, totRes } from '../domain/stock';
import { art, lotArt, photoSrc } from '../ui/art';
import { emptyx } from '../ui/empty';
import { swipeWrap } from '../ui/swipe';

export function ring(fr,rs){const tot=fr+rs,r=58,C=2*Math.PI*r,g=tot&&fr&&rs?3:0;const a=tot?fr/tot*C:0,b=tot?rs/tot*C:0;
  return`<svg viewBox="0 0 140 140" class="ring" aria-hidden="true"><circle cx="70" cy="70" r="${r}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="13"/>
  ${a?`<circle cx="70" cy="70" r="${r}" fill="none" stroke="#9fd4ab" stroke-width="13" stroke-dasharray="${Math.max(0,a-g).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 70 70)"/>`:''}
  ${b?`<circle cx="70" cy="70" r="${r}" fill="none" stroke="#e4b96b" stroke-width="13" stroke-dasharray="${Math.max(0,b-g).toFixed(1)} ${C.toFixed(1)}" transform="rotate(${(-90+fr/tot*360).toFixed(1)} 70 70)"/>`:''}</svg>`}
export function alertsList(){const t=today(),sh=shortSet(),al=[];const soon=s.lots.filter(l=>l.qty>0&&diff(t,l.best)<=10).sort((a,b)=>a.best.localeCompare(b.best));
  const wk=[...Array(7)].map((_,i)=>add(t,i));const noMeal=wk.filter(k=>dayType(k)==='work'&&!mealsOn(k).length);const shortWeek=s.meals.filter(m=>sh.has(m.id)&&m.date>=t&&m.date<=add(t,6));
  if(shortWeek.length)al.push(['warn','alert','Falta marmita',`${plural(shortWeek.length,'refeição planejada','refeições planejadas')} nesta semana sem estoque no congelador.`,'agenda','Ver agenda']);
  if(noMeal.length)al.push(['','cal','Dias sem marmita',`${plural(noMeal.length,'dia de trabalho','dias de trabalho')} sem marmita nos próximos 7 dias.`,'auto','Planejar']);
  if(soon.length)al.push([diff(t,soon[0].best)<=3?'warn':'','clock','Consumir primeiro',`${esc(rname(soon[0].rid,soon[0].rname))} deve ser consumida até ${fd(soon[0].best)}.`,'congelador','Ver']);
  const pv=s.pantry.filter(p=>{const d=expDays(p);return d!=null&&d<=3});if(pv.length)al.push([pv.some(p=>expDays(p)<=1)?'warn':'','box','Ingredientes vencendo',`${pv.slice(0,3).map(p=>esc(p.name)).join(', ')} vence${pv.length>1?'m':''} em até 3 dias.`,'ingredientes','Ver']);
  const pend=s.shopping.items.filter(i=>!i.done&&!i.have).length;if(pend)al.push(['','cart','Compras pendentes',`${plural(pend,'item','itens')} na lista de compras.`,'compras','Abrir lista']);
  if(!Object.keys(s.days).length)al.push(['','users','Sua escala',`Cadastre os dias de trabalho para prever quanto o estoque dura.`,'escala','Cadastrar']);
  return al}
export let homeCols=0;
addEventListener('resize',()=>{const n=innerWidth>=1500?3:innerWidth>=900?2:1;if(ui.view==='inicio'&&homeCols&&n!==homeCols){keep();render()}});
export function vHome(){const t=today(),tm=add(t,1),tt=dayType(t);const mt=mealsOn(t),mtm=mealsOn(tm).filter(active);const P=totPhys(),Rv=totRes(),F=forecast();
  const meal0=mt[0],r0=meal0&&R(meal0.rid);
  const title=mt.length?mt.map(m=>esc(rname(m.rid,m.rname))).join(' + '):tt==='work'?'Nenhuma marmita planejada':tt?TYPES[tt]+' hoje':'Dia livre';
  const act=meal0?(meal0.status==='done'?`<span class="tag ok">${ic('check')} Consumida hoje</span><button class="btn sm ghost" onclick="A.unconsume('${meal0.id}')">${ic('undo')} Desfazer</button>`
    :`<button class="btn big" onclick="A.eat('${meal0.id}')">${ic('check')} Comi esta marmita</button><button class="btn ghost" onclick="A.day('${t}')">Trocar</button>`)
    :P-Rv>0?`<button class="btn big" onclick="A.eatPick()">${ic('check')} Comi uma do congelador</button><button class="btn ghost" onclick="A.day('${t}')">${ic('plus')} Planejar</button>`
    :`<button class="btn" onclick="A.day('${t}')">${ic('plus')} ${tt==='work'?'Escolher marmita':'Planejar'}</button>`;
  const heroArt=r0?art(r0):`<div class="art empty">${ic(tt==='work'?'alert':'cal')}</div>`;
  const tmTxt=mtm.length?`<b>Descongele hoje à noite</b><span class="small muted">${mtm.map(m=>esc(rname(m.rid,m.rname))).join(' + ')}</span>`:`<b>Amanhã: ${dayType(tm)==='work'?'sem marmita planejada':dayType(tm)?esc(TYPES[dayType(tm)]):'nada planejado'}</b><span class="small muted">${esc(cap(fdw(tm)))}</span>`;
  const tmBtn=mtm.length?(mtm.every(m=>m.status==='thawing')?`<span class="tag ok">${ic('drop')} Na geladeira</span>`:`<button class="btn sm alt" onclick="A.thaw('${tm}')">${ic('drop')} Já tirei</button>`):dayType(tm)==='work'?`<button class="btn sm" onclick="A.day('${tm}')">Escolher</button>`:'';
  const al=alertsList();
  const alHtml=al.length?`<div class="carousel" id="alc" tabindex="0" aria-label="Avisos">${al.map(([c,i,h,txt,go,lb])=>`<div class="acard ${c}"><div class="row" style="gap:8px">${ic(i)}<b>${h}</b></div><p class="grow">${txt}</p><button class="btn sm ${c?'warn':''}" onclick="A.go('${go}')">${lb}</button></div>`).join('')}</div>`:`<div class="alert ok">${ic('check')}<div>Tudo em ordem para a semana.</div></div>`;
  const wk=[...Array(7)].map((_,i)=>add(t,i));
  const week=wk.map(k=>{const ms=mealsOn(k);return`<button class="wday ${dayType(k)==='work'?'work':''}" onclick="A.day('${k}')" aria-label="${esc(fdw(k))}"><span class="muted">${esc(wdn(k))}</span><b>${pd(k).getDate()}</b>${ms.length?`<span class="wph">${art(R(ms[0].rid))}</span>`:dayType(k)==='work'?'<span style="color:var(--terra);font-weight:700;font-size:11px">sem</span>':''}</button>`}).join('');
  const nextCook=F?(F.next?`Seu estoque cobre ${plural(F.days,'dia de trabalho','dias de trabalho')}. Cozinhe antes de ${esc(fdw(F.next))}.`:`O estoque cobre todos os dias de trabalho cadastrados.`):'Cadastre seus dias de trabalho para prever a próxima produção.';
  const pend=s.shopping.items.filter(i=>!i.done&&!i.have);
  const B={
   t:`<div class="tcard"><div class="tart">${heroArt}<div class="tov"><span class="kick">Hoje · ${esc(cap(fd(t,{weekday:'long'})))}</span><h2>${title}</h2></div></div><div class="acts tact">${act}</div></div>`,
   m:`<div class="card tmrow"><div class="thumb">${mtm[0]?art(R(mtm[0].rid)):`<div class="art empty sm">${ic('drop')}</div>`}</div><div class="t grow">${tmTxt}</div>${tmBtn}</div>`,
   a:`<div class="card avcard"><div class="row between" style="margin-bottom:10px"><h2>Avisos${al.length?` <span class="count">${al.length}</span>`:''}</h2>${al.length>1?`<div class="row" style="gap:4px"><button class="iconbtn" onclick="A.car(-1)" aria-label="Aviso anterior">${ic('left')}</button><button class="iconbtn" onclick="A.car(1)" aria-label="Próximo aviso">${ic('right')}</button></div>`:''}</div>${alHtml}</div>`,
   w:`<div class="card stack"><div class="row between"><h2>Próximos 7 dias</h2><button class="btn sm ghost" onclick="A.go('agenda')">Agenda</button></div><div class="week">${week}</div></div>`,
   p:`<div class="card stack"><div class="row"><span style="color:var(--terra)">${ic('chef')}</span><h2 class="grow">Próxima produção</h2></div><p>${nextCook}</p><div class="acts"><button class="btn" onclick="A.go('cozinhar')">Planejar produção</button></div></div>`,
   c:`<div class="card"><h2 style="margin-bottom:6px">Consumir primeiro</h2><div class="list">${s.lots.filter(l=>l.qty>0).sort((a,b)=>a.best.localeCompare(b.best)).slice(0,4).map(l=>{const[c,txt]=bestBadge(l.best);return swipeWrap(`<div class="li swli" data-swr="A.eatLot('${l.id}')" data-swl="A.thawLot('${l.id}')"><div class="thumb">${lotArt(l)}</div><div class="t"><b>${esc(rname(l.rid,l.rname))}</b><span class="small muted">${plural(l.qty,'unidade','unidades')}${l.loc?' · '+esc(l.loc):''}</span></div><span class="tag ${c}">${txt}</span></div>`,`${ic('check')} Comi`,`${ic('drop')} Amanhã`)}).join('')||emptyx('freezer','Congelador vazio','Quando você registrar marmitas, as que vencem antes aparecem aqui.')}</div></div>`,
   s:`<div class="card"><div class="row between" style="margin-bottom:4px"><div class="row" style="gap:10px">${catIco('Outros')}<h2>Compras</h2></div>${pend.length?`<span class="count">${pend.length}</span>`:''}</div>
     ${pend.length?`<div class="list">${pend.slice(0,5).map(i=>`<label class="li"><input type="checkbox" onchange="A.shopCk('${i.id}',this.checked)" aria-label="Comprado"><span class="t"><b>${esc(i.name)}</b></span><span class="small muted nowrap">${esc(fmtQ(i.q,i.u))}</span></label>`).join('')}</div>${pend.length>5?`<p class="small muted">e mais ${pend.length-5}</p>`:''}
     <div class="acts" style="margin-top:10px"><button class="btn sm" onclick="A.market()">${ic('cart')} Modo mercado</button><button class="btn sm ghost" onclick="A.go('compras')">Ver lista</button></div>`
     :`<p class="small muted" style="margin:6px 0 10px">Nada pendente na lista.</p><div class="acts"><button class="btn sm alt" onclick="A.qa('item')">${ic('plus')} Adicionar item</button><button class="btn sm ghost" onclick="A.go('cozinhar')">Gerar pelo plano</button></div>`}</div>`};
  homeCols=innerWidth>=1500?3:innerWidth>=900?2:1;
  const L=homeCols===3?[['t','w'],['m','a','s'],['p','c']]:homeCols===2?[['t','w','p'],['m','a','c','s']]:[['t','m','a','w','p','c','s']];
  const h=new Date().getHours(),hi=h<5?'Boa noite!':h<12?'Bom dia!':h<18?'Boa tarde!':'Boa noite!';
  const hr=r0||R(s.lots.filter(l=>l.qty>0).sort((a,b)=>a.best.localeCompare(b.best))[0]?.rid)||s.recipes.find(r=>photoSrc(r));const hp=hr&&photoSrc(hr);
  const sub=mt.length?(meal0.status==='done'?`Almoço de hoje registrado. ${mtm.length?'Amanhã já está separado.':''}`:`Hoje tem ${esc(rname(meal0.rid,meal0.rname)).toLowerCase()}.`):P?`${plural(P,'marmita','marmitas')} esperando no congelador.`:'O congelador está vazio. Bom momento para planejar uma produção.';
  const kring=(v,max)=>{const r=24,C=2*Math.PI*r,f=max?Math.min(1,v/max):0;return`<svg viewBox="0 0 56 56" class="kring" aria-hidden="true"><circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--track)" stroke-width="4"/>${f?`<circle cx="28" cy="28" r="${r}" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(f*C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 28 28)"/>`:''}</svg>`};
  const wk5=[...Array(14)].map((_,i)=>add(t,i)).filter(k=>dayType(k)==='work').length;
  const kpi=(go,ico,ringv,ringmax,label,val,foot)=>`<button class="kpi" onclick="A.go('${go}')"><span class="kr">${kring(ringv,ringmax)}${ic(ico)}</span><span class="kt"><small>${label}</small><strong class="num">${val}</strong><em>${foot}</em></span></button>`;
  return`<section class="hero2"><div class="hero2-banner">${hp?`<div class="hero2-art"><img class="hero2-img" src="${esc(hp)}" alt=""><div class="hero2-grad"></div></div>`:''}
   <span class="hero2-clock num" id="clock">${new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span>
   <div class="hero2-body"><span class="crumb">Despensa / Início · ${esc(fd(t,{weekday:'long',day:'numeric',month:'long'}))}</span><h1>${hi}</h1><p class="hsub">${sub}</p>
    <div class="hero2-qa">${meal0&&meal0.status!=='done'?`<button class="btn sm" onclick="A.eat('${meal0.id}')">${ic('check')} Comi a de hoje</button>`:P-Rv>0?`<button class="btn sm" onclick="A.eatPick()">${ic('check')} Comi uma</button>`:''}<button class="btn sm ${meal0&&meal0.status!=='done'||P-Rv>0?'ghost':''}" onclick="A.lotForm()">${ic('plus')} Lote</button><button class="btn sm ghost" onclick="A.qa('item')">${ic('plus')} Compra</button><button class="btn sm ghost" onclick="A.go('cozinhar')">${ic('chef')} Produção</button></div></div></div>
   <div class="kpis">
    ${kpi('congelador','snow',P-Rv,P,'No congelador',P,`${P-Rv} livres · ${Rv} reservadas`)}
    ${kpi('agenda','cal',F?Math.min(F.days,wk5):0,wk5||1,'Dias cobertos',F?F.days:'—',F&&F.last?'até '+esc(fdw(F.last)):'cadastre sua escala')}
    ${kpi('cozinhar','chef',0,1,'Próxima produção',F&&F.next?esc(cap(fd(F.next,{weekday:'short',day:'numeric'}))):'—',F&&F.next?'antes de acabar o estoque':'estoque em dia')}
    ${kpi('compras','cart',0,1,'Compras',pend.length,pend.length?(pend.length===1?'item pendente':'itens pendentes'):'nada pendente')}
   </div></section>
  <div class="hcols n${L.length}">${L.map(col=>`<div class="hcol">${col.map(k=>B[k]).join('')}</div>`).join('')}</div>`}
