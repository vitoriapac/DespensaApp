// Etiquetas em PDF (pdf-lib, carregado sob demanda).
import { esc, pd } from '../core/utils';
import { R, rname } from '../domain/stock';
import { parts } from './art';

/* labels (PDF) */
export function loadScript(src){return new Promise((res,rej)=>{const x=document.createElement('script');x.src=src;x.onload=res;x.onerror=rej;document.head.appendChild(x)})}
export async function getPdf(){if(window.PDFLib)return window.PDFLib;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js')}catch(e){await loadScript('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js')}return window.PDFLib}
export const pdfTxt=x=>String(x||'').replace(/[–—]/g,'-').replace(/[^\x20-\x7E\xA0-\xFF]/g,'');
export const hexRgb=(L,h)=>{const n=parseInt(h.slice(1),16);return L.rgb((n>>16&255)/255,(n>>8&255)/255,(n&255)/255)};
export async function makeLabels(lots,perUnit){const L=await getPdf();const doc=await L.PDFDocument.create();const F=await doc.embedFont(L.StandardFonts.Helvetica),B=await doc.embedFont(L.StandardFonts.HelveticaBold);
  const mm=2.8346,W=99.1*mm,H=38.1*mm,ML=4.65*mm,MT=15.15*mm,GX=2.54*mm,PH=841.89;let page=null,n=0;const items=[];lots.forEach(l=>{for(let i=0;i<(perUnit?Math.max(1,l.qty):1);i++)items.push(l)});
  const wrap=(x,f,sz,w)=>{const out=[];let cur='';x.split(' ').forEach(wd=>{const tr=cur?cur+' '+wd:wd;if(f.widthOfTextAtSize(tr,sz)>w&&cur){out.push(cur);cur=wd}else cur=tr});if(cur)out.push(cur);return out};
  const dbr=k=>k?pd(k).toLocaleDateString('pt-BR'):'-';const ink=L.rgb(.12,.2,.16),mut=L.rgb(.33,.38,.35);
  for(const l of items){if(n%14===0)page=doc.addPage([595.28,PH]);const c=n%2,rw=Math.floor(n%14/2);const x=ML+c*(W+GX),y=PH-MT-(rw+1)*H;const r=R(l.rid);
   page.drawRectangle({x:x+2,y:y+2,width:W-4,height:H-4,borderColor:L.rgb(.82,.82,.8),borderWidth:.6});
   page.drawRectangle({x:x+2,y:y+2,width:7,height:H-4,color:hexRgb(L,parts(r||{ingredients:[],name:'',protein:''}).p[0])});
   let ty=y+H-19;const tx=x+17,tw=W-28;
   wrap(pdfTxt(rname(l.rid,l.rname)),B,11.5,tw).slice(0,2).forEach(ln=>{page.drawText(ln,{x:tx,y:ty,size:11.5,font:B,color:ink});ty-=13.5});ty-=1;
   const a='Preparo '+dbr(l.made)+'    Consumir até ';page.drawText(pdfTxt(a),{x:tx,y:ty,size:8.5,font:F,color:mut});page.drawText(dbr(l.best),{x:tx+F.widthOfTextAtSize(pdfTxt(a),8.5),y:ty,size:8.5,font:B,color:L.rgb(.62,.32,.12)});ty-=11.5;
   const ex=[l.weight?l.weight+' g':'',l.loc].filter(Boolean).join(' · ');if(ex){page.drawText(pdfTxt(ex),{x:tx,y:ty,size:8.5,font:F,color:mut});ty-=11}
   if(r&&r.reheat)wrap(pdfTxt('Reaquecer: '+r.reheat),F,7.5,tw).forEach(ln=>{if(ty<y+7)return;page.drawText(ln,{x:tx,y:ty,size:7.5,font:F,color:mut});ty-=9.5});
   n++}
  return new Blob([await doc.save()],{type:'application/pdf'})}
export function lblPreview(l){const r=R(l.rid);return`<div class="lbl" style="--c:${parts(r||{ingredients:[],name:'',protein:''}).p[0]}"><b>${esc(rname(l.rid,l.rname))}</b>Preparo ${esc(pd(l.made).toLocaleDateString('pt-BR'))} · Consumir até <b style="display:inline;font-size:13px;color:#9e521f">${esc(pd(l.best).toLocaleDateString('pt-BR'))}</b>${l.loc||l.weight?`<br>${esc([l.weight?l.weight+' g':'',l.loc].filter(Boolean).join(' · '))}`:''}${r&&r.reheat?`<br><span style="color:#5c6c60">Reaquecer: ${esc(r.reheat)}</span>`:''}</div>`}
