// Utilidades: datas no fuso local (AAAA-MM-DD), texto, dinheiro, ids.

/* ---------- helpers ---------- */
/** Atalho para querySelector. Retorna any porque os elementos variam (input, select, div...). */
export const $=(q:string):any=>document.querySelector(q);
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export const pad=n=>String(n).padStart(2,'0');
export const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const pd=k=>{const[a,b,c]=String(k).split('-').map(Number);return new Date(a,b-1,c)};
export const today=()=>dk(new Date());
export const add=(k,n)=>{const d=pd(k);d.setDate(d.getDate()+n);return dk(d)};
/** Diferença em dias entre duas datas AAAA-MM-DD (b - a), no fuso local. */
export const diff=(a:string,b:string)=>Math.round((pd(b).getTime()-pd(a).getTime())/864e5);
export const fd=(k:string,o?:Intl.DateTimeFormatOptions)=>pd(k).toLocaleDateString('pt-BR',o||{day:'numeric',month:'short'}).replace('.','');
export const fdw=k=>fd(k,{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'');
export const wd=k=>pd(k).getDay();
export const wdn=k=>pd(k).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','');
export const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
export const norm=t=>String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
export const money=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const plural=(n,a,b)=>n+' '+(n===1?a:b);
