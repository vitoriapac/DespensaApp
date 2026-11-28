// Ilustração da marmita, galeria de fotos e foto de receita/lote.
import { esc, norm } from '../core/utils';
import { photos } from '../data/store';
import { R } from '../domain/stock';

/* ---------- marmita illustration ---------- */
export function rng(seed){let x=0;for(const c of String(seed))x=(x*31+c.charCodeAt(0))%2147483647;x=x||7;return()=>(x=x*16807%2147483647)/2147483647}
export const PROT={Bovina:['#7b3f2a','#9a5539','#efd9c9'],Frango:['#d4954e','#e6b77b','#f3e2c4'],Peixe:['#efe2c9','#d9c4a1','#dbe6e7'],Suína:['#b3613c','#cc7c52','#f1dccd'],Vegetariana:['#8a9a4a','#a7b65f','#e3ead2'],Ovos:['#f2c94c','#f7e08a','#f5ecd2']};
export function parts(r){const t=norm(r.ingredients.map(i=>i.n).join(' ')+' '+r.name);
  let carb=['#f4eddc','#e2d6b9'];if(t.includes('curcuma'))carb=['#ecc044','#d9a521'];else if(t.includes('arboreo')||t.includes('risoto'))carb=['#eedfb4','#d8c58e'];else if(t.includes('macarrao')||t.includes('massa'))carb=['#e9b94f','#c9452f'];else if(t.includes('batata-doce'))carb=['#ec8f40','#d9772d'];else if(t.includes('lentilha'))carb=['#e7dcc2','#8a6a43'];else if(t.includes('batata'))carb=['#e5bd62','#cf9f3e'];
  const V=[['brocolis','#4f7f3a'],['vagem','#6a9a46'],['abobrinha','#97b85c'],['cenoura','#e07b2f'],['couve-flor','#eee5cc'],['ervilha','#79b043'],['pimentao','#c9412f'],['espinafre','#3e6b33'],['abobora','#e59a3a']];
  const veg=V.filter(v=>t.includes(v[0])).map(v=>v[1]);if(!veg.length)veg.push('#6a9a46');
  return{p:PROT[r.protein]||['#9a7b4f','#b8996b','#ece2d2'],carb,veg}}
export const GAL=[['estrogonofe','Estrogonofe'],['parmegiana','Parmegiana'],['risoto','Risoto com contrafilé'],['suino-laranja','Suíno ao molho de laranja'],['merluza','Merluza com purê'],['curry','Frango ao curry'],['carne-polenta','Carne desfiada com polenta'],['frango-legumes','Frango xadrez'],['almondegas','Almôndegas com cuscuz'],['bife-acebolado','Bife acebolado'],['linguica-feijao','Linguiça com feijão'],['empanado','Filé empanado'],['frango-pure','Frango grelhado com purê'],['carne-moida-ovo','Carne moída com ovo']];
export const galSrc=k=>'fotos/'+k+'.jpg';
export const photoSrc=r=>r?(photos[r.id]||(r.photo&&GAL.some(g=>g[0]===r.photo)?galSrc(r.photo):'')):'';
export function defPhoto(name){const n=norm(name);return n.includes('estrogonofe')?'estrogonofe':n.includes('parmegiana')?'parmegiana':n.includes('risoto')?'risoto':n.includes('suino')&&n.includes('laranja')?'suino-laranja':n.includes('merluza')?'merluza':n.includes('curry')?'curry':''}
export const lotArt=l=>photos['lot_'+l.id]?`<div class="art"><img src="${esc(photos['lot_'+l.id])}" alt=""></div>`:art(R(l.rid));
export function art(r,cls=''){if(!r)return'<div class="art"></div>';const ps=photoSrc(r);if(ps)return`<div class="art ${cls}"><img src="${esc(ps)}" alt=""></div>`;
  const q=parts(r),rnd=rng(r.id+r.name);let g='';
  // protein compartment pieces
  for(let i=0;i<7;i++){const w=18+rnd()*16,h=12+rnd()*10,x=34+rnd()*(76-w),y=32+rnd()*(86-h);g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${i%2?q.p[0]:q.p[1]}" transform="rotate(${(rnd()*50-25).toFixed(0)} ${(x+w/2).toFixed(0)} ${(y+h/2).toFixed(0)})"/>`}
  let c='';for(let i=0;i<26;i++){const cx=(131+rnd()*34).toFixed(1),cy=(33+rnd()*31).toFixed(1);c+=`<ellipse cx="${cx}" cy="${cy}" rx="2.6" ry="1.5" fill="${i%3?'#fffaf0':q.carb[1]}" opacity=".85" transform="rotate(${(rnd()*180).toFixed(0)} ${cx} ${cy})"/>`}
  let v='';for(let i=0;i<9;i++)v+=`<circle cx="${(134+rnd()*28).toFixed(1)}" cy="${(89+rnd()*24).toFixed(1)}" r="${(5+rnd()*4).toFixed(1)}" fill="${q.veg[i%q.veg.length]}"/>`;
  return`<div class="art ${cls}"><svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="150" fill="${q.p[2]}"/><circle cx="182" cy="14" r="46" fill="#fff" opacity=".25"/><ellipse cx="102" cy="138" rx="86" ry="9" fill="#000" opacity=".08"/>
<rect x="18" y="16" width="164" height="118" rx="20" fill="#fbfaf6" stroke="#d6d0c2" stroke-width="2"/>
<rect x="28" y="26" width="88" height="98" rx="13" fill="${q.p[2]}" opacity=".9"/>${g}
<rect x="124" y="26" width="48" height="45" rx="11" fill="${q.carb[0]}"/>${c}
<rect x="124" y="78" width="48" height="46" rx="11" fill="#e4ecd7"/>${v}
<path d="M28 40a14 14 0 0 1 14-14h40" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/></svg></div>`}
