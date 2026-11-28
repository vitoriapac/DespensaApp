// Ações gerais: navegação, menu +, tema, tour.
import { render, ui } from '../app/router';
import { cico, ic } from '../core/icons';
import { A } from '../core/registry';
import { $, add, today, uid } from '../core/utils';
import { commit, s, toast } from '../data/store';
import { catOf, parseIng } from '../domain/ingredients';
import { dayType, mealsOn } from '../domain/stock';
import { art } from '../ui/art';
import { ask, askOk, close, open, val } from '../ui/sheet';
import { TK, applyTheme, themePref } from '../ui/theme';
import { dayPanel } from '../views/agenda';

export const generalActions={
 close,
 _ok(){askOk()},
 go(v){if(v==='auto')return A.autoForm();if(v==='escala')return A.scheduleForm();location.hash=v},
 set(k,v){ui[k]=v;if(k==='calMode')ui.week=null;render()},
 search(v){ui.rq=v;const pos=$('#rq').selectionStart;render();const e=$('#rq');e.focus();e.setSelectionRange(pos,pos)},
 clearSample(){ask('Começar do zero?','Os lotes, a agenda e o plano de exemplo serão apagados. Suas receitas continuam.','Apagar exemplos',()=>{s.lots=[];s.meals=[];s.days={};s.moves=[];s.prod.targets={};s.pantry=[];s.prices={};s.sample=false;commit('Pronto. Agora é com você!')},true)},
 toast(m){toast(m)},
 eat(id){const a=$('.tart');let rm=false;try{rm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}if(!a||rm)return A.consume(id);a.classList.add('eaten');setTimeout(()=>A.consume(id),480)},
 theme(){const order=['','light','dark'];const x=order[(order.indexOf(themePref())+1)%3];try{x?localStorage.setItem(TK,x):localStorage.removeItem(TK)}catch(e){}applyTheme();toast('Tema '+({dark:'escuro',light:'claro'}[x]||'automático (segue o aparelho)'))},
 tour(i){i=+i||0;const S=[
  ['Bem-vinda à Despensa','Veja quantas marmitas tem no congelador, o que comer hoje e qual tirar para descongelar amanhã. O anel do Início mostra quantos dias de trabalho o estoque cobre.',`<div class="tourart">${art(s.recipes[2]||s.recipes[0])}</div>`],
  ['Planeje a semana','Marque seus dias de trabalho na Agenda, reserve uma marmita por dia ou deixe o planejamento automático escolher, priorizando o que vence antes.',`<div class="tourart ic">${cico(['cal','#315a43'],'xl')}</div>`],
  ['Cozinhe com menos esforço','Calcule quantas marmitas fazer, gere a lista de compras, siga o cronograma e imprima etiquetas. O botão + adiciona qualquer coisa em dois toques.',`<div class="tourart ic">${cico(['chef','#b5652b'],'xl')}</div>`]];const[h,p,pic]=S[i];
  open(`${pic}<h2 style="margin-top:16px">${h}</h2><p class="muted" style="margin:8px 0 16px">${p}</p><div class="dots">${S.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
  <div class="acts" style="margin-top:16px">${i<2?`<button class="btn" onclick="A.tour(${i+1})">Próximo</button><button class="btn ghost" onclick="A.tourEnd('')">Pular</button>`:`<button class="btn" onclick="A.tourEnd('')">Ver com exemplos</button>${s.sample?`<button class="btn ghost" onclick="A.tourEnd('zero')">Começar do zero</button>`:''}`}</div>`)},
 tourEnd(m){try{localStorage.setItem('despensa-tour','1')}catch(e){}close();if(m==='zero'){s.lots=[];s.meals=[];s.days={};s.moves=[];s.prod.targets={};s.pantry=[];s.prices={};s.sample=false;commit('Pronto. Comece registrando seu primeiro lote.')}},
 quick(){const Q=[['snow','Registrar lote','Marmitas prontas para o congelador','lot'],['cal','Planejar dia','Escolher a marmita de um dia','day'],['cart','Item na lista','Algo para comprar','item'],['box','Ingrediente em casa','O que tem na despensa','pantry'],['book','Nova receita','Cadastrar um prato','recipe'],['chef','Planejar produção','Quanto cozinhar e comprar','prod']];
  open(`<h2>Adicionar</h2><div class="qgrid">${Q.map(([i,l,d,k])=>`<button class="qbtn" onclick="A.qa('${k}')"><span class="cico lg" style="--c:var(--moss)">${ic(i)}</span><b>${l}</b><span class="small muted">${d}</span></button>`).join('')}</div>`)},
 qa(k){if(k==='lot')return A.lotForm();if(k==='recipe')return A.recipeForm();if(k==='item')return A.quickItem();if(k==='day'){let d=today();for(let i=0;i<30;i++){const x=add(today(),i);if(dayType(x)==='work'&&!mealsOn(x).length){d=x;break}}ui.sel=d;return open(dayPanel(d))}
  close();if(k==='pantry'){location.hash='ingredientes';setTimeout(()=>$('#pnI')?.focus(),120)}if(k==='prod'){location.hash='cozinhar'}},
 quickItem(){open(`<h2>Item na lista</h2><p class="muted">Ex.: 1 kg tomate, 2 un pão, detergente.</p><form onsubmit="event.preventDefault();A.quickAdd()"><input id="qiN" placeholder="O que comprar?" style="margin-top:12px"><div class="acts" style="margin-top:12px"><button class="btn">${ic('plus')} Adicionar</button><button type="button" class="btn ghost" onclick="A.close()">Fechar</button></div></form><p class="note" id="qiMsg" style="margin-top:8px"></p>`);setTimeout(()=>$('#qiN')?.focus(),60)},
 quickAdd(){const x=val('qiN').trim();if(!x)return;const p=parseIng(x);s.shopping.items.push({id:uid(),name:p.n,q:p.q,u:p.u,cat:catOf(p.n),done:false,have:false,price:0,src:'manual'});commit();const e=$('#qiN');if(e){e.value='';e.focus()}const m=$('#qiMsg');if(m)m.textContent='Adicionado: '+p.n+' ('+catOf(p.n)+'). Pode digitar o próximo.'},
 car(d){const c=$('#alc');if(c)c.scrollBy({left:d*c.clientWidth*.85,behavior:'smooth'})},
 scP(v){const e=$('#scW');if(e)e.hidden=v!=='custom'},
};
