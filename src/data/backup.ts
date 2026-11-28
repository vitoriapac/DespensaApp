// Importar backup: substituir ou mesclar.
import { fix, fromOld } from './seed';
import { commit, s, setS, snap, toast } from './store';
import { keepVersion, merge3 } from './sync';
import { ask } from '../ui/sheet';

export function importText(t:string,mode?:'merge'){let v;try{v=JSON.parse(t)}catch(e){return toast('Esse texto não é um backup válido')}
  let n=null;if(v&&Array.isArray(v.recipes)&&Array.isArray(v.lots)){n=v.v===2||Array.isArray(v.meals)?fix(v):fromOld(v)}
  if(!n)return toast('Backup não reconhecido');
  if(mode==='merge'){keepVersion('Antes de importar mesclando');snap();const m=fix(merge3(null,s,n));delete m.app;delete m.exported;m.sample=false;setS(m);commit('Backup mesclado com os dados deste aparelho',true);return}
  ask('Substituir os dados atuais?','O conteúdo do backup vai substituir tudo o que está no app agora. Uma cópia do estado atual fica em Versões neste aparelho.','Substituir',()=>{keepVersion('Antes de importar backup');snap();n.updated=Date.now();delete n.app;delete n.exported;setS(n);commit('Backup importado',true)},true)}
