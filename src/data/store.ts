// Estado do app (s), fotos próprias, commit, desfazer e avisos.
import { render } from '../app/router';
import { $ } from '../core/utils';
import { blank, fix, seedSample } from './seed';
import { scheduleFlush, setSync } from './sync';

/* ---------- state & persistence ---------- */
export const LK='despensa-v2',PK='despensa-photos';
import type { State } from './types';
/** Estado atual do app. Para trocar o objeto inteiro use setS(). */
export let s:State;
/** Fotos próprias (data URL) por id de receita ou 'lot_<id>'. */
export let photos:Record<string,string>={};
let prev:string|null=null;
export function initState(){
try{const raw=localStorage.getItem(LK);if(raw)s=fix(JSON.parse(raw))}catch(e){}
if(!s)s=seedSample(blank());
try{photos=JSON.parse(localStorage.getItem(PK)||'{}')}catch(e){}
}
export function setS(v:State){s=v}
export let storageFailed=false;
export function markStorageFailed(){storageFailed=true;setSync('err','Não foi possível salvar no aparelho. Exporte um backup.')}
export const savePhotos=()=>{try{localStorage.setItem(PK,JSON.stringify(photos));return true}catch(e){storageFailed=true;setSync('err','Não foi possível salvar no aparelho. Exporte um backup.');return false}};
export function saveLocal(){try{localStorage.setItem(LK,JSON.stringify(s));return true}catch(e){storageFailed=true;setSync('err','Não foi possível salvar no aparelho. Exporte um backup.');return false}}
/** Salva, agenda a sincronização e redesenha. msg aparece num aviso; undoable mostra o botão Desfazer. */
export function commit(msg?:string,undoable?:boolean){s.updated=Date.now();const saved=saveLocal();scheduleFlush(700);render();if(!saved)toast('Não foi possível salvar no aparelho. Exporte um backup.');else if(msg)toast(msg,undoable)}
export function snap(){prev=JSON.stringify(s)}
export function toast(msg:string,undo?:boolean){const t=$('#toast');$('#toastMsg').textContent=msg;$('#toastUndo').hidden=!undo;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,4200)}
export function initToast(){$('#toastUndo').onclick=()=>{if(prev){s=JSON.parse(prev);prev=null;$('#toast').hidden=true;commit('Ação desfeita')}};}




