// Monte sua marmita: separa proteína, carboidrato e legumes das receitas.

import { cap, norm } from '../core/utils';

import { catOf } from './ingredients';
import { AROM, nkey } from './pantry';
import { R } from './stock';

/* components: protein, carb, veg */
export const KIND_KW={prot:/(sele|doure|grelh|empan|medalh|frango|carne|bife|peixe|merluza)/,carb:/(arroz|macarr|massa|lentilh|feij|batata|pure|quinoa|cuscuz)/,veg:/(legume|vagem|brocol|abobrinha|cenoura|couve|ervilh|pimentao|espinafre|abobora)/};
export function kindOf(i){const c=catOf(i.n),k=norm(i.n);if(/^(farinha|champignon|cogumelo|caldo)/.test(k))return'';if(c==='Carnes e proteínas')return'prot';if(c==='Grãos e massas'||/^(batata|mandioca|inhame)/.test(k))return'carb';if((c==='Hortifruti'||c==='Congelados')&&!AROM.some(a=>k===a||k.startsWith(a+' ')))return'veg';return''}
export function comps(r){const out={prot:{ings:[],steps:[]},carb:{ings:[],steps:[]},veg:{ings:[],steps:[]}};const main=r.ingredients.map(i=>({i,k:kindOf(i)}));
  const w0=n=>norm(n).split(/[\s-]/)[0];let prev='prot';
  const sk=r.steps.map(t=>{const n=norm(t);let k=null;for(const m of main)if(m.k&&n.includes(w0(m.i.n))){k=m.k;break}if(!k)for(const q of['prot','carb','veg'])if(KIND_KW[q].test(n)){k=q;break}prev=k||prev;return prev});
  r.steps.forEach((t,j)=>out[sk[j]].steps.push(t));
  main.forEach(({i,k})=>{if(k){out[k].ings.push(i);return}const j=r.steps.findIndex(t=>norm(t).includes(w0(i.n)));out[j>=0?sk[j]:'prot'].ings.push(i)});
  return out}
export function buildCombo(pid,cid,vid){const P=R(pid),C=R(cid),V=R(vid);if(!P||!C||!V)return null;const cp=comps(P).prot,cc=comps(C).carb,cv=comps(V).veg;
  const sc=(r,l)=>l.map(i=>({...i,q:i.q==null?null:i.q*4/r.yield}));const m:Record<string,any>={};
  [...sc(P,cp.ings),...sc(C,cc.ings),...sc(V,cv.ings)].forEach(i=>{const k=nkey(i.n)+'|'+i.u;if(m[k]){if(m[k].q!=null&&i.q!=null)m[k].q+=i.q}else m[k]={...i}});
  const steps=[...cp.steps,...(cc.steps.length?cc.steps:cc.ings.length?['Prepare '+cc.ings.map(i=>i.n).join(', ')+'.']:[]),...(cv.steps.length?cv.steps:cv.ings.length?['Prepare '+cv.ings.map(i=>i.n).join(', ')+'.']:[])];
  const pn=(cp.ings.find(i=>kindOf(i)==='prot')||{n:P.protein||'Proteína'}).n,cn=(cc.ings.find(i=>kindOf(i)==='carb')||{n:'acompanhamento'}).n,vn=cv.ings.filter(i=>kindOf(i)==='veg').map(i=>i.n).slice(0,2).join(' e ')||'legumes';
  return{name:cap(pn+' com '+cn+' e '+vn),protein:P.protein,category:'Combinação',yield:4,time:Math.max(P.time||0,C.time||0,V.time||0),difficulty:'Média',cost:0,bestDays:Math.min(P.bestDays||60,C.bestDays||60,V.bestDays||60),
    desc:'Montada com: '+[P.name,C.name,V.name].join(' · '),ingredients:Object.values(m),steps,sides:'',freeze:P.freeze||'',reheat:P.reheat||'',notes:''}}
