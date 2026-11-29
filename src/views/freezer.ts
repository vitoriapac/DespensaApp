// Tela Congelador: lotes por validade ou por gaveta.
import { ui, wide } from '../app/router';
import { splitView } from '../ui/split';
import { ic, pcol, protIco } from '../core/icons';

import { cap, diff, esc, fd, fdw, plural, today } from '../core/utils';
import { s } from '../data/store';
import { R, bestBadge, free, resv, rname, totPhys, totRes } from '../domain/stock';
import { lotArt } from '../ui/art';
import { emptyx } from '../ui/empty';
import { swipeWrap } from '../ui/swipe';

export function vbar(l){const tot=Math.max(1,diff(l.made,l.best)),left=diff(today(),l.best);const r=Math.max(0,Math.min(1,left/tot));const col=r>.5?'var(--ok)':r>.25?'#d9a23a':'var(--terra)';
  return`<div class="vbar" title="Validade"><i style="width:${Math.max(4,r*100).toFixed(0)}%;background:${col}"></i></div>`}
export function lotCard(l){const[c,txt]=bestBadge(l.best);return swipeWrap(`<div class="card lot ${wide()&&ui.lsel===l.id?'sel':''}" onclick="A.lotSel('${l.id}')" style="--pc:${pcol(R(l.rid)?.protein)}" data-swr="A.eatLot('${l.id}')" data-swl="A.thawLot('${l.id}')"><div style="position:relative">${lotArt(l)}<span class="badge ${c}">${ic('clock','')} ${txt}</span><button class="fav" style="color:var(--deep)" onclick="A.lotForm('${l.id}')" aria-label="Editar lote">${ic('edit')}</button></div>
   <div><b>${esc(rname(l.rid,l.rname))}</b>${vbar(l)}<div class="lmeta"><span class="num">${l.qty} de ${l.produced}</span> · até ${esc(fd(l.best,{day:'numeric',month:'short'}))}</div>${l.loc&&ui.fv!=='gaveta'?`<div class="lmeta ell">${ic('pin')} ${esc(l.loc)}</div>`:''}<div class="lmeta"><b class="num">${free(l.rid)}</b> ${free(l.rid)===1?'livre':'livres'} · <b class="num">${resv(l.rid)}</b> ${resv(l.rid)===1?'reservada':'reservadas'}</div></div>

   <div class="stepper" style="display:flex;justify-content:space-between"><button onclick="A.lotDown('${l.id}')" aria-label="Dar baixa">${ic('minus')}</button><span>${l.qty}</span><button onclick="A.lotUp('${l.id}')" aria-label="Corrigir para mais">${ic('plus')}</button></div><div class="lotacts"><button class="btn sm alt" onclick="A.eatLot('${l.id}')">${ic('check')} Comi</button><button class="btn sm ghost" onclick="A.thawLot('${l.id}')">${ic('drop')} Amanhã</button></div></div>`,`${ic('check')} Comi uma`,`${ic('drop')} Descongelar amanhã`)}
export function vFreezer(){if(!wide())return vFreezerList();
  const lots=s.lots.filter(l=>l.qty>0).sort((a,b)=>a.best.localeCompare(b.best));if(!ui.lsel||!lots.some(l=>l.id===ui.lsel))ui.lsel=lots[0]?.id;
  return splitView(vFreezerList(),ui.lsel?lotPane(ui.lsel):emptyx('freezer','Nada selecionado','Registre um lote para ver os detalhes aqui.'))}

/** Painel de detalhe do lote (computador). */
export function lotPane(id){const l=s.lots.find(x=>x.id===id);if(!l)return'';const r=R(l.rid);const[c,txt]=bestBadge(l.best);const t=today();
  const up=s.meals.filter(m=>m.rid===l.rid&&m.date>=t&&m.status!=='done'&&m.status!=='cancelled').sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6);
  const mv=s.moves.filter(m=>m.lot===l.id).slice(-8).reverse();
  return`<div class="panehero">${lotArt(l)}<span class="badge ${c}">${ic('clock','')} ${txt}</span></div>
  <div class="row" style="gap:6px;margin:12px 0 6px"><span class="tag ptag" style="--pc:${pcol(r?.protein)}">${protIco(r?.protein||'Outra','xs')}${esc(r?.protein||'Outra')}</span>${l.loc?`<span class="tag">${ic('pin')} ${esc(l.loc)}</span>`:''}</div>
  <h2>${esc(rname(l.rid,l.rname))}</h2>${vbar(l)}
  <div class="pfacts"><div><b class="num">${l.qty}</b><span>no lote</span></div><div><b class="num">${free(l.rid)}</b><span>livres</span></div><div><b class="num">${resv(l.rid)}</b><span>reservadas</span></div></div>
  <p class="small muted">Preparo ${esc(fd(l.made))} · congelado ${esc(fd(l.frozen||l.made))} · consumir até <b>${esc(fd(l.best,{day:'numeric',month:'long'}))}</b>${l.weight?` · ${l.weight} g`:''}</p>
  ${r&&r.reheat?`<p class="small" style="margin-top:6px"><b>Reaquecer:</b> ${esc(r.reheat)}</p>`:''}
  <div class="acts" style="margin-top:14px"><button class="btn" onclick="A.eatLot('${l.id}')">${ic('check')} Comi uma</button><button class="btn alt" onclick="A.thawLot('${l.id}')">${ic('drop')} Descongelar amanhã</button></div>
  <div class="acts" style="margin-top:8px"><button class="btn sm ghost" onclick="A.lotForm('${l.id}')">${ic('edit')} Editar</button><button class="btn sm ghost" onclick="A.labelsForm('${l.id}')">${ic('tag')} Etiqueta</button><button class="btn sm ghost" onclick="A.discardForm('${l.id}')">${ic('trash')} Descartar</button>${r?`<button class="btn sm ghost" onclick="A.gsRecipe('${r.id}')">${ic('book')} Receita</button>`:''}</div>
  <h3 style="margin:18px 0 6px">Próximas reservas</h3>${up.length?`<div class="list">${up.map(m=>`<div class="li"><div class="t"><b>${esc(cap(fdw(m.date)))}</b></div><span class="tag ${m.status==='thawing'?'amb':''}">${m.status==='thawing'?'Descongelando':'Reservada'}</span></div>`).join('')}</div>`:'<p class="small muted">Nenhuma reserva desta receita.</p>'}
  <h3 style="margin:18px 0 6px">Movimentações do lote</h3>${mv.length?`<div class="list">${mv.map(m=>`<div class="li"><div class="t"><b>${{produce:'Produção',consume:'Consumo',discard:'Descarte',adjust:'Correção',unconsume:'Estorno'}[m.type]||esc(m.type)}</b><span class="small muted">${new Date(m.ts).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}${m.note?' · '+esc(m.note):''}</span></div><b class="num">${m.qty>0?'+':''}${m.qty}</b></div>`).join('')}</div>`:'<p class="small muted">Sem movimentações.</p>'}`}

