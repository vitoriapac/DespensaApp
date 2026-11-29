// Tela Relatórios, sincronização e backup.
import { ui } from '../app/router';
import { ic, pcol, protIco } from '../core/icons';
import { barChart, chartTable, donut, stackChart } from '../ui/charts';
import { art } from '../ui/art';

import { add, esc, money, norm, plural, today } from '../core/utils';
import { IN_CLAUDE } from '../data/config';
import { fbCfg, fbErr, fbMsg, fbUser, storageOk } from '../data/firebase';
import { s } from '../data/store';
import { VK, adapter, syncMsg, syncState } from '../data/sync';
import { catOf, isLeg } from '../domain/ingredients';
import { recipeCost } from '../domain/pantry';
import { R, dayType, mealsOn, rname } from '../domain/stock';
import { nutrition } from '../domain/nutrition';

export function vReports(){const days=ui.rp==='all'?1e5:+ui.rp;const from=Date.now()-days*864e5;const fk=add(today(),-days);
  const mv=s.moves.filter(m=>m.ts>=from);const prod=mv.filter(m=>m.type==='produce').reduce((a,m)=>a+m.qty,0);const disc=mv.filter(m=>m.type==='discard').reduce((a,m)=>a-m.qty,0);
  const eaten=s.meals.filter(m=>m.status==='done'&&m.date>=fk&&m.date<=today());const cons=eaten.length+mv.filter(m=>m.type==='consume'&&m.note==='Avulso').length;
  const waste=cons+disc?Math.round(disc/(cons+disc)*100):0;
  const costs=eaten.map(m=>R(m.rid)).filter(r=>r&&recipeCost(r).v);const avg=costs.length?costs.reduce((a,r)=>a+recipeCost(r).v/r.yield,0)/costs.length:0;
  const cnt:Record<string,number>={};eaten.forEach(m=>{const k=rname(m.rid,m.rname);cnt[k]=(cnt[k]||0)+1});const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,6);const mx=top[0]?top[0][1]:1;
  const pc:Record<string,number>={};eaten.forEach(m=>{const p=R(m.rid)?.protein||'Outra';pc[p]=(pc[p]||0)+1});const pt=Object.entries(pc).sort((a,b)=>b[1]-a[1]);
  const ings=eaten.flatMap(m=>(R(m.rid)?.ingredients||[]));const veg=new Set(ings.filter(i=>catOf(i.n)==='Hortifruti'&&!/^(alho|cebola|gengibre)/.test(norm(i.n))).map(i=>norm(i.n)));
  const leg=eaten.filter(m=>(R(m.rid)?.ingredients||[]).some(i=>isLeg(i.n))).length;const fish=pc['Peixe']||0;
  const t=today(),e30=add(t,29);const w30=[];for(let k=t;k<=e30;k=add(k,1))if(dayType(k)==='work')w30.push(k);const c30=w30.filter(k=>mealsOn(k).length).length;
  const tips=[];if(eaten.length&&!fish){const r=s.recipes.find(r=>r.protein==='Peixe'&&!r.archived);tips.push('Nenhuma refeição com peixe no período.'+(r?` A ${esc(r.name)} pode entrar na próxima produção.`:''))}
  if(eaten.length&&leg/eaten.length<.3){const r=s.recipes.filter(r=>!r.archived&&r.ingredients.some(i=>isLeg(i.n))).map(r=>esc(r.name));tips.push('Leguminosas apareceram em poucas refeições.'+(r.length?' Receitas com lentilha ou ervilha: '+r.join(', ')+'.':' Que tal acrescentar lentilha, feijão ou grão-de-bico a um acompanhamento?'))}
  if(eaten.length&&pt[0]&&pt[0][1]/eaten.length>.5)tips.push(`Mais da metade das refeições foi de ${esc(pt[0][0]).toLowerCase()}. Alternar proteínas aumenta a variedade.`);
  const H=highlights(fk,mv,cons,avg);
  return`<div class="head"><div><h1>Relatórios</h1><p>O que entrou, saiu e como anda a variedade.</p></div><div class="seg">${[['30','30 dias'],['90','90 dias'],['all','Tudo']].map(([k,l])=>`<button class="${ui.rp===k?'on':''}" onclick="A.set('rp','${k}')">${l}</button>`).join('')}</div></div>
  ${H}
  <div class="figs"><div class="card"><small>Produzidas</small><div class="fig">${prod}</div></div><div class="card"><small>Consumidas</small><div class="fig">${cons}</div></div><div class="card"><small>Descartadas</small><div class="fig">${disc}</div><span class="small muted">${waste}% de desperdício</span></div><div class="card"><small>Custo por refeição</small><div class="fig">${avg?money(avg):'–'}</div></div><div class="card"><small>Próx. 30 dias cobertos</small><div class="fig">${c30}/${w30.length}</div></div></div>
  <div class="grid2" style="margin-top:16px"><div class="stack">
   ${spendCard()}
   ${wasteCard()}
   <div class="card"><h2 style="margin-bottom:12px">Variedade de proteínas</h2>${pt.length?donut(pt.map(([n,c])=>({name:n,value:c,color:pcol(n),icon:protIco(n,'xs')})),String(eaten.length),eaten.length===1?'refeição':'refeições'):'<p class="muted">Sem dados no período.</p>'}
    ${nutriAvg(eaten)}<p class="small" style="margin-top:10px">${veg.size===1?"1 legume ou verdura diferente":veg.size+" legumes e verduras diferentes"} · leguminosas em ${leg} de ${plural(eaten.length,"refeição","refeições")} · peixe ${fish}×</p></div>
   <div class="card"><h2 style="margin-bottom:10px">Mais consumidas</h2>${top.map(([n,c])=>`<div style="margin:10px 0"><div class="row between small"><span>${esc(n)}</span><b class="num">${c}</b></div><div class="bar"><i style="width:${c/mx*100}%"></i></div></div>`).join('')||'<p class="muted">Ainda sem consumo registrado.</p>'}</div></div>
  <div class="stack"><div class="card stack"><h2>Sugestões de variedade</h2>${tips.map(x=>`<div class="alert">${ic('spark')}<div>${x}</div></div>`).join('')||'<div class="alert ok">'+ic('check')+'<div>Boa variedade no período.</div></div>'}<p class="note">Indicadores estimados a partir das receitas cadastradas. São informativos e não substituem orientação de nutricionista.</p></div>
   ${syncCard()}
   <div class="card stack"><h2>Backup e dados</h2><p class="small muted">Exporte um backup de vez em quando. “Importar mesclando” junta o arquivo com os dados daqui sem apagar nada.</p>
    <div class="acts"><button class="btn alt" onclick="A.exportData()">${ic('dl')} Exportar backup</button><label class="btn alt">${ic('ul')} Importar e substituir<input type="file" accept=".json,application/json" hidden onchange="A.importFile(this)"></label><label class="btn alt">${ic('ul')} Importar mesclando<input type="file" accept=".json,application/json" hidden onchange="A.importMerge(this)"></label><button class="btn ghost" onclick="A.pasteForm()">Colar backup</button></div>
    ${versionsHtml()}
    <div class="acts"><button class="btn ghost sm" onclick="A.tour(0)">Ver o tour de novo</button><button class="btn ghost sm" onclick="A.restoreSeed()">Restaurar receitas iniciais</button><button class="btn ghost sm" onclick="A.wipe()">${ic('trash')} Apagar tudo</button></div></div></div></div>`}

