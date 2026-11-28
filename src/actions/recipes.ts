// Ações das receitas: detalhe, edição, fotos, monte sua marmita.
import { keep, render, ui } from '../app/router';
import { setHTML } from '../core/dom';
import { IC, P, ic, protIco } from '../core/icons';
import { A } from '../core/registry';
import { $, esc, money, plural, uid } from '../core/utils';
import { commit, photos, s, savePhotos, snap, toast } from '../data/store';
import { photoRemote } from '../data/sync';
import { buildCombo, comps, kindOf } from '../domain/combos';
import { fmtQ, ingLine, parseIng } from '../domain/ingredients';
import { estCost, recipeCost } from '../domain/pantry';
import { R, phys } from '../domain/stock';
import { GAL, art, galSrc } from '../ui/art';
import { setPhoto } from '../ui/photos';
import { close, open, val } from '../ui/sheet';
import { parseRecipeText } from '../domain/importer';
import { nutrition } from '../domain/nutrition';

export const recipesActions={
 recipe(id){const r=R(id);if(!r)return;const n=ui.portions[id]||r.yield;const f=n/r.yield;
  open(`<div style="margin:-20px -18px 14px">${art(r)}</div><div class="row" style="gap:6px;margin-bottom:6px"><span class="tag ptag">${protIco(r.protein,'xs')}${esc(r.protein||'Outra')}</span>${r.category?`<span class="tag">${esc(r.category)}</span>`:''}${phys(id)?`<span class="tag ok">${phys(id)} no congelador</span>`:''}</div><h2>${esc(r.name)}</h2>
  ${r.desc?`<p class="muted">${esc(r.desc)}</p>`:''}<p class="small muted" style="margin:6px 0 12px">${r.time?ic('clock')+' '+r.time+' min · ':''}${esc(r.difficulty||'')}${(()=>{const c=recipeCost(r);return c.v?' · '+money(c.v/r.yield)+' por porção'+(c.src==='compras'?' (últimas compras)':''):''})()}</p>
  <div class="stars" aria-label="Avaliação">${[1,2,3,4,5].map(i=>`<button onclick="A.rate('${id}',${i})" aria-label="${i} estrelas">${P.replace('class="i"','class="i" style="fill:'+(i<=r.rating?'currentColor':'none')+'"')+IC.star}</svg></button>`).join('')}</div>
  <div class="row between" style="margin:14px 0 6px"><h3>Ingredientes</h3><div class="stepper"><button onclick="A.portion('${id}',-1)" aria-label="Menos porções">${ic('minus')}</button><span>${n}</span><button onclick="A.portion('${id}',1)" aria-label="Mais porções">${ic('plus')}</button></div></div>
  <p class="small muted" style="margin-bottom:4px">${plural(n,'porção','porções')}${n!==r.yield?' (receita original: '+r.yield+')':''}</p>
  <div>${r.ingredients.map(i=>`<div class="ing"><span class="q">${i.q==null?'':esc(fmtQ(i.q*f,i.u))}</span><span>${esc(i.n)}</span></div>`).join('')}</div>
  <h3 style="margin:18px 0 8px">Modo de preparo</h3><ol class="steps">${r.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
  ${[['Acompanhamentos',r.sides],['Congelamento',r.freeze],['Reaquecimento',r.reheat],['Observações',r.notes]].filter(x=>x[1]).map(([t,v])=>`<h3 style="margin:16px 0 4px">${t}</h3><p>${esc(v)}</p>`).join('')}
  ${nutriHtml(r)}
  <p class="small muted" style="margin-top:12px">Validade no congelador: ${r.bestDays||60} dias${(()=>{const e=estCost(r);return e.n?` · custo pelas últimas compras: ${money(e.tot)} por receita (${e.n} de ${e.of} ingredientes com preço)`:''})()}</p>
  <div class="acts" style="margin-top:18px"><button class="btn" onclick="A.toProd('${id}',${n})">${ic('chef')} Produzir ${n}</button><button class="btn alt" onclick="A.recipeForm('${id}')">${ic('edit')} Editar</button><button class="btn ghost" onclick="A.fav('${id}',1)">${ic('heart')} ${r.fav?'Desfavoritar':'Favoritar'}</button><button class="btn ghost" onclick="A.archive('${id}')">${r.archived?'Desarquivar':'Arquivar'}</button></div>`)},
 portion(id,d){const r=R(id);ui.portions[id]=Math.max(1,(ui.portions[id]||r.yield)+d);A.recipe(id)},
 rate(id,i){const r=R(id);r.rating=r.rating===i?0:i;commit();A.recipe(id)},
 fav(id,inSheet){const r=R(id);r.fav=!r.fav;keep();commit(r.fav?'Adicionada às favoritas':'Removida das favoritas');if(inSheet)A.recipe(id)},
 archive(id){const r=R(id);snap();r.archived=!r.archived;close();commit(r.archived?'Receita arquivada · histórico preservado':'Receita restaurada',true)},
 toProd(id,n){s.prod.targets[id]=(s.prod.targets[id]||0)+n;close();ui.ck='plano';commit(`${n} porções no plano de produção`);location.hash='cozinhar'},
 importForm(){open(`<h2>Importar receita</h2><p class="muted">Cole a receita de um site, do WhatsApp ou das suas anotações. O app separa nome, rendimento, ingredientes e modo de preparo, e você revisa antes de salvar.</p>
  <textarea id="imT" style="min-height:240px;margin-top:12px" placeholder="Frango ao curry&#10;Rende 4 porções&#10;&#10;Ingredientes&#10;- 800 g de peito de frango&#10;- 1 xícara (chá) de arroz&#10;- sal a gosto&#10;&#10;Modo de preparo&#10;1. Doure o frango...&#10;2. ..."></textarea>
  <div class="acts" style="margin-top:12px"><button class="btn" onclick="A.importRead()">${ic('spark')} Ler receita</button></div>`)},
 importRead(){const x=parseRecipeText(val('imT'));if(!x.ingredients.length&&!x.steps.length)return toast('Não encontrei ingredientes nem passos nesse texto');
  ui.prefill={name:x.name,protein:x.protein,category:'',desc:'',yield:x.yield,time:x.time||'',difficulty:'Fácil',cost:'',bestDays:60,ingredients:x.ingredients,steps:x.steps,sides:'',freeze:'',reheat:'',notes:'Importada',photo:''};
  A.recipeForm('');toast(`${plural(x.ingredients.length,'ingrediente','ingredientes')} e ${plural(x.steps.length,'passo','passos')} encontrados. Revise e salve.`)},
 recipeForm(id){const pre=!id&&ui.prefill?ui.prefill:null;ui.prefill=null;const r:any=R(id)||pre||{name:'',protein:'Frango',category:'',desc:'',yield:4,time:'',difficulty:'Fácil',cost:'',bestDays:60,ingredients:[],steps:[],sides:'',freeze:'',reheat:'',notes:''};
  open(`<h2>${id?'Editar receita':'Nova receita'}</h2><label class="f" for="rN">Nome</label><input id="rN" value="${esc(r.name)}" required>
  <div class="fields"><div><label class="f" for="rP">Proteína</label><select id="rP">${['Bovina','Frango','Peixe','Suína','Ovos','Vegetariana','Outra'].map(p=>`<option ${p===r.protein?'selected':''}>${p}</option>`).join('')}</select></div><div><label class="f" for="rC">Categoria</label><input id="rC" value="${esc(r.category)}" placeholder="Ex.: Massas"></div><div><label class="f" for="rD">Dificuldade</label><select id="rD">${['Fácil','Média','Difícil'].map(p=>`<option ${p===r.difficulty?'selected':''}>${p}</option>`).join('')}</select></div></div>
  <div class="fields"><div><label class="f" for="rY">Rendimento</label><input id="rY" type="number" min="1" value="${r.yield}"></div><div><label class="f" for="rT">Tempo (min)</label><input id="rT" type="number" min="0" value="${r.time||''}"></div><div><label class="f" for="rCo">Custo manual (R$)</label><input id="rCo" type="number" step="0.01" min="0" value="${r.cost||''}"></div><div><label class="f" for="rB">Validade congelada (dias)</label><input id="rB" type="number" min="1" value="${r.bestDays||60}"></div></div>
  <label class="f" for="rDs">Descrição</label><input id="rDs" value="${esc(r.desc)}">
  <label class="f" for="rI">Ingredientes · um por linha: quantidade, unidade, ingrediente</label><textarea id="rI" placeholder="800 g frango&#10;1 kg batata&#10;2 un cebola">${esc(r.ingredients.map(ingLine).join('\n'))}</textarea>
  <label class="f" for="rS">Modo de preparo · uma etapa por linha</label><textarea id="rS">${esc(r.steps.join('\n'))}</textarea>
  <label class="f" for="rSd">Acompanhamentos</label><input id="rSd" value="${esc(r.sides)}"><label class="f" for="rF">Congelamento</label><input id="rF" value="${esc(r.freeze)}"><label class="f" for="rR">Reaquecimento</label><input id="rR" value="${esc(r.reheat)}"><label class="f" for="rNo">Observações</label><input id="rNo" value="${esc(r.notes)}">
  <label class="f">Foto do prato</label><input type="hidden" id="rPhoto" value="${id&&photos[id]?'__own':esc(r.photo||'')}">
  <div class="pgrid">${id&&photos[id]?`<button type="button" class="ptile ${'on'}" data-k="__own" onclick="A.pickPhoto('__own')"><img src="${esc(photos[id])}" alt="Sua foto"><span>Sua foto</span></button>`:''}<button type="button" class="ptile pfile" data-k="__file" onclick="A.pickPhoto('__file')" hidden><img alt="Foto escolhida"><span>Nova foto</span></button>
   ${GAL.map(([k,n])=>`<button type="button" class="ptile ${!(id&&photos[id])&&r.photo===k?'on':''}" data-k="${k}" onclick="A.pickPhoto('${k}')"><img src="${galSrc(k)}" alt="${esc(n)}"><span>${esc(n)}</span></button>`).join('')}
   <button type="button" class="ptile ill ${!(id&&photos[id])&&!r.photo?'on':''}" data-k="" onclick="A.pickPhoto('')">${art({...r,id:'__ill'+(r.id||''),photo:'',name:r.name||'nova',ingredients:r.ingredients||[]})}<span>Ilustração</span></button></div>
  <div class="row" style="margin-top:10px"><label class="btn alt sm">${ic('camera')} Tirar foto<input type="file" accept="image/*" capture="environment" hidden id="rCam" onchange="A.recPh(this)"></label><label class="btn ghost sm">${ic('ul')} Escolher do aparelho<input type="file" accept="image/*" hidden id="rPh" onchange="A.recPh(this)"></label></div>
  <div class="acts" style="margin-top:18px"><button class="btn" onclick="A.saveRecipe('${id||''}')">Salvar receita</button></div>`);
  ui.recFile=null},
 async saveRecipe(id){const name=val('rN').trim();if(!name)return toast('Dê um nome à receita');const ings=val('rI').split('\n').map(parseIng).filter(Boolean);
  const data={name,protein:val('rP'),category:val('rC'),difficulty:val('rD'),yield:Math.max(1,+val('rY')||4),time:+val('rT')||0,cost:+val('rCo')||0,bestDays:Math.max(1,+val('rB')||60),desc:val('rDs'),ingredients:ings,steps:val('rS').split('\n').map(x=>x.trim()).filter(Boolean),sides:val('rSd'),freeze:val('rF'),reheat:val('rR'),notes:val('rNo')};
  const pk=val('rPhoto'),file=pk==='__file'?ui.recFile:null;snap();let r=R(id);if(r)Object.assign(r,data);else{r={id:'r'+uid(),fav:false,rating:0,archived:false,...data};s.recipes.push(r)}
  if(pk!=='__own'&&pk!=='__file'){r.photo=pk;if(photos[r.id]){delete photos[r.id];savePhotos();photoRemote(r.id,null)}}
  if(file){r.photo='';try{await setPhoto(r.id,file)}catch(e){toast('Não foi possível usar essa foto')}}ui.recFile=null;
  close();commit(id?'Receita atualizada':'Receita criada',true)},
 delPhoto(id){delete photos[id];savePhotos();photoRemote(id,null);close();render();toast('Foto removida')},
 pickPhoto(k){const h=$('#rPhoto');if(h)h.value=k;document.querySelectorAll<HTMLInputElement>('.ptile').forEach(b=>b.classList.toggle('on',b.dataset.k===k))},
 recPh(el){const f=el.files&&el.files[0];if(!f)return;ui.recFile=f;const t=$('.ptile.pfile');if(t){t.hidden=false;t.querySelector('img').src=URL.createObjectURL(f)}A.pickPhoto('__file')},
 builder(){const rs=s.recipes.filter(r=>!r.archived);const by=k=>rs.filter(r=>comps(r)[k].ings.some(i=>kindOf(i)===k));const P=by('prot'),C=by('carb'),V=by('veg');if(!P.length||!C.length||!V.length)return toast('Cadastre receitas com proteína, carboidrato e legumes');
  const sel=(id,list,def)=>`<select id="${id}" onchange="A.bprev()">${list.map(r=>`<option value="${r.id}" ${r.id===def?'selected':''}>${esc(r.name)}</option>`).join('')}</select>`;
  open(`<h2>Monte sua marmita</h2><p class="muted">Combine a proteína de uma receita com o acompanhamento e os legumes de outras. O resultado vira uma receita nova, que você pode editar.</p>
  <label class="f" for="bP">Proteína de</label>${sel('bP',P,P[0].id)}<label class="f" for="bC">Carboidrato de</label>${sel('bC',C,(C[1]||C[0]).id)}<label class="f" for="bV">Legumes de</label>${sel('bV',V,(V[2]||V[0]).id)}
  <div id="bPrev" style="margin-top:16px"></div><div class="acts" style="margin-top:14px"><button class="btn" onclick="A.buildGo()">${ic('plus')} Criar receita</button></div>`);A.bprev()},
 bprev(){const c=buildCombo(val('bP'),val('bC'),val('bV'));const e=$('#bPrev');if(!e||!c)return;const fake={id:'tmp'+c.name,...c};const ec=estCost(fake);
  setHTML(e,`<div class="row" style="align-items:flex-start;gap:14px"><div style="width:120px">${art(fake)}</div><div class="grow"><b>${esc(c.name)}</b><div class="small muted">${c.ingredients.length} ingredientes · ${c.steps.length} etapas · rende 4${ec.n?' · ≈ '+money(ec.tot/4)+'/porção':''}</div></div></div>
  <details style="margin-top:8px"><summary>Ingredientes</summary>${c.ingredients.map(i=>`<div class="ing"><span class="q">${i.q==null?'':esc(fmtQ(i.q,i.u))}</span><span>${esc(i.n)}</span></div>`).join('')}</details>`)},
 buildGo(){const c=buildCombo(val('bP'),val('bC'),val('bV'));if(!c)return;snap();const r:any={id:'r'+uid(),fav:false,rating:0,archived:false,...c};s.recipes.push(r);commit('Receita criada',true);A.recipe(r.id)},
};

/** Bloco de nutrição estimada para o detalhe da receita. */
export function nutriHtml(r){const x=nutrition(r);if(!x.n)return'';
  return`<div class="nutri"><div><b>${x.kcal}</b><span>kcal</span></div><div><b>${x.prot} g</b><span>proteína</span></div><div><b>${String(x.fib).replace('.',',')} g</b><span>fibra</span></div></div>
  <p class="note">Por porção, estimado pela tabela TACO com ${x.n} de ${x.of} ingredientes${x.reliable?'':' (estimativa parcial: há ingredientes sem dado ou sem quantidade)'}. Valores informativos, não substituem orientação profissional.</p>`}
