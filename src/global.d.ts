// Tipos globais: APIs injetadas pelo Claude, Firebase (carregado do CDN) e pdf-lib.
export {};
declare global {
  interface Window {
    claude?: { use(name: string): Promise<any> };
    A: Record<string, (...args: any[]) => any>;
    PDFLib?: any;
    firebase?: any;
    webkitAudioContext?: typeof AudioContext;
  }
  const firebase: any;
}
