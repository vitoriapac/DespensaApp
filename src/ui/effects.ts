// Confete ao finalizar produção.


export function confetti(){buzz(30);try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return}catch(e){}const d=document.createElement('div');d.className='confetti';const cols=['#c27639','#e4b96b','#a8b5a2','#315a43','#f3d8c4','#9fd4ab'];
  for(let i=0;i<48;i++){const e=document.createElement('i');e.style.left=(Math.random()*100)+'%';e.style.background=cols[i%cols.length];e.style.animationDelay=(Math.random()*.5)+'s';e.style.animationDuration=(1.5+Math.random())+'s';e.style.width=(6+Math.random()*6)+'px';d.appendChild(e)}
  document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}

/** Vibração curta de confirmação (só em aparelhos que suportam; respeita "reduzir movimento"). */
export function buzz(ms=14){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;navigator.vibrate?.(ms)}catch(e){}}
