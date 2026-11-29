// Login Google e Firestore para a versão do site.
import { renderSoft, ui } from '../app/router';


import { FIREBASE_CONFIG } from './config';
import { writeIfParent } from './firebase-transaction';
import { photos, savePhotos, toast } from './store';
import { FK, isPhotoPending, onRemote, queueLocalPhotos, setAdapter, setSync } from './sync';
import { loadScript } from '../ui/labels';
import { ask, val } from '../ui/sheet';
import { esc } from '../core/utils';

export let fbErr='',fbUser=null,fbAuth=null;
export function setFbErr(v){fbErr=v}
/* Fotos no Firebase Storage. Exige o plano Blaze; se o Storage recusar, as fotos continuam no Firestore. */
/** null = ainda não testado · true = fotos no Storage · false = Storage indisponível (fotos no Firestore). */
export let storageOk:boolean|null=null;
const FB_V='10.12.2';
async function storageLoad(){if(!firebase.storage)await loadScript('https://www.gstatic.com/firebasejs/'+FB_V+'/firebase-storage-compat.js');return firebase.storage()}
const photoPath=(uid:string,rid:string)=>`users/${uid}/photos/${rid}.jpg`;
/** Envia a foto (data URL) e devolve o endereço público de download. */
export async function uploadPhoto(uid:string,rid:string,src:string):Promise<string>{if(storageOk===false)throw new Error('storage-off');
  try{const ref=(await storageLoad()).ref(photoPath(uid,rid));await ref.putString(src,'data_url',{contentType:'image/jpeg',cacheControl:'public,max-age=31536000'});const url=await ref.getDownloadURL();storageOk=true;return url}
  catch(e){storageOk=false;throw e}}
