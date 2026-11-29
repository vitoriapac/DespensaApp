// Sincronização com mescla item a item (merge3) e adaptador do banco do Claude.
import { renderSoft } from '../app/router';
import { $ } from '../core/utils';
import { IN_CLAUDE } from './config';
import { connectFirebase } from './firebase';
import { fix } from './seed';
import type { State } from './types';
import type { RemoteState, SyncAdapter } from './sync-types';
import { markStorageFailed, photos, s, saveLocal, savePhotos, setS, storageFailed } from './store';


/* ---------- sync engine (Claude db or Firebase), item-level merge ---------- */
export const BK='despensa-base',VK='despensa-versions',FK='despensa-fbcfg';
export let adapter:SyncAdapter|null=null,writing=false,again=false,wTimer:ReturnType<typeof setTimeout>|null=null,syncState='local',syncMsg='',base:State|null=null;
try{base=JSON.parse(localStorage.getItem(BK)||'null')}catch(e){}
/* Cada gravação guarda `parent`: a versão remota sobre a qual ela foi feita. Se chega uma versão que não descende
   da nossa base (dois aparelhos gravaram ao mesmo tempo), mesclamos as duas a partir do ancestral comum. */
const hist=new Map<number,State>();
function remember(st:State|null){if(!st||!st.updated)return;hist.set(st.updated,JSON.parse(JSON.stringify(st)));while(hist.size>8)hist.delete(hist.keys().next().value)}
remember(base);
/** Ancestral comum entre o estado local e a versão remota (null se desconhecido: a mescla vira união). */
const ancestor=(rem:RemoteState):State|null=>base&&rem.parent===base.updated?base:(rem.parent!=null&&hist.get(rem.parent))||null;
export const saveBase=()=>{try{localStorage.setItem(BK,JSON.stringify(base))}catch(e){}};
export function setSync(st:'ok'|'local'|'wait'|'err'|string,msg?:string){if(storageFailed){st='err';msg='Não foi possível salvar no aparelho. Exporte um backup.'}syncState=st;syncMsg=msg||'';if(st==='ok'&&adapter&&Object.keys(photoQueue).length){st='wait';syncState=st;msg='Fotos pendentes de sincronização';syncMsg=msg}const t=msg||{ok:'Sincronizado',local:'Salvo neste aparelho',wait:'Conectando…',err:'Sem conexão · salvo aqui'}[st];
  ['#sync1','#sync2'].forEach(q=>{const e=$(q);if(e){e.textContent=t;e.className='sync '+(st==='ok'?'ok':st==='err'?'err':'')}})}
export const J=x=>JSON.stringify(x);
export function mergeList(b,l,r){b=b||[];l=l||[];r=r||[];const id=x=>x&&x.id?x.id:J(x);const B=new Map(b.map(x=>[id(x),J(x)])),L=new Map(l.map(x=>[id(x),x])),Rm=new Map(r.map(x=>[id(x),x]));
  const pick=k=>{const lx=L.get(k),rx=Rm.get(k),bx=B.get(k);if(lx&&rx)return J(lx)===bx?rx:lx;if(lx)return bx==null||J(lx)!==bx?lx:null;if(rx)return bx==null||J(rx)!==bx?rx:null;return null};
  const out=[],seen=new Set();[...l.map(id),...r.map(id)].forEach(k=>{if(seen.has(k))return;seen.add(k);const v=pick(k);if(v)out.push(v)});return out}
export function mergeObj(b,l,r){b=b||{};l=l||{};r=r||{};const out={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const lx=l[k],rx=r[k],bx=J(b[k]);
  if(lx!==undefined&&rx!==undefined)out[k]=J(lx)===bx?rx:lx;else if(lx!==undefined){if(b[k]===undefined||J(lx)!==bx)out[k]=lx}else if(b[k]===undefined||J(rx)!==bx)out[k]=rx});return out}
export function merge3(b:State|null,l:State,r:State):State{b=b||{} as State;const o={...r};['recipes','lots','meals','moves','pantry','shopHist','prodHist'].forEach(k=>o[k]=mergeList(b[k],l[k],r[k]));
  o.days=mergeObj(b.days,l.days,r.days);o.prices=mergeObj(b.prices,l.prices,r.prices);
  o.shopping={items:mergeList(b.shopping&&b.shopping.items,l.shopping&&l.shopping.items,r.shopping&&r.shopping.items),created:(l.shopping||{}).created||(r.shopping||{}).created||''};
  ['prod','schedule','sample'].forEach(k=>{o[k]=J(l[k])===J(b[k])?r[k]:l[k]});o.updated=Math.max(l.updated||0,r.updated||0);return o}
export function keepVersion(label){try{const a=JSON.parse(localStorage.getItem(VK)||'[]');a.unshift({at:Date.now(),label,json:J(s)});localStorage.setItem(VK,J(a.slice(0,5)))}catch(e){}}
export const dirty=()=>!!s.updated&&(!base||s.updated!==base.updated);
export function onRemote(rem:RemoteState|null){if(!rem){flush();return}if(base&&rem.updated===base.updated)return;if(writing){again=true;return}
  const descends=!!base&&rem.parent===base.updated;
  if(!s.updated||(descends&&!dirty()))setS(fix(rem.state));
  else{keepVersion('Antes de mesclar com outro aparelho');setS(fix(merge3(ancestor(rem),s,rem.state)));s.updated=Date.now();clearTimeout(wTimer);wTimer=setTimeout(flush,300)}
  base=JSON.parse(J(rem.state));remember(base);saveBase();saveLocal();renderSoft()}
