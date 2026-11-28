// Receitas iniciais, dados de exemplo, normalização (fix) e migração da versão antiga.
import { add, pd, today, uid, wd } from '../core/utils';
import { catOf, parseIng } from '../domain/ingredients';
import { nkey } from '../domain/pantry';


import { defPhoto } from '../ui/art';

/* ---------- seed ---------- */
export const SEED=[
{name:'Risoto de alho-poró com contrafilé e vagem',protein:'Bovina',category:'Risotos',time:50,difficulty:'Média',cost:95,bestDays:60,
ing:'800 g contrafilé\n250 g arroz arbóreo\n2 un alho-poró\n700 g vagem\n75 g parmesão\n50 g manteiga\n1 l caldo de legumes',
steps:'Refogue o alho-poró em metade da manteiga e junte o arroz arbóreo.\nAcrescente o caldo quente aos poucos, mexendo até o arroz ficar al dente.\nFinalize fora do fogo com parmesão e o resto da manteiga.\nSele o contrafilé e fatie.\nSalteie a vagem.',
sides:'Vagem salteada',freeze:'Congele o risoto um pouco mais úmido do que o normal: ele absorve líquido no congelador.',reheat:'Micro-ondas por 3 a 4 min com 1 colher de água, mexendo na metade.'},
{name:'Macarrão ao sugo com parmegiana de carne',protein:'Bovina',category:'Massas',time:60,difficulty:'Média',cost:85,bestDays:60,
ing:'800 g bifes\n300 g macarrão\n500 g molho de tomate\n200 g muçarela\n2 un ovos\n150 g farinha de rosca\n600 g abobrinha',
steps:'Empane os bifes no ovo e na farinha de rosca.\nAsse os bifes, cubra com molho e muçarela e gratine.\nCozinhe o macarrão al dente e misture ao molho restante.\nAsse a abobrinha em rodelas.',
sides:'Abobrinha assada',freeze:'Separe o macarrão da parmegiana na marmita para o empanado não amolecer.',reheat:'Micro-ondas por 3 min; finalize 5 min na airfryer para recuperar a crocância.'},
{name:'Estrogonofe de frango com arroz de brócolis',protein:'Frango',category:'Cremosos',time:45,difficulty:'Fácil',cost:70,bestDays:60,
ing:'800 g frango\n200 g creme de leite\n150 g champignon\n200 g arroz\n700 g brócolis\n400 g batata',
steps:'Doure o frango em cubos.\nPrepare o molho com champignon e finalize com creme de leite fora do fogo.\nCozinhe o arroz e misture o brócolis picado no final.\nAsse as batatas em cubos.',
sides:'Arroz de brócolis e batatas assadas',freeze:'Deixe o molho esfriar antes de porcionar.',reheat:'Micro-ondas por 3 a 4 min, mexendo o molho na metade.'},
{name:'Merluza com purê de batata-doce',protein:'Peixe',category:'Peixes',time:40,difficulty:'Fácil',cost:80,bestDays:45,
ing:'800 g merluza\n700 g batata-doce\n600 g cenoura\n250 g ervilhas',
steps:'Tempere e grelhe a merluza.\nCozinhe e amasse a batata-doce.\nAsse a cenoura em palitos.\nCozinhe as ervilhas rapidamente.',
sides:'Cenoura assada e ervilhas',freeze:'Peixe congelado preparado fica melhor consumido mais cedo.',reheat:'Micro-ondas em potência média por 3 min, coberto.'},
{name:'Filé-mignon suíno ao molho de laranja',protein:'Suína',category:'Grelhados',time:55,difficulty:'Média',cost:75,bestDays:60,
ing:'800 g filé-mignon suíno\n3 un laranja\n150 g arroz\n120 g lentilha\n300 g abobrinha\n200 g pimentão\n150 g cebola-roxa\n1 colher mostarda',
steps:'Tempere os medalhões com alho e mostarda e sele.\nAdicione o suco de laranja e deixe reduzir.\nCozinhe arroz e lentilha separadamente e misture.\nAsse os legumes a 200 °C.',
sides:'Arroz com lentilhas e legumes assados',freeze:'Guarde um pouco do molho sobre a carne para não ressecar.',reheat:'Micro-ondas por 3 min com a tampa entreaberta.'},
{name:'Frango ao curry com arroz de cúrcuma',protein:'Frango',category:'Cremosos',time:45,difficulty:'Fácil',cost:65,bestDays:60,
ing:'800 g frango\n200 ml leite de coco\n3 colher-chá curry\n1 colher-chá cúrcuma\n200 g arroz\n600 g couve-flor\n150 g ervilhas',
steps:'Refogue cebola, alho, gengibre e curry.\nDoure o frango, junte o leite de coco e cozinhe até 74 °C no centro.\nAcrescente as ervilhas.\nPrepare o arroz com cúrcuma.\nAsse a couve-flor.',
sides:'Couve-flor assada e ervilhas',freeze:'Congela muito bem; o molho protege o frango.',reheat:'Micro-ondas por 3 a 4 min, mexendo na metade.'}];
export function mkRecipe(o,i){return{id:'r'+(i+1),photo:defPhoto(o.name),name:o.name,protein:o.protein,category:o.category||'',desc:o.desc||'',yield:4,time:o.time||0,difficulty:o.difficulty||'Fácil',cost:o.cost||0,bestDays:o.bestDays||60,
  ingredients:o.ing.split('\n').map(parseIng).filter(Boolean),steps:o.steps.split('\n').filter(Boolean),sides:o.sides||'',freeze:o.freeze||'',reheat:o.reheat||'',notes:'',fav:i===2||i===5,rating:0,archived:false}}