export function vFreezerList(){const t=today();const lots=s.lots.filter(l=>l.qty>0).sort((a,b)=>a.best.localeCompare(b.best));ui.fv=ui.fv||'validade';
  const f=ui.lf;const list=lots.filter(l=>f==='todos'||(f==='breve'&&diff(t,l.best)<=21)||(f==='livres'&&free(l.rid)>0)||(f==='reservadas'&&resv(l.rid)>0));
  const thaw=s.meals.filter(m=>m.status==='thawing').length;let body;
  if(!list.length)body=lots.length?emptyx('freezer','Nada neste filtro','Troque o filtro acima para ver os outros lotes.'):emptyx('freezer','Congelador vazio','Registre as marmitas que você preparou para acompanhar validade e reservas.',`<button class="btn" onclick="A.lotForm()">${ic('plus')} Registrar lote</button>`);
  else if(ui.fv==='gaveta'){const g={};list.forEach(l=>{const k=(l.loc||'').trim()||'Sem local definido';(g[k]=g[k]||[]).push(l)});
   const keys=Object.keys(g).sort((a,b)=>+(a==='Sem local definido')-+(b==='Sem local definido')||a.localeCompare(b,'pt-BR'));
   body=keys.map(k=>`<section class="shelf"><div class="row between shelfh"><div class="row" style="gap:10px"><span class="cico" style="--c:#3f8aa8">${ic('drawer')}</span><h2>${esc(k)}</h2></div><span class="tag">${plural(g[k].reduce((a,l)=>a+l.qty,0),'marmita','marmitas')}</span></div><div class="cards lots">${g[k].map(lotCard).join('')}</div></section>`).join('')}
  else body=`<div class="cards lots">${list.map(lotCard).join('')}</div>`;
  const mv=s.moves.slice(-25).reverse().map(m=>`<div class="li"><span class="tag ${m.type==='discard'?'warn':m.type==='produce'?'ok':''}">${{produce:'Produção',consume:'Consumo',discard:'Descarte',adjust:'Correção',unconsume:'Estorno'}[m.type]||m.type}</span><div class="t"><b>${esc(m.rname||rname(m.rid))}</b><span class="small muted">${new Date(m.ts).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}${m.note?' · '+esc(m.note):''}</span></div><span class="nowrap">${m.qty>0?'+':''}${m.qty}</span></div>`).join('');
  return`<div class="head"><div><h1>Congelador</h1><p>${plural(totPhys(),'marmita','marmitas')} · ${totPhys()-totRes()} livres · ${totRes()} reservadas${thaw?' · '+thaw+' descongelando':''}</p></div><div class="row"><button class="btn alt" onclick="A.labelsForm()">${ic('tag')} Etiquetas</button><button class="btn desk" onclick="A.lotForm()">${ic('plus')} Registrar lote</button></div></div>
  <div class="row between" style="margin-bottom:14px;gap:10px"><div class="seg"><button class="${ui.fv==='validade'?'on':''}" onclick="A.set('fv','validade')">${ic('clock')} Por validade</button><button class="${ui.fv==='gaveta'?'on':''}" onclick="A.set('fv','gaveta')">${ic('drawer')} Por gaveta</button></div>
  <div class="chips">${[['todos','Todos'],['breve','Consumir primeiro'],['livres','Com livres'],['reservadas','Com reservas']].map(([k,l])=>`<button class="chip ${f===k?'on':''}" onclick="A.set('lf','${k}')">${l}</button>`).join('')}</div></div>
  ${list.length?`<p class="swhint">${ic('left')} Deslize o card: para a direita marca que você comeu, para a esquerda põe para descongelar amanhã ${ic('right')}</p>`:''}
  ${body}
  <div class="card" style="margin-top:18px"><details><summary>Histórico de movimentações</summary><div class="list">${mv||'<p class="muted">Sem movimentações.</p>'}</div></details></div>`}
