// Cronograma do dia de cozinhar (forno, fogão, bancada).
import { norm } from '../core/utils';
import { s } from '../data/store';
import { catOf } from './ingredients';
import { aggregate } from '../views/cook';

export function checkSteps(){const rs=s.recipes.filter(r=>(s.prod.targets[r.id]||0)>0);if(!rs.length)return[];const ag=aggregate();const tot=rs.reduce((a,r)=>a+s.prod.targets[r.id],0);
  const veg=ag.filter(i=>i.cat==='Hortifruti').map(i=>i.name),gr=ag.filter(i=>i.cat==='Grãos e massas').map(i=>i.name);
  const oven=rs.filter(r=>/asse|forno|gratine/i.test(r.steps.join(' ')));const pr=rs.map(r=>(r.ingredients.find(i=>catOf(i.n)==='Carnes e proteínas')||{}).n).filter(Boolean);
  const st=[['compras','Conferir compras e separar ingredientes',`${s.shopping.items.filter(i=>!i.done&&!i.have).length} itens ainda pendentes na lista.`]];
  if(veg.length)st.push(['corte','Lavar e cortar todo o hortifruti de uma vez',veg.join(', ')]);
  if(oven.length)st.push(['forno','Preaquecer o forno a 200 °C e assar em sequência',oven.map(r=>r.name).join(' · ')]);
  if(gr.length)st.push(['graos','Cozinhar grãos e massas nas bocas livres',gr.join(', ')]);
  if(pr.length)st.push(['prot','Preparar proteínas e molhos',[...new Set(pr)].join(', ')]);
  st.push(['porc',`Porcionar ${tot} marmitas`,'Deixe amornar, porcione, tampe e etiquete com nome e data.'],['cong','Congelar e lançar no estoque','Use “Finalizar produção” para registrar os lotes.']);
  return st}
export function schedule(){const rs=s.recipes.filter(r=>(s.prod.targets[r.id]||0)>0);if(!rs.length)return{tasks:[],total:0};const tk=[];
  rs.forEach(r=>{const f=s.prod.targets[r.id]/r.yield;r.steps.forEach((x,j)=>{const n=norm(x);let st='Bancada',d=8;
   if(/(^|[^a-z])asse|forno|gratin/.test(n)){st='Forno';d=f>1.5?40:30}
   else if(/(arroz|macarr|massa|lentilh|feij|quinoa|risoto|arboreo|caldo)/.test(n)&&/(cozinh|prepare|acrescente|junte|refogue|ferv)/.test(n)){st='Fogão';d=/arboreo|caldo|risoto/.test(n)?30:22}
   else if(/(sele|doure|grelh|frit|medalh|refogue|reduz|molho|cozinh|amasse)/.test(n)){st='Fogão';d=f>1.5?25:18}
   const m=n.match(/(\d+)\s*(min|minutos)/);if(m)d=+m[1];tk.push({k:r.id+'-'+j,st,d,txt:x,rid:r.id})})});
  const prep=10+5*rs.length,oven=tk.some(x=>x.st==='Forno');const out:any[]=[{k:'prep',st:'Bancada',d:prep,txt:'Separe os ingredientes, lave e corte todo o hortifruti de uma vez.',start:0}];
  if(oven)out.push({k:'pre',st:'Forno',d:10,txt:'Preaqueça o forno a 200 °C.',start:0});
  const lanes={Forno:[prep,prep],Fogão:[prep,prep],Bancada:[prep]};
  ['Forno','Fogão','Bancada'].forEach(st=>tk.filter(x=>x.st===st).sort((a,b)=>st==='Forno'?b.d-a.d:0).forEach(x=>{const L=lanes[st];const i=L.indexOf(Math.min(...L));x.start=L[i];L[i]+=x.d;out.push(x)}));
  let end=Math.max(...out.map(x=>x.start+x.d));const tot=rs.reduce((a,r)=>a+s.prod.targets[r.id],0);
  out.push({k:'porc',st:'Bancada',d:5+Math.ceil(tot/2),txt:`Deixe amornar, porcione as ${tot} marmitas, tampe e etiquete.`,start:end});end+=5+Math.ceil(tot/2);
  out.push({k:'cong',st:'Bancada',d:5,txt:'Leve ao congelador e registre a produção.',start:end});end+=5;
  out.sort((a,b)=>a.start-b.start||a.st.localeCompare(b.st));return{tasks:out,total:end}}
