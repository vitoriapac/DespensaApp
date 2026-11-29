// Janela (sheet), confirmações e helpers de formulário.
import { setHTML } from '../core/dom';

import { $, esc } from '../core/utils';
import { s } from '../data/store';

/* ---------- sheet forms ---------- */
export function open(html:string,cls?:string){setHTML($('#sheetBody'),html);$('.panel').className='panel '+(cls||'');$('#sheet').hidden=false;document.body.style.overflow='hidden';setTimeout(()=>{const f=$('#sheetBody input:not([type=hidden]),#sheetBody select,#sheetBody textarea');if(f&&innerWidth>=900)f.focus()},50)}
export function close(){$('#sheet').hidden=true;document.body.style.overflow=''}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)close()});
export let askFn=null;
export function ask(title:string,msg:string,ok:string,fn:()=>void,warn?:boolean){askFn=fn;open(`<h2>${title}</h2><p class="muted" style="margin:6px 0 18px">${msg}</p><div class="acts"><button class="btn ${warn?'warn':''}" onclick="A._ok()">${ok}</button><button class="btn ghost" onclick="A.close()">Voltar</button></div>`)}
export const val=id=>(document.getElementById(id) as HTMLInputElement)?.value??'';
export function recipeOptions(sel){return s.recipes.filter(r=>!r.archived||r.id===sel).map(r=>`<option value="${r.id}" ${r.id===sel?'selected':''}>${esc(r.name)}</option>`).join('')}

export function askOk(){const f=askFn;askFn=null;close();f&&f()}

/** Sugestões de nomes de ingredientes já usados (receitas, despensa e compras). */
export function ingDatalist(id='ingNames'){const n=new Map<string,string>();
  const add=(x?:string)=>{const v=(x||'').trim();if(v&&v.length<40)n.set(v.toLowerCase(),v)};
  s.recipes.forEach(r=>r.ingredients.forEach(i=>add(i.n)));s.pantry.forEach(p=>add(p.name));s.shopping.items.forEach(i=>add(i.name));
  return`<datalist id="${id}">${[...n.values()].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`}
