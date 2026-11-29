// Ações das compras e do modo mercado.
import { keep, ui } from '../app/router';
import { ic } from '../core/icons';
import { buzz } from '../ui/effects';

import { $, esc, plural, today, uid } from '../core/utils';
import { commit, s, snap, toast } from '../data/store';
import { CATS, catOf, parseIng } from '../domain/ingredients';
import { addPantry, recordPrice } from '../domain/pantry';
import { close, open, val } from '../ui/sheet';
import { listText, marketHtml } from '../views/shopping';

export const shoppingActions={
 shopCk(id,v){const i=s.shopping.items.find(x=>x.id===id);i.done=v;if(v)buzz();keep();commit()},
 addItem(){const t=val('newItem').trim();if(!t)return;const p=parseIng(t);s.shopping.items.push({id:uid(),name:p.n,q:p.q,u:p.u,cat:catOf(p.n),done:false,have:false,price:0,src:'manual'});commit('Item adicionado');setTimeout(()=>$('#newItem')?.focus(),30)},
 itemForm(id){const i=s.shopping.items.find(x=>x.id===id);const uq=i.q==null?'':(i.u==='g'&&i.q>=1000?i.q/1000:i.u==='ml'&&i.q>=1000?i.q/1000:Math.round(i.q*100)/100);const uu=i.u==='g'&&i.q>=1000?'kg':i.u==='ml'&&i.q>=1000?'l':i.u;
  open(`<h2>${esc(i.name)}</h2><label class="f" for="iN">Nome</label><input id="iN" value="${esc(i.name)}"><div class="fields"><div><label class="f" for="iQ">Quantidade</label><input id="iQ" type="number" step="any" min="0" value="${uq}"></div><div><label class="f" for="iU">Unidade</label><select id="iU">${['g','kg','ml','l','un','colher','colher-chá','xícara','dente','maço','lata','pacote'].map(u=>`<option ${u===uu?'selected':''}>${u}</option>`).join('')}</select></div><div><label class="f" for="iP">Preço (R$)</label><input id="iP" type="number" step="0.01" min="0" value="${i.price||''}"></div></div>
  <label class="f" for="iC">Categoria</label><select id="iC">${CATS.map(c=>`<option ${c===i.cat?'selected':''}>${c}</option>`).join('')}</select>
  <label class="row" style="margin-top:14px"><input type="checkbox" id="iH" ${i.have?'checked':''}> Já tenho em casa (não comprar)</label>
  <div class="acts" style="margin-top:16px"><button class="btn" onclick="A.saveItem('${id}')">Salvar</button><button class="btn ghost" onclick="A.delItem('${id}')">${ic('trash')} Remover</button></div>`)},
 saveItem(id){const i=s.shopping.items.find(x=>x.id===id);let q=val('iQ')===''?null:+val('iQ'),u=val('iU');if(q!=null){if(u==='kg'){q*=1000;u='g'}if(u==='l'){q*=1000;u='ml'}}
  Object.assign(i,{name:val('iN')||i.name,q,u,price:+val('iP')||0,cat:val('iC'),have:$('#iH').checked});close();commit('Item atualizado')},
 delItem(id){snap();s.shopping.items=s.shopping.items.filter(x=>x.id!==id);close();commit('Item removido',true)},
 copyList(){const txt=listText();const fb=()=>open(`<h2>Copiar lista</h2><textarea style="min-height:280px" readonly>${esc(txt)}</textarea>`);try{navigator.clipboard.writeText(txt).then(()=>toast('Lista copiada. Cole no WhatsApp ou nas notas.'),fb)}catch(e){fb()}},
 finishShop(){const it=s.shopping.items;const b=it.filter(i=>i.done&&!i.have);open(`<h2>Concluir compras</h2><p class="muted">${plural(b.length,'item comprado','itens comprados')} de ${it.filter(i=>!i.have).length}. A lista vai para o histórico e uma nova começa vazia.</p>
  <label class="row" style="margin:16px 0 6px"><input type="checkbox" id="fsP" checked> Guardar os itens comprados em Ingredientes em casa</label><p class="note">Os preços informados entram no histórico de preços e passam a estimar o custo das receitas.</p><div class="acts" style="margin-top:16px"><button class="btn" onclick="A.finishShopGo()">${ic('check')} Concluir</button></div>`)},
 finishShopGo(){const it=s.shopping.items;const kp=$('#fsP').checked;snap();let n=0,pr=0;
  it.forEach(i=>{if(!i.done||i.have)return;if(i.price&&i.q){recordPrice(i.name,i.q,i.u,i.price);pr++}if(kp){addPantry(i.name,i.q,i.u,i.cat,'');n++}});
  s.shopHist.push({date:today(),count:it.length,total:it.filter(i=>!i.have).reduce((a,i)=>a+(+i.price||0),0)});if(s.shopHist.length>24)s.shopHist.shift();s.shopping={items:[],created:''};close();
  commit('Compras concluídas'+(n?' · '+n+' itens em casa':'')+(pr?' · '+pr+' preços salvos':''),true)},
 market(){ui.mkHide=false;open(marketHtml(),'full')},
 mk(id){const i=s.shopping.items.find(x=>x.id===id);if(!i)return;i.done=!i.done;commit();open(marketHtml(),'full')},
 mkHide(){ui.mkHide=!ui.mkHide;open(marketHtml(),'full')},
};
