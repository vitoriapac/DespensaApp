// Tema claro/escuro/automático.
import { setHTML } from '../core/dom';
import { ic } from '../core/icons';
import { $ } from '../core/utils';

export const TK='despensa-theme',HOST_THEME=document.documentElement.getAttribute('data-theme');
export const themePref=()=>{try{return localStorage.getItem(TK)||''}catch(e){return''}};
export function applyTheme(){const x=themePref();if(x)document.documentElement.setAttribute('data-theme',x);else if(HOST_THEME)document.documentElement.setAttribute('data-theme',HOST_THEME);else document.documentElement.removeAttribute('data-theme');
  const ico=x==='dark'?'moon':x==='light'?'sun':'half';['#thBtn','#thBtn2'].forEach(q=>{const e=$(q);if(e)setHTML(e,ic(ico)+(q==='#thBtn2'?'<span>Tema: '+({dark:'escuro',light:'claro'}[x]||'automático')+'</span>':''))})}
