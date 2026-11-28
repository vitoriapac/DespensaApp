// Ações do congelador: lotes, baixas, descarte, etiquetas.
import { keep, render, ui } from '../app/router';
import { saveFile } from '../core/files';
import { ic } from '../core/icons';

import { $, add, esc, fd, plural, today, uid } from '../core/utils';
import { commit, photos, s, snap, toast } from '../data/store';
import { R, free, log, rname } from '../domain/stock';
import { lblPreview, makeLabels } from '../ui/labels';
import { setPhoto } from '../ui/photos';
import { close, open, recipeOptions, val } from '../ui/sheet';

export const freezerActions={
 lotForm(id){ui.lotFile=null;const l=s.lots.find(x=>x.id===id)||{rid:s.recipes[0]?.id,qty:4,produced:4,made:today(),frozen:today(),best:'',loc:'',weight:'',notes:''};const r=R(l.rid);
  const best=l.best||add(l.made,r?.bestDays||60);
  open(`<h2>${id?'Editar lote':'Registrar lote'}</h2><label class="f" for="lR">Receita</label><select id="lR" ${id?'disabled':''} onchange="A.lotBest()">${recipeOptions(l.rid)}</select>
  <div class="fields"><div><label class="f" for="lQ">${id?'Restantes':'Quantidade'}</label><input type="number" min="0" id="lQ" value="${l.qty}"></div><div><label class="f" for="lW">Peso da porção (g)</label><input type="number" min="0" id="lW" value="${l.weight||''}"></div></div>
  <div class="fields"><div><label class="f" for="lM">Preparo</label><input type="date" id="lM" value="${l.made}" onchange="A.lotBest()"></div><div><label class="f" for="lF">Congelamento</label><input type="date" id="lF" value="${l.frozen||l.made}"></div><div><label class="f" for="lB">Consumir até</label><input type="date" id="lB" value="${best}"></div></div>
  <label class="f" for="lL">Local no congelador</label><input id="lL" value="${esc(l.loc)}" placeholder="Ex.: gaveta 2">
  <label class="f">Foto do lote (opcional)</label><div class="row"><label class="btn alt sm">${ic('camera')} Tirar foto<input type="file" accept="image/*" capture="environment" hidden id="lCam" onchange="A.lotPh(this)"></label><label class="btn ghost sm">${ic('ul')} Escolher do aparelho<input type="file" accept="image/*" hidden id="lPh" onchange="A.lotPh(this)"></label><span class="small muted" id="lPhN">${id&&photos['lot_'+id]?'Lote com foto':''}</span></div><label class="f" for="lN">Observações</label><input id="lN" value="${esc(l.notes)}">
  <div class="acts" style="margin-top:16px"><button class="btn" onclick="A.saveLot('${id||''}')">${id?'Salvar':'Adicionar ao estoque'}</button>${id?`<button class="btn ghost" onclick="A.labelsForm('${id}')">${ic('tag')} Etiqueta</button><button class="btn ghost" onclick="A.discardForm('${id}')">${ic('trash')} Descartar unidades</button>`:''}</div>`)},
 lotBest(){const r=R(val('lR'));const m=val('lM');if(r&&m)$('#lB').value=add(m,r.bestDays||60)},
 saveLot(id){const qty=Math.max(0,Math.floor(+val('lQ')||0));snap();
  if(id){const l=s.lots.find(x=>x.id===id);const minQ=l.qty-Math.max(0,free(l.rid));if(qty<minQ){toast('Há reservas para estas unidades. Cancele reservas antes.');return}
   if(qty!==l.qty)log('adjust',l.rid,l.id,qty-l.qty,'Correção');Object.assign(l,{qty,produced:Math.max(l.produced,qty),made:val('lM'),frozen:val('lF'),best:val('lB'),loc:val('lL'),weight:+val('lW')||0,notes:val('lN')});const pf=ui.lotFile;ui.lotFile=null;close();if(pf)setPhoto('lot_'+l.id,pf).then(()=>{keep();render()}).catch(()=>toast('Não foi possível usar essa foto'));commit('Lote atualizado',true);return}
  if(!qty)return toast('Informe a quantidade');const rid=val('lR');const l={id:uid(),rid,rname:rname(rid),qty,produced:qty,made:val('lM'),frozen:val('lF'),best:val('lB'),loc:val('lL'),weight:+val('lW')||0,notes:val('lN')};const pf=ui.lotFile;ui.lotFile=null;if(pf)setPhoto('lot_'+l.id,pf).then(()=>{keep();render()}).catch(()=>toast('Não foi possível usar essa foto'));
  s.lots.push(l);log('produce',rid,l.id,qty);close();commit(plural(qty,'marmita adicionada','marmitas adicionadas'),true)},
 lotUp(id){const l=s.lots.find(x=>x.id===id);snap();l.qty++;l.produced=Math.max(l.produced,l.qty);log('adjust',l.rid,l.id,1,'Correção');keep();commit('+1 unidade',true)},
 lotDown(id){const l=s.lots.find(x=>x.id===id);const can=free(l.rid)>0;
  open(`<h2>Dar baixa em 1 unidade</h2><p class="muted" style="margin-bottom:14px">${esc(rname(l.rid,l.rname))}${can?'':' · todas as unidades desta receita estão reservadas. Cancele uma reserva na agenda ou confirme o consumo por lá.'}</p>
  <div class="stack"><button class="btn" ${can?'':'disabled'} onclick="A.down('${id}','consume')">${ic('check')} Comi (fora da agenda)</button><button class="btn warn" ${can?'':'disabled'} onclick="A.down('${id}','discard')">${ic('trash')} Descartei</button><button class="btn ghost" ${can?'':'disabled'} onclick="A.down('${id}','adjust')">Correção de contagem</button></div>`)},
 down(id,type){const l=s.lots.find(x=>x.id===id);if(l.qty<=0||free(l.rid)<=0)return;snap();l.qty--;log(type,l.rid,l.id,-1,type==='consume'?'Avulso':type==='discard'?'Descarte':'Correção');close();keep();commit({consume:'Consumo registrado',discard:'Descarte registrado',adjust:'Contagem corrigida'}[type],true)},
 discardForm(id){const l=s.lots.find(x=>x.id===id);const mx=Math.min(l.qty,Math.max(0,free(l.rid)));open(`<h2>Descartar unidades</h2><p class="muted">${esc(rname(l.rid,l.rname))} · até ${mx} sem reserva</p><label class="f" for="dQ">Quantidade</label><input type="number" id="dQ" min="1" max="${mx}" value="${Math.min(1,mx)}"><label class="f" for="dN">Motivo</label><input id="dN" placeholder="Ex.: queimadura de congelador"><div class="acts" style="margin-top:16px"><button class="btn warn" ${mx?'':'disabled'} onclick="A.discard('${id}',${mx})">Descartar</button></div>`)},
 discard(id,mx){const n=Math.min(mx,Math.max(0,Math.floor(+val('dQ')||0)));if(!n)return;const l=s.lots.find(x=>x.id===id);snap();l.qty-=n;log('discard',l.rid,l.id,-n,val('dN')||'Descarte');close();commit(plural(n,'unidade descartada','unidades descartadas'),true)},
 lotPh(el){const f=el.files&&el.files[0];if(!f)return;ui.lotFile=f;const e=$('#lPhN');if(e)e.textContent='Foto pronta: '+f.name},
 labelsForm(ids,title){const lots=s.lots.filter(l=>l.qty>0).sort((a,b)=>a.best.localeCompare(b.best));if(!lots.length)return toast('Nenhum lote no congelador');const sel=ids?String(ids).split(','):lots.map(l=>l.id);const first=lots.find(l=>sel.includes(l.id))||lots[0];
  open(`<h2>${title?esc(title)+' Etiquetas':'Etiquetas'}</h2><p class="muted" style="margin-bottom:12px">PDF em folha A4 com 14 etiquetas de 99 × 38 mm (2 colunas). Serve para papel adesivo ou para imprimir e recortar.</p>${lblPreview(first)}
  <div class="list" style="margin-top:12px">${lots.map(l=>`<label class="li"><input type="checkbox" class="lbk" value="${l.id}" ${sel.includes(l.id)?'checked':''}><div class="t"><b>${esc(rname(l.rid,l.rname))}</b><span class="small muted">${l.qty} un. · até ${esc(fd(l.best))}</span></div></label>`).join('')}</div>
  <label class="row" style="margin-top:12px"><input type="checkbox" id="lbU" checked> Uma etiqueta por marmita</label><div class="acts" style="margin-top:14px"><button class="btn" onclick="A.labels()">${ic('dl')} Gerar PDF</button></div><p class="note" id="lbMsg" style="margin-top:8px"></p>`)},
 async labels(){const ids=[...document.querySelectorAll<HTMLInputElement>('.lbk:checked')].map(x=>x.value);const lots=s.lots.filter(l=>ids.includes(l.id));const msg=x=>{const e=$('#lbMsg');if(e)e.textContent=x};if(!lots.length)return msg('Escolha pelo menos um lote.');
  const per=$('#lbU').checked;msg('Gerando o PDF…');
  try{const blob=await makeLabels(lots,per);await saveFile('etiquetas-despensa-'+today()+'.pdf',blob);msg('PDF salvo. Imprima em tamanho real (100%).')}
  catch(e){msg(e&&e.code==='unavailable'?'O download não está disponível nesta visualização. Abra o app pelo link no navegador.':e&&e.code==='declined'?'Download cancelado.':e&&e.code==='host_unavailable'?'Este app não consegue salvar arquivos aqui. Abra pelo navegador ou pelo computador.':'Não foi possível gerar o PDF agora. Verifique a conexão e tente de novo.')}},
};