export function blank(){return{v:2,updated:0,sample:false,recipes:SEED.map(mkRecipe),lots:[],meals:[],days:{},moves:[],shopping:{items:[],created:''},shopHist:[],pantry:[],prices:{},prodHist:[],
  prod:{start:today(),end:add(today(),27),safety:2,targets:{},check:{}},schedule:null}}
export function seedSample(st){st.sample=true;const t=today();
  // 5x2 for this and next month
  const s0=add(t,-pd(t).getDate()+1);for(let i=0;i<70;i++){const k=add(s0,i),w=wd(k);st.days[k]={type:w>0&&w<6?'work':'off'}}
  const lot=(rid,qty,prod,made,best)=>{const id=uid();st.lots.push({id,rid,rname:st.recipes.find(r=>r.id===rid).name,qty,produced:prod,made:add(t,made),frozen:add(t,made),best:add(t,best),loc:'Congelador, gaveta '+(1+st.lots.length%2),weight:350,notes:''});return id};
  const l1=lot('r3',4,4,-6,54),l2=lot('r6',3,4,-6,54);lot('r4',2,4,-20,25);lot('r1',3,4,-6,54);lot('r5',1,4,-40,6);
  st.moves.push({id:uid(),ts:Date.now()-5*864e5,type:'produce',rid:'r3',lot:l1,qty:4,note:'Exemplo'});
  // past consumed meal + upcoming plan
  let k=add(t,-1);while(st.days[k]?.type!=='work')k=add(k,-1);
  st.meals.push({id:uid(),date:k,rid:'r6',rname:st.recipes[5].name,status:'done',lot:l2,doneAt:Date.now()-864e5});
  const order=['r5','r3','r4','r6','r1','r3','r6'];let n=0;k=t;
  while(n<order.length){if(st.days[k]?.type==='work'){st.meals.push({id:uid(),date:k,rid:order[n],rname:st.recipes.find(r=>r.id===order[n]).name,status:'planned'});n++}k=add(k,1)}
  const pe=(n,q,u,e)=>st.pantry.push({id:uid(),name:n,q,u,cat:catOf(n),bought:add(t,-4),exp:e==null?'':add(t,e)});
  pe('arroz',2000,'g',240);pe('brócolis',400,'g',2);pe('creme de leite',200,'g',5);pe('cenoura',600,'g',6);pe('ervilhas',300,'g',90);pe('batata',1000,'g',12);pe('frango',800,'g',1);
  const pr=(n,q,u,p)=>{st.prices[nkey(n)]=[{d:add(t,-10),p,q,u}]};
  [['frango',1000,'g',22.9],['contrafilé',1000,'g',54.9],['arroz',1000,'g',6.5],['brócolis',500,'g',7.5],['merluza',1000,'g',39.9],['batata',1000,'g',6.9],['creme de leite',200,'g',3.8],['champignon',100,'g',6.5],['couve-flor',600,'g',8.9],['ervilhas',300,'g',6.9],['leite de coco',200,'ml',5.9],['vagem',500,'g',7.9],['batata-doce',1000,'g',7.5],['cenoura',1000,'g',5.5],['bifes',1000,'g',44.9],['macarrão',500,'g',5.9],['molho de tomate',340,'g',4.5],['muçarela',500,'g',24.9],['abobrinha',1000,'g',6.9],['filé-mignon suíno',1000,'g',32.9],['lentilha',500,'g',8.9]].forEach(a=>pr(...(a as [string,number,string,number])));
  st.prod.targets={r2:4,r4:4,r5:4};return st}
