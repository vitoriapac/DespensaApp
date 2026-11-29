// Tela Agenda: mês/semana, painel do dia, seleção múltipla.
import { ui } from '../app/router';
import { ic, pcol } from '../core/icons';

import { $, add, cap, dk, esc, fd, fdw, pd, plural, today, wd, wdn } from '../core/utils';
import { s } from '../data/store';
import { R, TYPES, dayType, free, mealsOn, rname, shortSet } from '../domain/stock';
import { art } from '../ui/art';
import { open } from '../ui/sheet';

export function cellHtml(k,sh){const ty=dayType(k),ms=mealsOn(k),t=today();
  const miss=ty==='work'&&!ms.length&&k>=t;const sk=ms.some(m=>sh.has(m.id));
  const dm=ms.find(m=>m.status!=='done');
  return`<button class="cell ${ty} ${k===ui.sel&&!ui.multi?'sel':''} ${ui.msel.has(k)?'msel':''} ${k===t?'today':''} ${k<t?'past':''}" data-date="${k}"${dm&&!ui.multi?` draggable="true" data-mid="${dm.id}"`:''} onclick="A.pick('${k}')" aria-label="${esc(fdw(k))}${ty?' · '+TYPES[ty]:''}${ms.length?' · '+esc(ms.map(m=>rname(m.rid,m.rname)).join(', ')):''}">
   <b>${pd(k).getDate()}</b><span class="marks">${ms.map(m=>`<span class="dot" style="background:${pcol(R(m.rid)?.protein)};${m.status==='done'?'box-shadow:0 0 0 2px var(--ok)':''}"></span>`).join('')}${sk?`<span class="miss">!</span>`:''}${miss?'<span class="miss">sem</span>':''}</span>
   ${ms.length?`<span class="nm">${ms[0].status==='done'?'✓ ':''}${esc(rname(ms[0].rid,ms[0].rname))}</span><span class="cimg ${ms[0].status==='done'?'done':''}">${art(R(ms[0].rid))}</span>`:''}</button>`}
export function dayPanel(k){const ty=dayType(k),ms=mealsOn(k),sh=shortSet();const opts=s.recipes.filter(r=>!r.archived).map(r=>`<option value="${r.id}">${esc(r.name)} (${free(r.id)} livres)</option>`).join('');
  return`<div class="stack"><div><span class="kicker">${k===today()?'Hoje':k===add(today(),1)?'Amanhã':''}</span><h2>${esc(cap(fd(k,{weekday:'long',day:'numeric',month:'long'})))}</h2></div>
  <div class="chips" style="flex-wrap:wrap">${Object.entries(TYPES).map(([t,l])=>`<button class="chip ${ty===t?'on':''}" onclick="A.setType('${k}','${t}')">${l}</button>`).join('')}</div>
  ${ms.map(m=>{const r=R(m.rid);const st=m.status==='done'?'<span class="tag ok">Consumida</span>':m.status==='thawing'?'<span class="tag amb">Descongelando</span>':'<span class="tag">Reservada</span>';
   return`<div class="meal"><div class="thumb">${art(r)}</div><div class="t"><b>${esc(rname(m.rid,m.rname))}</b><div class="row" style="gap:6px;margin-top:4px">${st}${sh.has(m.id)?'<span class="tag warn">Sem estoque</span>':''}</div>
    <div class="acts" style="margin-top:8px">${m.status==='done'?`<button class="btn sm ghost" onclick="A.unconsume('${m.id}')">${ic('undo')} Desfazer consumo</button>`:`<button class="btn sm" onclick="A.consume('${m.id}')">${ic('check')} Consumir</button>${m.status==='planned'?`<button class="btn sm alt" onclick="A.thawOne('${m.id}')">${ic('drop')} Descongelar</button>`:''}<button class="btn sm ghost" onclick="A.moveForm('${m.id}')">Mover</button><button class="btn sm ghost" onclick="A.cancel('${m.id}')">${ic('x')} Cancelar</button>`}</div></div></div>`}).join('')}
  ${ms.length?'':`<p class="muted">${ty==='work'?'Dia de trabalho sem marmita.':'Nenhuma marmita para este dia.'}</p>`}
  <div class="row"><select id="addMeal" aria-label="Escolher marmita"><option value="">Adicionar marmita…</option>${opts}</select><button class="btn" onclick="A.addMeal('${k}')">${ic('plus')} Adicionar</button></div></div>`}
function protLegend(y,mo){const pre=`${y}-${String(mo).padStart(2,'0')}`;const ps=[...new Set(s.meals.filter(m=>m.date.startsWith(pre)&&m.status!=='cancelled').map(m=>R(m.rid)?.protein||'Outra'))];
  return ps.map(p=>`<span><i class="pdot" style="background:${pcol(p)}"></i>${esc(p)}</span>`).join('')}
