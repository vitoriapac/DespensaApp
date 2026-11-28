// Ações de ingredientes em casa.
import { ic } from '../core/icons';

import { $, esc, fd, today } from '../core/utils';
import { commit, s, snap } from '../data/store';
import { CATS, catOf, parseIng } from '../domain/ingredients';
import { addPantry } from '../domain/pantry';
import { close, open, val } from '../ui/sheet';

export const pantryActions={
 addPantry(){const x=val('pnI').trim();if(!x)return;const p=parseIng(x);snap();addPantry(p.n,p.q,p.u,catOf(p.n),val('pnE'));commit('Ingrediente adicionado',true);setTimeout(()=>$('#pnI')?.focus(),30)},
 pantryForm(id){const p=s.pantry.find(x=>x.id===id);const kg=p.u==='g'&&p.q>=1000,lt=p.u==='ml'&&p.q>=1000;
  open(`<h2>${esc(p.name)}</h2><label class="f" for="pfN">Nome</label><input id="pfN" value="${esc(p.name)}"><div class="fields"><div><label class="f" for="pfQ">Quantidade</label><input id="pfQ" type="number" step="any" min="0" value="${p.q==null?'':kg||lt?p.q/1000:Math.round(p.q*100)/100}"></div><div><label class="f" for="pfU">Unidade</label><select id="pfU">${['g','kg','ml','l','un','colher','colher-chá','xícara','dente','maço','lata','pacote'].map(u=>`<option ${u===(kg?'kg':lt?'l':p.u)?'selected':''}>${u}</option>`).join('')}</select></div><div><label class="f" for="pfE">Validade</label><input id="pfE" type="date" value="${p.exp||''}"></div></div>
  <label class="f" for="pfC">Categoria</label><select id="pfC">${CATS.map(c=>`<option ${c===p.cat?'selected':''}>${c}</option>`).join('')}</select><p class="note" style="margin-top:8px">Comprado em ${esc(fd(p.bought||today(),{day:'numeric',month:'long'}))}</p>
  <div class="acts" style="margin-top:16px"><button class="btn" onclick="A.savePantry('${id}')">Salvar</button><button class="btn ghost" onclick="A.delPantry('${id}')">${ic('trash')} Usei tudo / remover</button></div>`)},
 savePantry(id){const p=s.pantry.find(x=>x.id===id);let q=val('pfQ')===''?null:+val('pfQ'),u=val('pfU');if(q!=null){if(u==='kg'){q*=1000;u='g'}if(u==='l'){q*=1000;u='ml'}}snap();Object.assign(p,{name:val('pfN')||p.name,q,u,exp:val('pfE'),cat:val('pfC')});close();commit('Ingrediente atualizado',true)},
 delPantry(id){snap();s.pantry=s.pantry.filter(x=>x.id!==id);close();commit('Ingrediente removido',true)},
};
