// Rotas por hash, estado da interface (ui), navegação e render().
import { setHTML } from '../core/dom';
import { ic } from '../core/icons';

import { $, today } from '../core/utils';
import { s } from '../data/store';
import { setSync, syncMsg, syncState } from '../data/sync';
import { applyTheme } from '../ui/theme';
import { vAgenda } from '../views/agenda';
import { vCook } from '../views/cook';
import { vFreezer } from '../views/freezer';
import { vHome } from '../views/home';
import { vRecipes } from '../views/recipes';
import { vReports } from '../views/reports';

/* ---------- navigation ---------- */
export const NAV=[['inicio','Início','home'],['congelador','Congelador','snow'],['agenda','Agenda','cal'],['cozinhar','Cozinhar','chef'],['receitas','Receitas','book'],['compras','Compras','cart'],['ingredientes','Ingredientes','box'],['relatorios','Relatórios','chart']];
import type { UiState } from '../data/types';
export const ui:UiState={view:'inicio',month:today().slice(0,7),sel:today(),calMode:innerWidth<700?'semana':'mes',week:null,multi:false,msel:new Set<string>(),rq:'',rf:'Todas',lf:'todos',ck:'plano',rp:'30',portions:{}};
export function route(){let h=(location.hash||'#inicio').slice(1);if(h==='compras'){ui.view='cozinhar';ui.ck='compras'}else if(h==='ingredientes'){ui.view='cozinhar';ui.ck='casa'}else if(h==='cozinhar'){ui.view=h;if(['compras','casa'].includes(ui.ck))ui.ck='plano'}else if(NAV.some(n=>n[0]===h))ui.view=h;else ui.view='inicio';render();window.scrollTo(0,0)}
addEventListener('hashchange',route);
export function navs(){setTimeout(applyTheme,0);const cur=ui.view==='cozinhar'&&ui.ck==='compras'?'compras':ui.view==='cozinhar'&&ui.ck==='casa'?'ingredientes':ui.view;
  const pend=s.shopping.items.filter(i=>!i.done&&!i.have).length;
  const G=[['Dia a dia',['inicio','congelador','agenda']],['Cozinha',['cozinhar','receitas','compras','ingredientes']],['Acompanhar',['relatorios']]];
  setHTML($('#sidenav'),G.map(([g,ks])=>`<div class="ngroup">${g}</div>`+(ks as string[]).map(k=>{const[,l,i]=NAV.find(n=>n[0]===k);return`<a href="#${k}" class="${cur===k?'on':''}">${ic(i)}<span class="grow">${l}</span>${k==='compras'&&pend?`<span class="nb2">${pend}</span>`:''}</a>`}).join('')).join('')+`<button class="sidekeys" onclick="A.keys()">Atalhos de teclado <kbd>?</kbd></button>`);
  const TB=[['inicio','Início','home'],['congelador','Congelador','snow'],['agenda','Agenda','cal'],['receitas','Receitas','book'],['compras','Compras','cart']];
  setHTML($('#tabs'),`<button class="tabfab" onclick="A.quick()" aria-label="Adicionar">${ic('plus')}</button>`+TB.map(x=>{const[k,l,i]=x;const on=k==='compras'?ui.view==='cozinhar':ui.view===k;
   return`<a href="#${k}" class="${on?'on':''}">${ic(i)}${k==='compras'&&pend?`<span class="nb">${pend}</span>`:''}<span class="tl2">${k==='compras'&&ui.view==='cozinhar'&&ui.ck!=='compras'?'Cozinhar':l}</span></a>`}).join(''))}

/* ---------- render ---------- */
export function render(){navs();const v={inicio:vHome,congelador:vFreezer,agenda:vAgenda,cozinhar:vCook,receitas:vRecipes,relatorios:vReports}[ui.view]||vHome;
  const y=scrollY;setHTML($('#view'),v()+(s.sample?`<div class="sample">${ic('spark')}<span class="grow">Você está vendo dados de exemplo (lotes e agenda). As receitas são suas.</span><button class="btn sm alt" onclick="A.clearSample()">Começar do zero</button></div>`:''));
  if(ui._keep)scrollTo(0,y);ui._keep=false;setSync(syncState,syncMsg)}
export const keep=()=>{ui._keep=true};
/** Tela larga o bastante para lista + painel de detalhe. */
export const wide=()=>innerWidth>=1200;
let wasWide=wide();addEventListener('resize',()=>{const w=wide();if(w!==wasWide){wasWide=w;if(['receitas','congelador'].includes(ui.view)){keep();render()}}});

/** Redesenha por causa de uma atualização vinda de outro aparelho, sem apagar o que a pessoa está digitando. */
export function renderSoft(){
  const typed=[...document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('#view input[id],#view textarea[id]')]
    .filter(e=>!['checkbox','radio','file'].includes((e as HTMLInputElement).type)&&e.value!==e.defaultValue).map(e=>[e.id,e.value]);
  const act=document.activeElement as HTMLInputElement|null;const actId=act&&act.closest&&act.closest('#view')?act.id:'';
  let a=0,b=0;try{a=act.selectionStart;b=act.selectionEnd}catch(e){}
  ui._keep=true;render();
  typed.forEach(([id,v])=>{const e=document.getElementById(id) as HTMLInputElement|null;if(e&&e.value===e.defaultValue)e.value=v});
  if(actId){const e=document.getElementById(actId) as HTMLInputElement|null;if(e&&e!==document.activeElement){e.focus();try{e.setSelectionRange(a,b)}catch(x){}}}}