export function fix(v){const b=blank();v=Object.assign(b,v||{});v.prod=Object.assign(b.prod,v.prod||{});v.shopping=v.shopping||{items:[]};v.pantry=v.pantry||[];v.prices=v.prices||{};if(!Array.isArray(v.prodHist))v.prodHist=histFromMoves(v.moves||[]);
  v.recipes.forEach(r=>{if(r.photo===undefined)r.photo=defPhoto(r.name||'');if(typeof r.ingredients==='string')r.ingredients=r.ingredients.split('\n').map(parseIng).filter(Boolean);if(typeof r.steps==='string')r.steps=r.steps.split('\n').filter(Boolean);r.steps=r.steps||[];r.yield=+r.yield||4;r.bestDays=+r.bestDays||60});return v}
export function fromOld(o:any){const st=blank();st.updated=Date.now();
  st.recipes=o.recipes.map(r=>({...mkRecipe({name:r.name,protein:r.protein,ing:r.ingredients||'',steps:r.method||''},0),id:String(r.id),yield:+r.yield||4,fav:false}));
  const rn=id=>(st.recipes.find(r=>r.id===String(id))||{}).name||'Receita';
  st.lots=(o.lots||[]).map(l=>({id:l.lid||uid(),rid:String(l.id),rname:rn(l.id),qty:+l.qty||0,produced:+l.qty||0,made:l.date,frozen:l.date,best:l.expiry||add(l.date,60),loc:'',weight:0,notes:''}));
  Object.entries((o.days||{}) as Record<string,any>).forEach(([k,d])=>{if(d.work)st.days[k]={type:'work'};if(d.id)st.meals.push({id:uid(),date:k,rid:String(d.id),rname:rn(d.id),status:d.done?'done':'planned'})});
  st.shopping.items=(o.shopping||[]).map(x=>({id:uid(),name:x.text,q:null,u:'',cat:'Outros',done:!!x.done,have:false,price:0,src:'manual'}));
  Object.entries(o.targets||{}).forEach(([k,v])=>st.prod.targets[String(k)]=+v||0);return st}

/** Reconstrói o histórico de produções a partir das movimentações (para dados de versões anteriores). */
export function histFromMoves(moves){const by:Record<string,any>={};moves.filter(m=>m.type==='produce').forEach(m=>{const d=new Date(m.ts);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const h=by[k]=by[k]||{id:'h'+k,date:k,items:[]};const it=h.items.find(x=>x.rid===m.rid);if(it)it.q+=m.qty;else h.items.push({rid:m.rid,rname:m.rname,q:m.qty})});
  return Object.values(by).sort((a,b)=>a.date.localeCompare(b.date)).slice(-20)}
