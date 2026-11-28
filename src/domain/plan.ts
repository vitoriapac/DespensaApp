// Planejamento automático das marmitas da semana.
import { add, diff, today, uid } from '../core/utils';
import { s } from '../data/store';
import { R, dayType, free, lotsFor, mealsOn } from './stock';

export function autoPlan(keys){const t=today();const pool={};s.recipes.filter(r=>!r.archived).forEach(r=>pool[r.id]=Math.max(0,free(r.id)));
  const lotBest=rid=>(lotsFor(rid)[0]||{}).best||'9999';let n=0,miss=0;const used={};
  for(const k of keys.slice().sort()){if(k<t||dayType(k)!=='work'||mealsOn(k).length)continue;
   const prevK=add(k,-1),y=mealsOn(prevK)[0]||mealsOn(add(k,-3))[0];const yr=y&&R(y.rid);
   const c=Object.keys(pool).filter(id=>pool[id]>0);if(!c.length){miss++;continue}
   const score=id=>{const r=R(id);let sc=diff(t,lotBest(id))*.6+(used[id]||0)*14;if(yr&&y.rid===id)sc+=60;if(yr&&yr.protein===r.protein)sc+=22;if(r.fav)sc-=4;return sc};c.sort((a,b)=>score(a)-score(b));
   const id=c[0];pool[id]--;used[id]=(used[id]||0)+1;s.meals.push({id:uid(),date:k,rid:id,rname:R(id).name,status:'planned'});n++}
  return{n,miss}}
