// Login Google e Firestore para a versão do site.
import { keep, render, ui } from '../app/router';


import { FIREBASE_CONFIG } from './config';
import { photos, savePhotos, toast } from './store';
import { FK, onRemote, setAdapter, setSync } from './sync';
import { loadScript } from '../ui/labels';
import { val } from '../ui/sheet';

export let fbErr='',fbUser=null,fbAuth=null;
export function setFbErr(v){fbErr=v}
/* Firebase (site) */
export function fbCfg(){if(FIREBASE_CONFIG)return FIREBASE_CONFIG;try{return JSON.parse(localStorage.getItem(FK)||'null')}catch(e){return null}}
export function parseCfg(txt){const m=String(txt).match(/\{[\s\S]*\}/);if(!m)return null;try{return JSON.parse(m[0])}catch(e){}
  try{const j=m[0].replace(/\/\/.*$/gm,'').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":').replace(/'/g,'"').replace(/,\s*}/g,'}');return JSON.parse(j)}catch(e){return null}}
export async function fbLoad(){const v='10.12.2',u=n=>'https://www.gstatic.com/firebasejs/'+v+'/firebase-'+n+'-compat.js';if(!window.firebase)await loadScript(u('app'));if(!firebase.auth)await loadScript(u('auth'));if(!firebase.firestore)await loadScript(u('firestore'))}
export let fbStarted=false,fbUnsub=[];
export async function connectFirebase(){const cfg=fbCfg();if(!cfg){setSync('local');return}setSync('wait');
  try{await fbLoad();if(!firebase.apps.length)firebase.initializeApp(cfg);fbAuth=firebase.auth();try{await fbAuth.getRedirectResult()}catch(e){fbErr=e&&e.code||'redirect'}
    fbAuth.onAuthStateChanged(u=>{fbUser=u;fbUnsub.forEach(f=>f());fbUnsub=[];setAdapter(null);if(u)fbStart(u);else setSync('local','Entre com o Google para sincronizar');if(ui.view==='relatorios'){keep();render()}})}
  catch(e){fbErr='sdk-nao-carregou';setSync('err','Firebase indisponível')}}
export function fbMsg(c){return({'auth/popup-blocked':'O navegador bloqueou a janela do Google. Permita pop-ups para este site e toque de novo em Entrar.',
  'auth/unauthorized-domain':'Domínio não autorizado: no Firebase, adicione vitoriapac.github.io em Authentication → Configurações → Domínios autorizados.',
  'auth/operation-not-allowed':'O login com Google está desativado: no Firebase, ative o Google em Authentication → Método de login.',
  'auth/network-request-failed':'Sem conexão com o Google. Verifique a internet e tente de novo.',
  'auth/operation-not-supported-in-this-environment':'Abra o site direto no Safari ou no Chrome (não pelo navegador interno de outro app) e tente de novo.',
  'auth/web-storage-unsupported':'O navegador está bloqueando o armazenamento. Desative a navegação privada e tente de novo.',
  'auth/internal-error':'O Google recusou o login. Confira se o provedor Google está ativo no Firebase.',
  'sdk-nao-carregou':'Não foi possível carregar o Firebase. Recarregue a página.'})[c]||('Não foi possível entrar ('+c+').')}
export function fbStart(u){const fs=firebase.firestore();if(!fbStarted){fbStarted=true;try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}}
  const root=fs.collection('users').doc(u.uid),sref=root.collection('app').doc('state'),pcol=root.collection('photos');
  setAdapter({get:async()=>{const d=await sref.get({source:'server'}).catch(()=>sref.get());if(!d.exists)return null;const x=d.data();return{state:JSON.parse(x.json),updated:x.updated}},set:(j,up)=>sref.set({json:j,updated:up}),photo:(rid,src)=>src?pcol.doc(rid).set({src}):pcol.doc(rid).delete()});
  setSync('wait');
  fbUnsub.push(sref.onSnapshot(d=>{if(d.metadata.hasPendingWrites||d.metadata.fromCache)return;setSync('ok');if(!d.exists){onRemote(null);return}const x=d.data();try{onRemote({state:JSON.parse(x.json),updated:x.updated})}catch(e){}},e=>setSync('err',e&&e.code==='permission-denied'?'Sem permissão no Firebase':null)));
  fbUnsub.push(pcol.onSnapshot(q=>{let ch=false;q.docs.forEach(d=>{const v=d.data().src;if(v&&photos[d.id]!==v){photos[d.id]=v;ch=true}});if(ch){savePhotos();keep();render()}},()=>{}))}
export const firebaseActions={
 fbSaveCfg(){const c=parseCfg(val('fbC'));if(!c||!c.apiKey||!c.projectId)return toast('Não reconheci a configuração. Cole o objeto firebaseConfig inteiro.');try{localStorage.setItem(FK,JSON.stringify(c))}catch(e){}toast('Configuração salva');connectFirebase();keep();render()},
 fbForget(){try{localStorage.removeItem(FK)}catch(e){}if(fbAuth)fbAuth.signOut().catch(()=>{});setSync('local');keep();render()},
 async fbLogin(){fbErr='';toast('Abrindo o Google…');
  try{if(!fbAuth)await connectFirebase();if(!fbAuth||!window.firebase||!firebase.auth)throw{code:'sdk-nao-carregou'};
   const pv=new firebase.auth.GoogleAuthProvider();pv.setCustomParameters({prompt:'select_account'});await fbAuth.signInWithPopup(pv);fbErr=''}
  catch(e){const c=(e&&e.code)||String((e&&e.message)||e);if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'){toast('Login cancelado');return}fbErr=c;toast(fbMsg(c))}
  keep();render()},
 fbLogout(){if(fbAuth)fbAuth.signOut();toast('Você saiu. Os dados continuam neste aparelho.')},
};
