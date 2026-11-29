// Ações da agenda: escala, reservas, consumo, planejamento automático.
import { keep, render, ui } from '../app/router';
import { buzz } from '../ui/effects';

import { $, add, dk, esc, fd, pd, plural, today, uid, wd } from '../core/utils';
import { commit, s, snap, toast } from '../data/store';
import { autoPlan } from '../domain/plan';
import { R, active, dayType, free, log, lotsFor, mealsOn, rname } from '../domain/stock';
import { ask, close, open, val } from '../ui/sheet';
import { dayPanel, refreshSheet } from '../views/agenda';

export const agendaActions={
 day(k){ui.sel=k;if(ui.view==='agenda'&&ui.calMode==='mes'&&innerWidth>=900){render();return}open(dayPanel(k))},
 pick(k){if(ui.multi){ui.msel.has(k)?ui.msel.delete(k):ui.msel.add(k);keep();render();return}ui.sel=k;keep();render();if(innerWidth<900)$('#dayp')?.scrollIntoView({behavior:'smooth',block:'start'})},
 month(n){const[y,m]=ui.month.split('-').map(Number);const d=new Date(y,m-1+n,1);ui.month=dk(d).slice(0,7);render()},
 weekNav(n,w){ui.week=add(w,n);render()},
 multi(){ui.multi=!ui.multi;ui.msel.clear();render()},
 setType(k,t){snap();if(s.days[k]?.type===t)delete s.days[k];else s.days[k]={type:t};commit();refreshSheet(k)},
 bulkType(t){if(!ui.msel.size)return toast('Selecione dias no calendário');snap();ui.msel.forEach(k=>{if(t)s.days[k]={type:t};else delete s.days[k]});commit(ui.msel.size+' dias atualizados',true)},
 bulkClear(){snap();let n=0;s.meals.forEach(m=>{if(ui.msel.has(m.date)&&active(m)){m.status='cancelled';n++}});s.meals=s.meals.filter(m=>m.status!=='cancelled');commit(plural(n,'reserva cancelada','reservas canceladas'),true)},
 bulkAuto(){const ks=[...ui.msel].sort();snap();const r=autoPlan(ks);commit(`${plural(r.n,'marmita planejada','marmitas planejadas')}${r.miss?' · '+r.miss+' sem estoque':''}`,true)},
 addMeal(k){const rid=val('addMeal');if(!rid)return;snap();const r=R(rid);s.meals.push({id:uid(),date:k,rid,rname:r.name,status:'planned'});if(!s.days[k])s.days[k]={type:'work'};
  commit(free(rid)<0?'Reservada, mas falta estoque desta receita':'Marmita reservada',true);refreshSheet(k)},
 consume(id){const m=s.meals.find(x=>x.id===id);if(!m||m.status==='done')return;const l=lotsFor(m.rid)[0];if(!l){toast('Sem unidade física desta receita no congelador');return}
  const go=()=>{snap();l.qty--;m.status='done';m.lot=l.id;m.doneAt=Date.now();log('consume',m.rid,l.id,-1);buzz();commit('Consumo registrado',true);refreshSheet(m.date)};
  if(l.best<today())ask('Lote fora da data recomendada','Este lote passou da data de consumo recomendada. Registrar mesmo assim?','Registrar consumo',go,true);else go()},
 moveMeal(id,k){const m=s.meals.find(x=>x.id===id);if(!m||!k||m.date===k)return;if(m.status==='done')return toast('Esta marmita já foi consumida');
  snap();const from=m.date;m.date=k;if(m.status==='thawing'&&k>add(today(),1))m.status='planned';if(!s.days[k])s.days[k]={type:'work'};ui.sel=k;buzz();keep();
  commit(`${rname(m.rid,m.rname)} movida de ${fd(from)} para ${fd(k)}`,true)},
 unconsume(id){const m=s.meals.find(x=>x.id===id);if(!m||m.status!=='done')return;snap();const l=s.lots.find(x=>x.id===m.lot);if(l)l.qty++;m.status='planned';delete m.lot;log('unconsume',m.rid,l&&l.id,1,'Consumo desfeito');commit('Consumo desfeito');refreshSheet(m.date)},
 thawOne(id){const m=s.meals.find(x=>x.id===id);snap();m.status='thawing';buzz();commit('Marcada como descongelando',true);refreshSheet(m.date)},
 thaw(k){snap();mealsOn(k).filter(m=>m.status==='planned').forEach(m=>m.status='thawing');buzz();commit('Boa! Amanhã está garantido',true)},
 cancel(id){const m=s.meals.find(x=>x.id===id);snap();s.meals=s.meals.filter(x=>x.id!==id);commit('Reserva cancelada · unidade liberada',true);refreshSheet(m.date)},
 moveForm(id){const m=s.meals.find(x=>x.id===id);open(`<h2>Mover marmita</h2><p class="muted">${esc(rname(m.rid,m.rname))}</p><label class="f" for="mvD">Nova data</label><input type="date" id="mvD" value="${m.date}"><p class="note" style="margin-top:8px">Se já houver marmita na nova data, as duas trocam de lugar.</p><div class="acts" style="margin-top:16px"><button class="btn" onclick="A.move('${id}')">Mover</button></div>`)},
 move(id){const d=val('mvD');if(!d)return;const m=s.meals.find(x=>x.id===id);snap();const o=s.meals.find(x=>x.date===d&&active(x)&&x.id!==id);if(o)o.date=m.date;m.date=d;if(!s.days[d])s.days[d]={type:'work'};close();commit(o?'Marmitas trocadas de dia':'Marmita movida',true)},
 autoForm(){open(`<h2>Planejar automático</h2><p class="muted" style="margin-bottom:12px">Preenche dias de trabalho sem marmita usando o estoque livre, priorizando lotes que vencem antes e evitando repetir receita e proteína em dias seguidos.</p>
  <div class="stack">${[['Esta semana',6],['Próximas 2 semanas',13],['Próximos 30 dias',29]].map(([l,d])=>`<button class="btn alt" onclick="A.auto(${d})">${l}</button>`).join('')}</div>`)},
 auto(d){const t=today();const ks=[];for(let i=0;i<=d;i++)ks.push(add(t,i));snap();const r=autoPlan(ks);close();
  commit(r.n||r.miss?`${plural(r.n,'marmita planejada','marmitas planejadas')}${r.miss?' · '+r.miss+' dias sem estoque livre':''}`:'Nenhum dia de trabalho sem marmita no período',true)},
 scheduleForm(){const sc=s.schedule||{p:'5x2',start:today(),months:3,wd:[1,2,3,4,5]};open(`<h2>Escala de trabalho</h2><p class="muted">Marca dias de trabalho e folga. Férias, feriados e dias sem marmita são preservados.</p>
  <label class="f" for="scP">Escala</label><select id="scP" onchange="A.scP(this.value)">${[['5x2','5x2 · segunda a sexta'],['6x1','6x1 · segunda a sábado'],['12x36','12x36 · dia sim, dia não'],['custom','Personalizada']].map(([k,l])=>`<option value="${k}" ${sc.p===k?'selected':''}>${l}</option>`).join('')}</select>
  <div id="scW" ${sc.p==='custom'?'':'hidden'}><label class="f">Dias da semana</label><div class="row">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((n,i)=>`<label class="row" style="gap:6px"><input type="checkbox" class="scwd" value="${i}" ${sc.wd.includes(i)?'checked':''}>${n}</label>`).join('')}</div></div>
  <div class="fields"><div><label class="f" for="scS">A partir de</label><input type="date" id="scS" value="${today()}"></div><div><label class="f" for="scM">Por quantos meses</label><select id="scM">${[1,2,3,6,12].map(n=>`<option ${n===sc.months?'selected':''}>${n}</option>`).join('')}</select></div></div>
  <p class="note" style="margin-top:8px">No 12x36, a data inicial é um dia de trabalho.</p><div class="acts" style="margin-top:16px"><button class="btn" onclick="A.applySchedule()">Aplicar escala</button></div>`)},
 applySchedule(){const p=val('scP'),st=val('scS'),mo=+val('scM');const wds=[...document.querySelectorAll<HTMLInputElement>('.scwd:checked')].map(x=>+x.value);snap();
  const end=dk(new Date(pd(st).getFullYear(),pd(st).getMonth()+mo,pd(st).getDate()));let i=0,n=0;
  for(let k=st;k<end;k=add(k,1),i++){const cur=dayType(k);if(['vacation','holiday','nolunch'].includes(cur))continue;const w=wd(k);
   const on=p==='5x2'?w>0&&w<6:p==='6x1'?w>0:p==='12x36'?i%2===0:wds.includes(w);s.days[k]={type:on?'work':'off'};if(on)n++}
  s.schedule={p,start:st,months:mo,wd:wds.length?wds:[1,2,3,4,5]};close();commit(`Escala aplicada · ${n} dias de trabalho`,true)},
};