export function vAgenda(){const sh=shortSet();const[y,mo]=ui.month.split('-').map(Number);const first=new Date(y,mo-1,1);const n=new Date(y,mo,0).getDate();const start=(first.getDay()+6)%7;
  const cells=[...Array(n)].map((_,i)=>cellHtml(dk(new Date(y,mo-1,i+1)),sh)).join('');
  const wk0=ui.week||(()=>{let b=ui.sel;if(b===today()&&[0,6].includes(wd(b)))b=add(b,wd(b)===6?2:1);return add(b,-((wd(b)+6)%7))})();
  const weekRows=[...Array(7)].map((_,i)=>{const k=add(wk0,i),ty=dayType(k),ms=mealsOn(k);return`<div class="weekrow" data-date="${k}"><button class="d ${ty}" onclick="A.day('${k}')" style="border:0"><span class="small muted">${esc(wdn(k))}</span><b>${pd(k).getDate()}</b></button>
   <div class="stack" style="gap:6px"><div class="row"><span class="tag ${ty==='work'?'ok':''}">${ty?TYPES[ty]:'Sem tipo'}</span>${ty==='work'&&!ms.length&&k>=today()?'<span class="tag warn">Sem marmita</span>':''}</div>
   ${ms.map(m=>`<button class="meal pmeal" ${m.status!=='done'?`draggable="true" data-mid="${m.id}"`:''} style="border:0;text-align:left;--pc:${pcol(R(m.rid)?.protein)}" onclick="A.day('${k}')"><div class="thumb">${art(R(m.rid))}</div><div class="t"><b>${esc(rname(m.rid,m.rname))}</b><span class="small muted">${m.status==='done'?'Consumida':m.status==='thawing'?'Descongelando':'Reservada'}${sh.has(m.id)?' · sem estoque':''}</span></div></button>`).join('')}
   ${!ms.length&&k>=today()?`<button class="btn sm ghost" style="justify-self:start" onclick="A.day('${k}')">${ic('plus')} Planejar</button>`:''}</div></div>`}).join('');
  const work=[...Array(n)].map((_,i)=>dk(new Date(y,mo-1,i+1))).filter(k=>dayType(k)==='work');const cov=work.filter(k=>mealsOn(k).length).length;
  return`<div class="head"><div><h1>Agenda</h1><p>${cov} de ${plural(work.length,'dia de trabalho','dias de trabalho')} com marmita em ${esc(first.toLocaleDateString('pt-BR',{month:'long'}))}</p></div>
   <div class="row"><div class="seg"><button class="${ui.calMode==='mes'?'on':''}" onclick="A.set('calMode','mes')">Mês</button><button class="${ui.calMode==='semana'?'on':''}" onclick="A.set('calMode','semana')">Semana</button></div></div></div>
  <div class="acts" style="margin-bottom:14px"><button class="btn" onclick="A.autoForm()">${ic('spark')} Planejar automático</button><button class="btn alt" onclick="A.scheduleForm()">${ic('users')} Escala</button>${ui.calMode==='mes'?`<button class="btn ${ui.multi?'warn':'ghost'}" onclick="A.multi()">${ui.multi?'Sair da seleção':'Selecionar vários'}</button>`:''}</div>
  ${ui.calMode==='mes'?`<div class="grid2"><div class="card"><div class="row between" style="margin-bottom:10px"><button class="iconbtn" onclick="A.month(-1)" aria-label="Mês anterior">${ic('left')}</button><h2>${esc(cap(first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})))}</h2><button class="iconbtn" onclick="A.month(1)" aria-label="Próximo mês">${ic('right')}</button></div>
   <div class="cal">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(d=>`<div class="wd">${d}</div>`).join('')}${'<div></div>'.repeat(start)}${cells}</div>
   <div class="legend" style="margin-top:12px">${protLegend(y,mo)}<span><i style="background:var(--work)"></i>Trabalho</span><span><i style="background:var(--vac)"></i>Férias</span><span><i style="background:var(--hol)"></i>Feriado</span><span><i style="background:repeating-linear-gradient(135deg,var(--nol) 0 3px,var(--surface) 3px 6px)"></i>Sem marmita</span><span class="desk dndhint">Arraste uma marmita para outro dia</span><span style="color:var(--terra);font-weight:700">sem = falta marmita · ! = sem estoque</span></div></div>
   <div class="card" id="dayp">${ui.multi?`<h2>${ui.msel.size} dias selecionados</h2><p class="muted" style="margin:6px 0 12px">Toque nos dias do calendário e escolha o que aplicar.</p><div class="chips" style="flex-wrap:wrap">${Object.entries(TYPES).map(([t,l])=>`<button class="chip" onclick="A.bulkType('${t}')">${l}</button>`).join('')}<button class="chip" onclick="A.bulkType('')">Limpar tipo</button></div><div class="acts" style="margin-top:12px"><button class="btn" onclick="A.bulkAuto()">${ic('spark')} Planejar marmitas</button><button class="btn ghost" onclick="A.bulkClear()">Cancelar reservas</button></div>`:dayPanel(ui.sel)}</div></div>`
  :`<div class="card"><div class="row between" style="margin-bottom:6px"><button class="iconbtn" onclick="A.weekNav(-7,'${wk0}')" aria-label="Semana anterior">${ic('left')}</button><h2>${esc(fd(wk0))} – ${esc(fd(add(wk0,6)))}</h2><button class="iconbtn" onclick="A.weekNav(7,'${wk0}')" aria-label="Próxima semana">${ic('right')}</button></div>${weekRows}</div>`}`}

export function refreshSheet(k){if(!$('#sheet').hidden&&$('#addMeal'))open(dayPanel(k))}
