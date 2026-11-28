// Leitura de ingredientes ("800 g frango"), unidades e categorias de compra.
import { norm } from '../core/utils';


/* ---------- ingredients ---------- */
export const UNITS={g:'g',gr:'g',kg:'kg',mg:'mg',ml:'ml',l:'l',lt:'l',un:'un',und:'un',unid:'un',unidade:'un',unidades:'un',dente:'dente',dentes:'dente',
colher:'colher',colheres:'colher','colher-sopa':'colher','colher-chá':'colher-chá','colher-cha':'colher-chá','colheres-chá':'colher-chá',xícara:'xícara',xicara:'xícara',xícaras:'xícara',
maço:'maço',maco:'maço',lata:'lata',latas:'lata',pacote:'pacote',pacotes:'pacote',pitada:'pitada',fio:'fio',cs:'colher',cc:'colher-chá'};
export function parseIng(line){line=line.trim();if(!line)return null;
  const m=line.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*([a-zà-úç-]+)?\s+(.+)$/i);
  if(!m)return{q:null,u:'',n:line};
  let q=m[1].includes('/')?m[1].split('/').reduce((a,b)=>a/b):Number(m[1].replace(',','.'));
  let u=m[2]?UNITS[m[2].toLowerCase()]:null,n=m[3];
  if(m[2]&&!u){n=m[2]+' '+n;u='un'}
  if(!m[2])u='un';
  if(u==='kg'){q*=1000;u='g'}if(u==='l'){q*=1000;u='ml'}if(u==='mg'){q/=1000;u='g'}
  n=n.replace(/^de\s+/i,'');
  return{q,u,n:n.trim()}}
export function fmtQ(q,u){if(q==null)return'';
  if(u==='g'&&q>=1000)return(Math.round(q/100)/10).toLocaleString('pt-BR')+' kg';
  if(u==='ml'&&q>=1000)return(Math.round(q/100)/10).toLocaleString('pt-BR')+' l';
  if(u==='g'||u==='ml'){const r=q>=100?Math.round(q/5)*5:Math.round(q);return r.toLocaleString('pt-BR')+' '+u}
  const r=Math.round(q*4)/4;const t=r.toLocaleString('pt-BR');
  const nm={un:'un.',dente:r>1?'dentes':'dente',colher:r>1?'colheres':'colher','colher-chá':r>1?'colheres (chá)':'colher (chá)',xícara:r>1?'xícaras':'xícara'}[u]||u;
  return t+' '+nm}
export const ingLine=i=>i.q==null?i.n:fmtQ(i.q,i.u)+' '+i.n;
export const CATS=['Carnes e proteínas','Hortifruti','Grãos e massas','Laticínios','Temperos','Molhos','Congelados','Outros'];
export const KW:[string,string[]][]=[['Molhos',['molho','extrato','shoyu','leite de coco','azeite','oleo','vinagre','maionese']],
['Laticínios',['creme de leite','queijo','parmesao','mucarela','mussarela','manteiga','leite','requeijao','iogurte','nata','ricota']],
['Congelados',['ervilha','ervilhas','congelad','milho verde']],
['Temperos',['sal','pimenta-do-reino','pimenta do reino','curry','curcuma','paprica','cominho','oregano','louro','mostarda','colorau','noz-moscada','caldo','tempero','ervas','acafrao','canela']],
['Carnes e proteínas',['frango','carne','contrafile','bife','bifes','patinho','alcatra','file','suino','porco','lombo','merluza','peixe','tilapia','salmao','atum','ovo','ovos','camarao','linguica','bacon','tofu','peito','sobrecoxa','acem','musculo']],
['Grãos e massas',['arroz','macarrao','massa','lentilha','feijao','grao-de-bico','farinha','aveia','quinoa','cuscuz','fuba','polenta','pao']],
['Hortifruti',['alho','cebola','cebola-roxa','alho-poro','vagem','abobrinha','brocolis','batata','batata-doce','cenoura','couve','couve-flor','laranja','limao','pimentao','tomate','champignon','cogumelo','espinafre','abobora','berinjela','gengibre','salsa','cebolinha','coentro','mandioca','inhame','chuchu','beterraba','quiabo','repolho','alface','rucula','salsinha']]];
export function catOf(name){const t=' '+norm(name)+' ';for(const[c,ws]of KW)for(const w of ws){const re=new RegExp('(^|[^a-z-])'+w.replace(/[-]/g,'\\-')+'([^a-z]|$)');if(re.test(t))return c}return'Outros'}
export const LEG=['lentilha','feijao','grao-de-bico','ervilha','ervilhas','soja'];
export const isLeg=n=>LEG.some(w=>norm(n).includes(w));
