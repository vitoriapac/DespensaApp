// Leitura de ingredientes ("800 g frango"), unidades e categorias de compra.
import { norm } from '../core/utils';


/* ---------- ingredients ---------- */
export const UNITS={g:'g',gr:'g',kg:'kg',mg:'mg',ml:'ml',l:'l',lt:'l',un:'un',und:'un',unid:'un',unidade:'un',unidades:'un',dente:'dente',dentes:'dente',
colher:'colher',colheres:'colher','colher-sopa':'colher','colher-chá':'colher-chá','colher-cha':'colher-chá','colheres-chá':'colher-chá',xícara:'xícara',xicara:'xícara',xícaras:'xícara',
maço:'maço',maco:'maço',lata:'lata',latas:'lata',pacote:'pacote',pacotes:'pacote',pitada:'pitada',fio:'fio',cs:'colher',cc:'colher-chá'};
const FRAC:Record<string,number>={'½':0.5,'¼':0.25,'¾':0.75,'⅓':1/3,'⅔':2/3};
const EXTRA_UNITS:Record<string,string>={grama:'g',gramas:'g',quilo:'kg',quilos:'kg',litro:'l',litros:'l',mililitros:'ml',fatia:'fatia',fatias:'fatia',copo:'copo',copos:'copo',sache:'sachê','sachê':'sachê',pitadas:'pitada',dentes:'dente'};
/** Lê uma linha de ingrediente ("800 g frango", "½ xícara (chá) de arroz", "2 colheres de sopa de azeite", "sal a gosto").
 *  Converte kg→g e l→ml; sem quantidade devolve q=null. */
export function parseIng(line:string):{q:number|null;u:string;n:string}|null{
  line=String(line||'').trim().replace(/^[-•*·–]\s*/,'').replace(/^\d+[.)]\s+(?=[^\d\s])/,'').trim();
  if(!line)return null;
  line=line.replace(/(\d)\s*([½¼¾⅓⅔])/g,(_,a,b)=>String(+a+FRAC[b])).replace(/[½¼¾⅓⅔]/g,c=>String(FRAC[c]));
  line=line.replace(/^(\d+)\s+(\d+)\/(\d+)\b/,(_,a,b,c)=>String(+a+ +b/ +c));
  const m=line.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*([a-zà-úç-]+\.?)?(\s*\((?:de\s+)?(?:sopa|ch[aá])\))?\s+(.+)$/i);
  if(!m)return{q:null,u:'',n:line.replace(/\s*(a gosto|q\.?\s?b\.?)$/i,'').trim()};
  let q:number=m[1].includes('/')?m[1].split('/').map(Number).reduce((a,b)=>a/b):Number(m[1].replace(',','.'));
  const raw=m[2]?m[2].toLowerCase().replace(/\.$/,''):'';
  let u:string=raw?(UNITS[raw]||EXTRA_UNITS[raw]||null):null,n=m[4];
  if(u==='colher'||u==='xícara'){const mm=n.match(/^de\s+(sopa|ch[aá])\s+/i);if(mm){if(/ch/i.test(mm[1])&&u==='colher')u='colher-chá';n=n.slice(mm[0].length)}else if(/ch[aá]/i.test(m[3]||'')&&u==='colher')u='colher-chá'}
  if(raw&&!u){n=m[2]+' '+n;u='un'}
  if(!raw)u='un';
  if(u==='kg'){q*=1000;u='g'}if(u==='l'){q*=1000;u='ml'}if(u==='mg'){q/=1000;u='g'}
  n=n.replace(/^de\s+/i,'').replace(/\s*(a gosto|q\.?\s?b\.?)$/i,'');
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
