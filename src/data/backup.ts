// Importar backup: substituir ou mesclar.
import { fix, fromOld } from './seed';
import { commit, photos, s, savePhotos, setS, snap, toast } from './store';
import { keepVersion, merge3, photoRemote } from './sync';
import { ask } from '../ui/sheet';

export function importText(t:string,mode?:'merge'){let v;try{v=JSON.parse(t)}catch(e){return toast('Esse texto não é um backup válido')}
  let n=null;if(v&&Array.isArray(v.recipes)&&Array.isArray(v.lots)){n=v.v===2||Array.isArray(v.meals)?fix(v):fromOld(v)}
  if(!n)return toast('Backup não reconhecido');
  const backupPhotos=v.photos&&typeof v.photos==='object'&&!Array.isArray(v.photos)?Object.fromEntries(Object.entries(v.photos).filter(([id,src])=>id&&typeof src==='string'&&src.startsWith('data:image/'))):null;
  delete n.photos;
  const restorePhotos=(merge:boolean)=>{if(!backupPhotos)return;if(!merge)Object.keys(photos).forEach(id=>{if(!(id in backupPhotos)){delete photos[id];photoRemote(id,null)}});Object.entries(backupPhotos).forEach(([id,src])=>{photos[id]=src as string;photoRemote(id,src as string)});savePhotos()};
  if(mode==='merge'){keepVersion('Antes de importar mesclando');snap();const m=fix(merge3(null,s,n));delete m.app;delete m.exported;m.sample=false;setS(m);restorePhotos(true);commit('Backup mesclado com os dados deste aparelho',!backupPhotos);return}
  ask('Substituir os dados atuais?','O conteúdo do backup vai substituir tudo o que está no app agora. Uma cópia dos dados atuais fica em Versões neste aparelho, sem as fotos. Exporte um backup antes para preservar as fotos atuais.','Substituir',()=>{keepVersion('Antes de importar backup');snap();n.updated=Date.now();delete n.app;delete n.exported;setS(n);restorePhotos(false);commit('Backup importado',!backupPhotos)},true)}