export function syncCard(){const head=`<div class="card stack"><h2>Sincronização</h2><p class="small"><span class="sync ${syncState==='ok'?'ok':syncState==='err'?'err':''}" style="color:var(--ink)">${esc(syncMsg||{ok:'Sincronizado',local:'Salvo só neste aparelho',wait:'Conectando…',err:'Sem conexão'}[syncState])}</span></p>`;
  if(IN_CLAUDE)return head+`<p class="small muted">Os dados ficam numa área privada da sua conta Claude. Abra o app pelo mesmo link no celular e no computador; alterações feitas nos dois são mescladas item a item.</p><div class="acts"><button class="btn sm alt" onclick="A.syncNow()">Sincronizar agora</button></div></div>`;
  if(!fbCfg())return head+`<p class="small muted">Para usar login Google e sincronizar entre aparelhos, cole a configuração do seu projeto Firebase (passo a passo no README).</p><textarea id="fbC" placeholder="const firebaseConfig = { apiKey: ..., authDomain: ..., projectId: ... }" style="min-height:130px"></textarea><div class="acts"><button class="btn" onclick="A.fbSaveCfg()">Salvar configuração</button></div></div>`;
  const ph=storageOk===true?'<p class="small muted">Fotos guardadas no Firebase Storage.</p>':storageOk===false?'<p class="small muted">Fotos guardadas no banco de dados: o Firebase Storage não está disponível neste projeto (exige o plano Blaze, veja o README).</p>':'';
  if(fbUser&&!adapter)return head+`<p class="small muted">A sincronização está desligada para esta conta. Confira a mensagem acima.</p><div class="acts"><button class="btn sm alt" onclick="A.fbAssociate()">Verificar associação</button><button class="btn sm ghost" onclick="A.fbLogout()">Sair</button></div></div>`;
  if(fbUser)return head+ph+`<p class="small">Conectado como <b>${esc(fbUser.email||fbUser.displayName||'')}</b>. Os dados ficam no seu Firestore, visíveis só para a sua conta, e alterações de aparelhos diferentes são mescladas item a item.</p><div class="acts"><button class="btn sm alt" onclick="A.syncNow()">Sincronizar agora</button><button class="btn sm ghost" onclick="A.fbLogout()">Sair da conta Google</button></div></div>`;
  const cf=fbCfg()||{};return head+`<p class="small muted">Entre com o Google para sincronizar celular e computador. Sem entrar, os dados ficam só neste navegador.</p><div class="acts"><button class="btn" onclick="A.fbLogin()">Entrar com o Google</button></div>
   ${fbErr?`<div class="alert warn">${ic('alert')}<div>${esc(fbMsg(fbErr))}</div></div>`:''}
   <p class="note">Diagnóstico: projeto ${esc(cf.projectId||'?')} · Firebase ${window.firebase&&window.firebase.auth?'carregado':'não carregado'} · ${esc(location.host)}${fbErr?' · erro '+esc(fbErr):''}</p></div>`}
