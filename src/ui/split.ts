// Layout de computador: lista à esquerda e detalhe à direita (sem abrir janela por cima).
export function splitView(main: string, pane: string) {
  return `<div class="split"><div class="splitmain">${main}</div><aside class="pane card" aria-label="Detalhe">${pane}</aside></div>`;
}