export async function flush(){if(!adapter)return;if(writing){again=true;return}writing=true;
  const activeAdapter=adapter;
  try{const rem=await activeAdapter.get();if(adapter!==activeAdapter){writing=false;return}
    if(rem&&(!base||rem.updated!==base.updated)){if(!s.updated){setS(fix(rem.state));base=JSON.parse(J(rem.state));saveBase();saveLocal();renderSoft();writing=false;setSync('ok');return}
      setS(fix(merge3(ancestor(rem),s,rem.state)));renderSoft()}
    if(rem&&!dirty()&&base&&rem.updated===base.updated){writing=false;setSync('ok');return}
    const parent=rem?rem.updated:0;
    s.updated=Math.max(Date.now(),parent+1);const j=J(s)
    await activeAdapter.set(j,s.updated,parent);if(adapter!==activeAdapter){writing=false;return}base=JSON.parse(j);remember(base);saveBase();saveLocal();if(J(s)!==j){again=true;setSync('wait','Alterações pendentes')}else setSync('ok')}
  catch(e){if(e&&e.code==='sync-conflict'){again=true;setSync('wait','Reconciliando alterações')}else setSync('err',e&&e.code==='quota_exceeded'?'Armazenamento cheio':e&&e.code==='permission-denied'?'Sem permissão no Firebase':null)}
  writing=false;if(again){again=false;flush()}}
export function setAdapter(v:SyncAdapter|null){adapter=v;if(v)drainPhotos()}
export function scheduleFlush(ms){clearTimeout(wTimer);wTimer=setTimeout(flush,ms)}
const PHOTO_QUEUE='despensa-photo-queue';
let photoQueue:Record<string,string>={};
try{photoQueue=JSON.parse(localStorage.getItem(PHOTO_QUEUE)||'{}')}catch(e){}
let photoWriting=false,photoTimer=null;
export const isPhotoPending=(rid:string)=>!!photoQueue[rid];
function saveQueue(){try{localStorage.setItem(PHOTO_QUEUE,JSON.stringify(photoQueue));return true}catch(e){markStorageFailed();return false}}
export function photoRemote(rid:string,src:string|null){photoQueue[rid]=Date.now().toString(36)+Math.random().toString(36);saveQueue();drainPhotos()}
export function queueLocalPhotos(){Object.entries(photos).forEach(([id,src])=>{if(src.startsWith('data:')&&!isPhotoPending(id))photoRemote(id,src)})}
export async function drainPhotos(){if(photoWriting||!adapter?.photo||!Object.keys(photoQueue).length)return;photoWriting=true;
  const activeAdapter=adapter;let failed=false;
  try{for(const id of Object.keys(photoQueue)){if(adapter!==activeAdapter)break;const version=photoQueue[id],src=photos[id]||null;const result=await activeAdapter.photo(id,src);
    if(photoQueue[id]===version){if(result&&photos[id]===src){photos[id]=result;savePhotos()}delete photoQueue[id];saveQueue()}}
  }catch(e){failed=true;setSync('err','Fotos pendentes de sincronização');clearTimeout(photoTimer);photoTimer=setTimeout(drainPhotos,10000)}
  finally{photoWriting=false;if(adapter&&(!failed||adapter!==activeAdapter)&&Object.keys(photoQueue).length)drainPhotos();else if(!failed&&!Object.keys(photoQueue).length&&syncMsg==='Fotos pendentes de sincronização')setSync('ok')}}
addEventListener('online',()=>{drainPhotos();scheduleFlush(0)});
export async function connectClaude(){setSync('wait');
  try{const user=await window.claude.use('user');const id=user?await user.id():null;const db=await window.claude.use('db');
    if(!db||!id){setSync('local');return}
    const col=db.collection('data/users/'+id),ref=col.doc('state');
    setAdapter({get:async()=>{const d=await ref.get();if(!d.exists)return null;const b=d.data();return{state:JSON.parse(b.json),updated:b.updated,parent:b.parent}},set:(j,up,parent)=>ref.set({json:j,updated:up,parent}),photo:(rid,src)=>src?col.doc('p-'+rid).set({src}):col.doc('p-'+rid).delete()});
    const tm=setTimeout(()=>setSync('err'),10000);
    col.onSnapshot(sn=>{if(sn.metadata.fromCache)return;clearTimeout(tm);let st=null,ph=false;
      sn.docs.forEach(d=>{if(d.id==='state')st=d;else if(d.id.startsWith('p-')){const v=d.data();if(v&&v.src&&!isPhotoPending(d.id.slice(2))&&photos[d.id.slice(2)]!==v.src){photos[d.id.slice(2)]=v.src;ph=true}}});
      if(ph){savePhotos();renderSoft()}setSync('ok');
      if(st&&st.exists){const b=st.data();try{onRemote({state:JSON.parse(b.json),updated:b.updated,parent:b.parent})}catch(e){}}else onRemote(null)},()=>setSync('err'))}catch(e){setSync('local')}}
export function connect(){if(IN_CLAUDE)connectClaude();else{connectFirebase();if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
  const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.appendChild(l);
  const ap=document.createElement('link');ap.rel='apple-touch-icon';ap.href='icon-192.png';document.head.appendChild(ap)}}









