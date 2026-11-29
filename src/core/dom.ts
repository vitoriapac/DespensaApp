// setHTML seguro e delegação de eventos (data-onclick etc.) sem eval, compatível com CSP rígida.
import { A } from './registry';


export const fixAttrs=h=>h.replace(/ style="/g,' data-st="').replace(/ on(click|change|input|keydown|submit)="/g,' data-on$1="');
export function setHTML(el,h){el.innerHTML=fixAttrs(h);el.querySelectorAll('[data-st]').forEach(e=>{e.style.cssText=e.getAttribute('data-st')});
  // Teclado numérico no celular em todos os campos de número.
  el.querySelectorAll('input[type=number]:not([inputmode])').forEach(e=>{e.setAttribute('inputmode',e.getAttribute('step')&&e.getAttribute('step')!=='1'||!e.getAttribute('min')||e.getAttribute('min')==='0'?'decimal':'numeric')})}
export function runH(code,el,ev){for(let st of code.split(';')){st=st.trim();if(!st)continue;
  const k=st.match(/^if\(event\.key==='(\w+)'\)(.*)$/);if(k){if(ev.key!==k[1])return;st=k[2].trim()}
  if(st==='event.stopPropagation()')continue;if(st==='event.preventDefault()'){ev.preventDefault();continue}
  const m=st.match(/^A\.(\w+)\((.*)\)$/);if(!m||!window.A||!A[m[1]]){console.warn('handler',st);continue}
  const args=m[2].trim()?m[2].match(/'(?:[^'\\]|\\.)*'|[^,]+/g).map(a=>{a=a.trim();if(a[0]==="'")return a.slice(1,-1).replace(/\\'/g,"'");if(a==='this.value')return el.value;if(a==='this.checked')return el.checked;if(a==='this')return el;if(a==='true')return true;if(a==='false')return false;return Number(a)}):[];
  A[m[1]](...args)}}
['click','change','input','keydown','submit'].forEach(tp=>document.addEventListener(tp,ev=>{const tg=ev.target as Element;const el=tg.closest&&tg.closest('[data-on'+tp+']');if(!el)return;if(tp==='submit')ev.preventDefault();runH(el.getAttribute('data-on'+tp),el,ev)}));
