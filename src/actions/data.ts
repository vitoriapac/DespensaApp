// Ações de dados: backup, versões, sincronização.
import { saveFile, stamp } from '../core/files';
import { ic } from '../core/icons';

import { esc, plural, uid } from '../core/utils';
import { importText } from '../data/backup';
import { SEED, blank, fix, mkRecipe } from '../data/seed';
import { commit, photos, s, setS, snap, toast } from '../data/store';
import { VK, adapter, flush, keepVersion } from '../data/sync';
import { ask, open, val } from '../ui/sheet';

export const dataActions={
 async exportData(){let savedPhotos:Record<string,string>={};
  try{for(const [id,src] of Object.entries(photos)){if(src.startsWith('data:'))savedPhotos[id]=src;else{const response=await fetch(src);if(!response.ok)throw new Error('photo');const blob=await response.blob();savedPhotos[id]=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob)})}}}
  catch(e){return toast('Não foi possível incluir todas as fotos. Conecte-se e tente exportar novamente.')}
  const txt=JSON.stringify({...s,photos:savedPhotos,app:'despensa',exported:new Date().toISOString()},null,1);const name='despensa-backup-'+stamp()+'.json';
  try{await saveFile(name,txt);toast('Backup salvo');return}catch(e){if(e&&e.code==='declined')return}
  open(`<h2>Exportar backup</h2><p class="muted">Copie o texto abaixo e guarde em um arquivo ou nas suas notas.</p><textarea id="bk" style="min-height:260px" readonly>${esc(txt)}</textarea><div class="acts" style="margin-top:12px"><button class="btn" onclick="A.copyBk()">${ic('copy')} Copiar</button></div>`)},
 importFile(el){const f=el.files[0];if(!f)return;f.text().then(t=>importText(t));el.value=''},
 importMerge(el){const f=el.files[0];if(!f)return;f.text().then(t=>importText(t,'merge'));el.value=''},
 restoreVersion(i){let a=[];try{a=JSON.parse(localStorage.getItem(VK)||'[]')}catch(e){}const v=a[i];if(!v)return;ask('Restaurar esta versão?',esc(v.label)+' · '+new Date(v.at).toLocaleString('pt-BR'),'Restaurar',()=>{keepVersion('Antes de restaurar versão');snap();setS(fix(JSON.parse(v.json)));commit('Versão restaurada',true)})},
 syncNow(){if(!adapter)return toast('Sincronização desligada');flush();toast('Sincronizando…')},
 pasteForm(){open(`<h2>Colar backup</h2><p class="muted">Cole o conteúdo de um backup do Despensa (também aceita o formato da versão anterior).</p><textarea id="pb" style="min-height:220px"></textarea><div class="acts" style="margin-top:12px"><button class="btn" onclick="A.importPaste()">Importar</button></div>`)},
 importPaste(){importText(val('pb'))},
 restoreSeed(){snap();let n=0;SEED.forEach((o,i)=>{const r=mkRecipe(o,i);if(!s.recipes.some(x=>x.name===r.name)){r.id='r'+uid();s.recipes.push(r);n++}});commit(n?plural(n,'receita restaurada','receitas restauradas'):'As receitas iniciais já estão na biblioteca',!!n)},
 wipe(){keepVersion('Antes de apagar tudo');ask('Apagar todos os dados?','Receitas, estoque, agenda, compras e histórico serão apagados deste app em todos os aparelhos. Exporte um backup antes se quiser guardar.','Apagar tudo',()=>{snap();const b=blank();b.updated=Date.now();setS(b);commit('Dados apagados',true)},true)},
 copyBk(){try{navigator.clipboard.writeText(val('bk')).then(()=>toast('Backup copiado'),()=>toast('Selecione o texto e copie'))}catch(e){toast('Selecione o texto e copie')}},
};