export function versionsHtml(){let a=[];try{a=JSON.parse(localStorage.getItem(VK)||'[]')}catch(e){}if(!a.length)return'';return`<details><summary>Versões neste aparelho (${a.length})</summary><div class="list">${a.map((v,i)=>`<div class="li"><div class="t"><b>${esc(v.label)}</b><span class="small muted">${esc(new Date(v.at).toLocaleString('pt-BR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span></div><button class="btn sm ghost" onclick="A.restoreVersion(${i})">Restaurar</button></div>`).join('')}</div></details>`}

/** Média estimada de proteína e fibra por refeição consumida no período. */
export function nutriAvg(eaten){const xs=eaten.map(m=>R(m.rid)).filter(Boolean).map(r=>nutrition(r)).filter(x=>x.reliable);if(!xs.length)return'';
  const avg=k=>xs.reduce((a,x)=>a+x[k],0)/xs.length;
  return`<div class="nutri" style="margin-top:12px"><div><b>${Math.round(avg('kcal'))}</b><span>kcal</span></div><div><b>${Math.round(avg('prot'))} g</b><span>proteína</span></div><div><b>${avg('fib').toFixed(1).replace('.',',')} g</b><span>fibra</span></div></div><p class="note">Média estimada por refeição (tabela TACO), em ${plural(xs.length,'refeição','refeições')} com dados suficientes.</p>`}

/* ---------- destaques e gráficos por mês ---------- */
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
/** Últimos 6 meses (o atual por último), como 'AAAA-MM'. */
export function lastMonths(n=6){const d=new Date();d.setDate(1);const out=[];for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);out.push(`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`)}return out}
const mlabel=(k:string)=>MES[+k.slice(5)-1];
const mkey=(ts:number)=>{const d=new Date(ts);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
const portionCost=(rid:string)=>{const r=R(rid);return r&&recipeCost(r).v?recipeCost(r).v/r.yield:0};

/** Gasto em compras por mês; sem compras registradas, usa o custo estimado das marmitas produzidas. */
export function spendCard(){const ms=lastMonths();const shop=ms.map(k=>s.shopHist.filter(h=>h.date.startsWith(k)).reduce((a,h)=>a+(h.total||0),0));
  const useShop=shop.some(Boolean);const vals=useShop?shop:ms.map(k=>s.moves.filter(m=>m.type==='produce'&&mkey(m.ts)===k).reduce((a,m)=>a+m.qty*portionCost(m.rid),0));
  const data=ms.map((k,i)=>({label:mlabel(k),value:Math.round(vals[i]*100)/100,tip:`${mlabel(k)}: ${money(vals[i])}`}));
  const avg=vals.filter(Boolean).length?vals.filter(Boolean).reduce((a,b)=>a+b,0)/vals.filter(Boolean).length:0;
  return`<div class="card"><div class="row between"><h2>${useShop?'Gastos por mês':'Custo produzido por mês'}</h2>${avg?`<span class="small muted">média ${money(avg)}</span>`:''}</div>
   <p class="small muted" style="margin:2px 0 10px">${useShop?'Total das compras finalizadas no modo mercado.':'Estimativa pelo custo das receitas. Finalize compras no modo mercado para ver o gasto real.'}</p>
   ${vals.some(Boolean)?barChart(data,'var(--moss)',v=>'R$ '+Math.round(v)):'<p class="muted">Sem dados nos últimos 6 meses.</p>'}
   ${chartTable(['Mês',useShop?'Gasto':'Custo estimado'],ms.map((k,i)=>[mlabel(k),money(vals[i])]))}</div>`}

/** Consumidas x descartadas por mês. */
export function wasteCard(){const ms=lastMonths();
  const rows=ms.map(k=>({label:mlabel(k),a:s.meals.filter(m=>m.status==='done'&&m.date.startsWith(k)).length+s.moves.filter(m=>m.type==='consume'&&m.note==='Avulso'&&mkey(m.ts)===k).length,
    b:s.moves.filter(m=>m.type==='discard'&&mkey(m.ts)===k).reduce((a,m)=>a-m.qty,0)}));
  const A=rows.reduce((a,r)=>a+r.a,0),B=rows.reduce((a,r)=>a+r.b,0);
  return`<div class="card"><div class="row between"><h2>Consumo e desperdício</h2>${A+B?`<span class="tag ${B/(A+B)>.1?'warn':'ok'}">${Math.round(B/(A+B)*100)}% descartado</span>`:''}</div>
   <p class="small muted" style="margin:2px 0 10px">Marmitas por mês, últimos 6 meses.</p>
   ${A+B?stackChart(rows,['Consumidas','Descartadas'],['var(--moss)','var(--terra)']):'<p class="muted">Sem dados nos últimos 6 meses.</p>'}
   ${chartTable(['Mês','Consumidas','Descartadas'],rows.map(r=>[r.label,r.a,r.b]))}</div>`}

/** Dias de trabalho seguidos com marmita consumida, contando para trás a partir de hoje. */
export function streak(){let k=today(),n=0,guard=0;const done=(d)=>s.meals.some(m=>m.date===d&&m.status==='done');
  if(dayType(k)==='work'&&!done(k))k=add(k,-1);
  while(guard++<400){const ty=dayType(k);if(ty==='work'){if(!done(k))break;n++}else if(!ty&&!done(k)&&guard>14)break;k=add(k,-1)}return n}

/** Cards de destaque: economia, receita mais feita e sequência. */
export function highlights(fk,mv,cons,avg){const out=s.outPrice||30;const save=avg&&out>avg?cons*(out-avg):0;
  const pc:Record<string,number>={};mv.filter(m=>m.type==='produce').forEach(m=>{pc[m.rid]=(pc[m.rid]||0)+m.qty});const best=Object.entries(pc).sort((a,b)=>b[1]-a[1])[0];const br=best&&R(best[0]);
  const st=streak();
  return`<div class="hl">
   <div class="card hlc hsave"><span class="eyebrow">Economia no período</span><div class="fig">${save?money(save):'–'}</div>
    <p class="small">${save?`${plural(cons,'refeição','refeições')} a ${money(avg)} em vez de`:'Comparado a comer fora por'} <label class="inl">R$ <input type="number" min="1" step="1" value="${out}" aria-label="Preço de uma refeição fora" onchange="A.setOut(this.value)"></label></p></div>
   <div class="card hlc">${br?`<div class="thumb">${art(br)}</div>`:''}<div><span class="eyebrow">Receita mais feita</span><b class="hln">${br?esc(br.name):'Nenhuma produção no período'}</b>${br?`<span class="small muted">${plural(best[1],'marmita produzida','marmitas produzidas')}</span>`:''}</div></div>
   <div class="card hlc"><div class="hico">${ic('check')}</div><div><span class="eyebrow">Sequência</span><b class="hln"><span class="num">${st}</span> ${st===1?'dia':'dias'} de trabalho</b><span class="small muted">seguidos com marmita</span></div></div>
  </div>`}

