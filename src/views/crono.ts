// Tela Etapas (cronograma do dia de cozinhar).
import { ic } from '../core/icons';

import { esc, pad } from '../core/utils';
import { s } from '../data/store';
import { schedule } from '../domain/schedule';
import { R } from '../domain/stock';

export function vCrono(tabs){const S=schedule(),c=s.prod.check||{},at=s.prod.at||'09:00';const[h0,m0]=at.split(':').map(Number);const clock=mn=>{const x=h0*60+m0+mn;return pad(Math.floor(x/60)%24)+':'+pad(x%60)};const dn=S.tasks.filter(x=>c[x.k]).length;
  return`<div class="head"><div><h1>Dia de cozinhar</h1><p>${S.tasks.length?`Cerca de ${Math.floor(S.total/60)}h${pad(S.total%60)} no total · ${dn} de ${S.tasks.length} etapas feitas`:'Escolha porções no plano para montar o cronograma.'}</p></div></div>${tabs}
  ${S.tasks.length?`<div class="grid2"><div class="card"><div class="row between" style="margin-bottom:6px"><h2>Cronograma</h2><label class="row small" style="gap:8px">Começo às<input type="time" id="crAt" value="${at}" style="width:140px" onchange="A.prod('at',this.value)"></label></div>
   ${S.tasks.map(x=>{const r=R(x.rid);return`<div class="tl ${c[x.k]?'done':''}"><div class="tt">${clock(x.start)}</div><div class="grow"><div class="row" style="gap:6px"><span class="tag ${x.st==='Forno'?'warn':x.st==='Fogão'?'amb':''}">${x.st}</span>${r?`<span class="small muted">${esc(r.name)}</span>`:''}</div><p style="margin:4px 0">${esc(x.txt)}</p>
    <div class="row" style="gap:8px"><label class="row small" style="gap:6px"><input type="checkbox" ${c[x.k]?'checked':''} onchange="A.step('${x.k}',this.checked)"> Feito</label><button class="btn sm ghost" onclick="A.timer('${x.k}')">${ic('clock')} Timer ${x.d} min</button></div></div></div>`}).join('')}</div>
   <div class="stack"><div class="card stack"><h2>Como foi montado</h2><p class="small">Etapas parecidas ficam juntas: você corta todo o hortifruti de uma vez enquanto o forno esquenta, duas assadeiras dividem o forno e duas bocas do fogão trabalham ao mesmo tempo.</p><p class="note">Tempos estimados. Se uma etapa da receita trouxer um tempo, como “asse por 25 min”, o cronograma usa esse valor.</p></div>
    <div class="card stack"><h2>Ao terminar</h2><div class="acts"><button class="btn warn" onclick="A.finishForm()">${ic('snow')} Finalizar produção</button><button class="btn ghost" onclick="A.resetCheck()">Limpar marcações</button></div></div></div></div>`:'<div class="empty">Sem etapas ainda. Escolha porções na aba Plano.</div>'}`}
