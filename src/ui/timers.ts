// Timers do cronograma com aviso sonoro.
import { setHTML } from '../core/dom';
import { ic } from '../core/icons';

import { $, esc, pad, uid } from '../core/utils';
import { toast } from '../data/store';
import { schedule } from '../domain/schedule';
import { R } from '../domain/stock';

/* timers */
export const timers=[];
export let tInt=null,actx=null;
export function beep(){if(!actx)return;try{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.25,actx.currentTime);o.start();o.stop(actx.currentTime+.5)}catch(e){}}
export function tick(){const el=$('#timers');if(!timers.length){el.hidden=true;clearInterval(tInt);tInt=null;return}el.hidden=false;
  setHTML(el,timers.map(x=>{const left=Math.max(0,Math.round((x.end-Date.now())/1000));if(left===0&&!x.done){x.done=true;beep();setTimeout(beep,700);setTimeout(beep,1400);toast('Pronto: '+x.label)}
   return`<div class="tm ${x.done?'done':''}">${ic('clock')}<span class="grow">${esc(x.label)}</span><b>${x.done?'Pronto!':Math.floor(left/60)+':'+pad(left%60)}</b><button class="iconbtn" onclick="A.stopTimer('${x.id}')" aria-label="Parar timer">${ic('x')}</button></div>`}).join(''))}
export const timersActions={
 timer(k){const x=schedule().tasks.find(y=>y.k===k);if(!x)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(e){}const r=R(x.rid);
  timers.push({id:uid(),label:(r?r.name.split(' ').slice(0,3).join(' ')+' · ':'')+x.st,end:Date.now()+x.d*6e4,done:false});tick();if(!tInt)tInt=setInterval(tick,1000);toast(`Timer de ${x.d} min iniciado`)},
 stopTimer(id){const i=timers.findIndex(x=>x.id===id);if(i>=0)timers.splice(i,1);tick()},
};
