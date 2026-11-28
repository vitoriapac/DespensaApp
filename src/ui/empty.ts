// Ilustrações de telas vazias.


export const EXA={
freezer:'<rect class="a" x="38" y="8" width="84" height="96" rx="12"/><rect class="b" x="46" y="18" width="68" height="34" rx="6"/><rect class="b" x="46" y="58" width="68" height="38" rx="6"/><rect x="58" y="68" width="44" height="20" rx="5" fill="none" class="dash"/><path class="st" d="M80 25v20M71.3 30l17.4 10M88.7 30 71.3 40"/><rect class="c" x="112" y="30" width="4" height="16" rx="2"/>',
cart:'<path class="a" d="M34 40h92l-10 52a8 8 0 0 1-8 6H52a8 8 0 0 1-8-6z"/><path class="st" d="M58 40c0-14 8-24 22-24s22 10 22 24"/><path class="st" d="M54 56h52M58 72h44"/><circle class="d" cx="118" cy="30" r="10"/><path class="c" d="M118 20c2-6 7-8 11-7-1 5-5 8-11 7z"/>',
book:'<path class="a" d="M22 30c18-6 36-6 56 4v66c-20-10-38-10-56-4z"/><path class="b" d="M138 30c-18-6-36-6-56 4v66c20-10 38-10 56-4z"/><path class="st" d="M34 48h30M34 60h26M96 48h30M100 60h26"/><circle class="d" cx="128" cy="20" r="9"/>',
jar:'<rect class="a" x="30" y="30" width="40" height="66" rx="10"/><rect class="c" x="34" y="22" width="32" height="10" rx="4"/><rect class="b" x="82" y="44" width="48" height="52" rx="10"/><rect class="d" x="86" y="36" width="40" height="10" rx="4"/><path class="st" d="M40 62h20M92 66h28"/>'};
export function emptyx(kind:string,title:string,txt:string,btn?:string){return`<div class="emptyx"><svg viewBox="0 0 160 110" aria-hidden="true">${EXA[kind]}</svg><b>${title}</b><p class="small muted">${txt}</p>${btn||''}</div>`}