async function removePhoto(uid:string,rid:string){if(storageOk===false)return;try{await (await storageLoad()).ref(photoPath(uid,rid)).delete()}catch(e){}}
const migrating=new Set<string>();
/* Firebase (site) */
export function fbCfg(){if(FIREBASE_CONFIG)return FIREBASE_CONFIG;try{return JSON.parse(localStorage.getItem(FK)||'null')}catch(e){return null}}
export function parseCfg(txt){const m=String(txt).match(/\{[\s\S]*\}/);if(!m)return null;try{return JSON.parse(m[0])}catch(e){}
  try{const j=m[0].replace(/\/\/.*$/gm,'').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":').replace(/'/g,'"').replace(/,\s*}/g,'}');return JSON.parse(j)}catch(e){return null}}
export async function fbLoad(){const v=FB_V,u=n=>'https://www.gstatic.com/firebasejs/'+v+'/firebase-'+n+'-compat.js';if(!window.firebase)await loadScript(u('app'));if(!firebase.auth)await loadScript(u('auth'));if(!firebase.firestore)await loadScript(u('firestore'))}
export let fbStarted=false,fbUnsub=[];
export async function connectFirebase(){const cfg=fbCfg();if(!cfg){setSync('local');return}setSync('wait');
  try{await fbLoad();if(!firebase.apps.length)firebase.initializeApp(cfg);fbAuth=firebase.auth();try{await fbAuth.getRedirectResult()}catch(e){fbErr=e&&e.code||'redirect'}
    fbAuth.onAuthStateChanged(u=>{fbUser=u;fbUnsub.forEach(f=>f());fbUnsub=[];setAdapter(null);if(u)selectAccount(u);else setSync('local','Entre com o Google para sincronizar');if(ui.view==='relatorios'){renderSoft()}})}
  catch(e){fbErr='sdk-nao-carregou';setSync('err','Firebase indisponível')}}
export function fbMsg(c){return({'auth/popup-blocked':'O navegador bloqueou a janela do Google. Permita pop-ups para este site e toque de novo em Entrar.',
  'auth/unauthorized-domain':'Domínio não autorizado: no Firebase, adicione vitoriapac.github.io em Authentication → Configurações → Domínios autorizados.',
  'auth/operation-not-allowed':'O login com Google está desativado: no Firebase, ative o Google em Authentication → Método de login.',
  'auth/network-request-failed':'Sem conexão com o Google. Verifique a internet e tente de novo.',
  'auth/operation-not-supported-in-this-environment':'Abra o site direto no Safari ou no Chrome (não pelo navegador interno de outro app) e tente de novo.',
  'auth/web-storage-unsupported':'O navegador está bloqueando o armazenamento. Desative a navegação privada e tente de novo.',
  'auth/internal-error':'O Google recusou o login. Confira se o provedor Google está ativo no Firebase.',
  'sdk-nao-carregou':'Não foi possível carregar o Firebase. Recarregue a página.'})[c]||('Não foi possível entrar ('+c+').')}
// Dados locais anteriores pertencem a uma única conta. Nunca mesclar contas diferentes.
export const OWNER_KEY='despensa-owner';
export function selectAccount(u){
  let owner:string|null;
  try{owner=localStorage.getItem(OWNER_KEY)}catch(e){setSync('err','Não foi possível verificar a conta neste aparelho');return}
  if(owner&&owner!==u.uid){setSync('err','Dados deste aparelho pertencem a outra conta. Entre com a conta anterior.');return}
  if(owner===u.uid){fbStart(u);return}
  setSync('local','Confirme a conta antes de sincronizar');
  ask('Usar dados deste aparelho nesta conta?',`Os dados locais serão associados a <b>${esc(u.email||u.displayName||'esta conta')}</b> e mesclados com os dados dela. Exporte um backup antes se tiver dúvidas.`,'Associar e sincronizar',()=>{
    if(!fbUser||fbUser.uid!==u.uid)return;
    try{localStorage.setItem(OWNER_KEY,u.uid)}catch(e){setSync('err','Não foi possível associar a conta neste aparelho');return}
    queueLocalPhotos();fbStart(u);
  });
}
export function fbStart(u){const fs=firebase.firestore();if(!fbStarted){fbStarted=true;try{fs.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}}
  const root=fs.collection('users').doc(u.uid),sref=root.collection('app').doc('state'),pcol=root.collection('photos');
  setAdapter({get:async()=>{const d=await sref.get({source:'server'}).catch(()=>sref.get());if(!d.exists)return null;const x=d.data();return{state:JSON.parse(x.json),updated:x.updated,parent:x.parent}},set:(j,up,parent)=>writeIfParent(fs,sref,j,up,parent),photo:async(rid,src)=>{if(!src){await removePhoto(u.uid,rid);return pcol.doc(rid).delete()}
    try{const url=await uploadPhoto(u.uid,rid,src);await pcol.doc(rid).set({url});return url}catch(e){return pcol.doc(rid).set({src})}}});
  setSync('wait');
  fbUnsub.push(sref.onSnapshot(d=>{if(d.metadata.hasPendingWrites||d.metadata.fromCache)return;setSync('ok');if(!d.exists){onRemote(null);return}const x=d.data();try{onRemote({state:JSON.parse(x.json),updated:x.updated,parent:x.parent})}catch(e){}},e=>setSync('err',e&&e.code==='permission-denied'?'Sem permissão no Firebase':null)));
  fbUnsub.push(pcol.onSnapshot(q=>{let ch=false;q.docs.forEach(d=>{const x=d.data(),v=x.url||x.src;if(v&&!isPhotoPending(d.id)&&photos[d.id]!==v){photos[d.id]=v;ch=true}
    // Fotos antigas guardadas no Firestore migram para o Storage quando ele estiver disponível.
    if(x.src&&!x.url&&storageOk!==false&&!migrating.has(d.id)){migrating.add(d.id);uploadPhoto(u.uid,d.id,x.src).then(url=>pcol.doc(d.id).set({url})).catch(()=>{})}});
    if(ch){savePhotos();renderSoft()}},()=>{}))}
export const firebaseActions={
 fbAssociate(){if(fbUser)selectAccount(fbUser)},
 fbSaveCfg(){const c=parseCfg(val('fbC'));if(!c||!c.apiKey||!c.projectId)return toast('Não reconheci a configuração. Cole o objeto firebaseConfig inteiro.');try{localStorage.setItem(FK,JSON.stringify(c))}catch(e){}toast('Configuração salva');connectFirebase();renderSoft()},
 fbForget(){try{localStorage.removeItem(FK)}catch(e){}if(fbAuth)fbAuth.signOut().catch(()=>{});setSync('local');renderSoft()},
 async fbLogin(){fbErr='';toast('Abrindo o Google…');
  try{if(!fbAuth)await connectFirebase();if(!fbAuth||!window.firebase||!firebase.auth)throw{code:'sdk-nao-carregou'};
   const pv=new firebase.auth.GoogleAuthProvider();pv.setCustomParameters({prompt:'select_account'});await fbAuth.signInWithPopup(pv);fbErr=''}
  catch(e){const c=(e&&e.code)||String((e&&e.message)||e);if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'){toast('Login cancelado');return}fbErr=c;toast(fbMsg(c))}
  renderSoft()},
 fbLogout(){if(fbAuth)fbAuth.signOut();toast('Você saiu. Os dados continuam neste aparelho.')},
};





