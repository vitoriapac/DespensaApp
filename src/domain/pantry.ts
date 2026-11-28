// Ingredientes em casa, histórico de preços e custo estimado das receitas.
import { diff, fd, norm, plural, today, uid } from '../core/utils';
import { s } from '../data/store';
import { catOf } from './ingredients';

/* pantry & prices */
export const nkey=n=>norm(n).trim().split(/\s+/).map(w=>w.length>3?w.replace(/s$/,''):w).join(' ');
export const AROM=['alho','cebola','gengibre','limao','laranja','salsa','salsinha','cebolinha','coentro','alho-poro'];
export function pantryFor(name,u){return s.pantry.filter(p=>nkey(p.name)===nkey(name)&&(p.q==null||p.u===u))}
export function pantryQty(name,u){const ps=pantryFor(name,u);if(!ps.length)return 0;if(ps.some(p=>p.q==null))return Infinity;return ps.reduce((a,p)=>a+p.q,0)}
export function addPantry(name,q,u,cat,exp){const k=nkey(name);const ex=q!=null&&s.pantry.find(p=>nkey(p.name)===k&&p.u===u&&p.q!=null&&(p.exp||'')===(exp||''));
  if(ex){ex.q+=q;ex.bought=today();return ex}const p={id:uid(),name,q,u,cat:cat||catOf(name),bought:today(),exp:exp||''};s.pantry.push(p);return p}
export function usePantry(name,u,amt){let left=amt,used=false;const ps=pantryFor(name,u).filter(p=>p.q!=null).sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999'));
  for(const p of ps){if(left<=0)break;const d=Math.min(p.q,left);p.q-=d;left-=d;used=true}
  s.pantry=s.pantry.filter(p=>p.q==null||p.q>0.0001);return used}
export function recordPrice(name,q,u,p){if(!(q>0&&p>0))return;const k=nkey(name);const a=s.prices[k]=s.prices[k]||[];a.push({d:today(),p:+p,q,u});if(a.length>8)a.shift()}
export function unitPrice(name,u){const a=(s.prices[nkey(name)]||[]).filter(x=>x.u===u);const x=a[a.length-1];return x?x.p/x.q:null}
export function estCost(r){let tot=0,n=0,of=0;r.ingredients.forEach(i=>{if(i.q==null||catOf(i.n)==='Temperos')return;of++;const up=unitPrice(i.n,i.u);if(up!=null){tot+=up*i.q;n++}});return{tot,n,of}}
export function recipeCost(r){const e=estCost(r);if(e.of&&e.n/e.of>=.6)return{v:e.tot,src:'compras',e};if(r.cost)return{v:r.cost,src:'manual',e};return{v:0,src:'',e}}
export const expDays=p=>p.exp?diff(today(),p.exp):null;
export function pantryBadge(p){const d=expDays(p);if(d==null)return['','sem validade'];if(d<0)return['warn','venceu'];if(d===0)return['warn','vence hoje'];if(d<=3)return['warn',plural(d,'dia','dias')];if(d<=7)return['amb',d+' dias'];return['',fd(p.exp)]}
export function recipesUsing(names){const ks=names.map(nkey);return s.recipes.filter(r=>!r.archived&&r.ingredients.some(i=>ks.includes(nkey(i.n))))}
export function coverage(r){const ings=r.ingredients.filter(i=>catOf(i.n)!=='Temperos');const have=ings.filter(i=>s.pantry.some(p=>nkey(p.name)===nkey(i.n)));return{have:have.length,of:ings.length}}
