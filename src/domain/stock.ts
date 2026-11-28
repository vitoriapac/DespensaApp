// Estoque, reservas, previsão de duração e movimentações.
import { add, diff, plural, today, uid } from '../core/utils';
import { s } from '../data/store';


/* ---------- domain ---------- */
export const R=id=>s.recipes.find(r=>r.id===id);
export const rname=(id:string,fb?:string)=>R(id)?.name||fb||'Receita removida';
export const active=m=>m.status==='planned'||m.status==='thawing';
export const phys=rid=>s.lots.filter(l=>l.rid===rid).reduce((a,l)=>a+l.qty,0);
export const resv=rid=>s.meals.filter(m=>m.rid===rid&&active(m)).length;
export const free=rid=>phys(rid)-resv(rid);
export const totPhys=()=>s.lots.reduce((a,l)=>a+l.qty,0);
export const totRes=()=>s.meals.filter(active).length;
export const dayType=k=>s.days[k]?.type||'';
export const mealsOn=k=>s.meals.filter(m=>m.date===k&&m.status!=='cancelled');
export const TYPES={work:'Trabalho',off:'Folga',vacation:'Férias',holiday:'Feriado',nolunch:'Sem marmita'};
// meals with no physical stock: per recipe, active meals by date beyond physical qty
export function shortSet(){const out=new Set();const by:Record<string,any[]>={};s.meals.filter(active).sort((a,b)=>a.date.localeCompare(b.date)).forEach(m=>{(by[m.rid]=by[m.rid]||[]).push(m)});
  Object.entries(by).forEach(([rid,ms])=>{const p=phys(rid);ms.forEach((m,i)=>{if(i>=p)out.add(m.id)})});return out}
export function forecast(){let p=totPhys(),k=today(),n=0,last=null;
  if(mealsOn(k).some(m=>m.status==='done'))k=add(k,1);
  const hasWork=Object.values(s.days).some(d=>d.type==='work');if(!hasWork)return null;
  for(let i=0;i<240;i++){const d=add(k,i);if(dayType(d)==='work'){const need=Math.max(1,mealsOn(d).filter(active).length);if(p>=need){p-=need;n++;last=d}else return{days:n,last,next:d}}}
  return{days:n,last,next:null}}
export function workDaysBetween(a,b){let n=0;for(let k=a;k<=b;k=add(k,1)){if(dayType(k)==='work'&&!mealsOn(k).some(m=>m.status==='done'))n++}return n}
export function bestBadge(best){const d=diff(today(),best);if(d<0)return['warn','Venceu há '+plural(-d,'dia','dias')];if(d===0)return['warn','Consumir hoje'];if(d<=7)return['warn',plural(d,'dia','dias')];if(d<=21)return['amb',d+' dias'];return['',d+' dias']}
export function lotsFor(rid){return s.lots.filter(l=>l.rid===rid&&l.qty>0).sort((a,b)=>a.best.localeCompare(b.best))}
export function log(type:string,rid:string,lot:string,qty:number,note?:string){s.moves.push({id:uid(),ts:Date.now(),type,rid,rname:rname(rid),lot,qty,note:note||''});if(s.moves.length>600)s.moves=s.moves.slice(-600)}
