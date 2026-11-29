// Testes de ponta a ponta do Despensa (Playwright + Chromium) sobre o build em dist/.
// Uso: npm run build && npm test
// Variáveis opcionais: CHROME_PATH (navegador já instalado), HEADED=1 (ver o navegador).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };
const CSP = "default-src 'none'; script-src 'self' https://www.gstatic.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'";

// Servidor estático. Com ?csp=1 a página vem com uma política de segurança rígida (sem scripts/estilos inline),
// como a da página publicada no Claude.
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html');
  try {
    const body = await readFile(join(DIST, file));
    const headers = { 'content-type': TYPES[extname(file)] || 'application/octet-stream' };
    if (file === 'index.html' && url.searchParams.get('csp')) headers['content-security-policy'] = CSP;
    res.writeHead(200, headers).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: !process.env.HEADED });
let failed = 0, passed = 0;
const errors = [];

async function page(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 390, height: 844 } });
  // Sem tour e sem Firebase nos testes: o app roda só com o navegador.
  await ctx.addInitScript(() => { try { localStorage.setItem('despensa-tour', '1'); } catch {} });
  await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com/, (r) => r.abort());
  // pdf-lib do node_modules no lugar do CDN (os testes rodam sem internet).
  await ctx.route(/pdf-lib/, async (r) => r.fulfill({ body: await readFile(new URL('../node_modules/pdf-lib/dist/pdf-lib.min.js', import.meta.url)), contentType: 'text/javascript' }));
  if (opts.init) await ctx.addInitScript(opts.init);
  if (opts.expose) for (const [k, fn] of Object.entries(opts.expose)) await ctx.exposeFunction(k, fn);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|is not defined|TypeError/.test(m.text())) errors.push(m.text()); });
  await p.goto(BASE + (opts.query || ''));
  await p.waitForTimeout(300);
  return p;
}
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('despensa-v2')));
const go = (p, h) => p.evaluate((h) => { location.hash = h; }, h).then(() => p.waitForTimeout(120));

async function test(name, fn) {
  const before = errors.length;
  try {
    await fn();
    if (errors.length > before) throw new Error('Erros na página: ' + errors.slice(before).join(' | '));
    passed++; console.log('  ✓', name);
  } catch (e) {
    failed++; console.log('  ✗', name, '\n    ', e.message);
    // Captura de cada página aberta, para investigar a falha (o GitHub Actions guarda a pasta test-results/).
    await mkdir('test-results', { recursive: true });
    let k = 0;
    for (const ctx of browser.contexts()) for (const pg of ctx.pages()) await pg.screenshot({ path: `test-results/${name.slice(0, 40).replace(/\W+/g, '-')}-${k++}.png`, fullPage: true }).catch(() => {});
  }
  for (const ctx of browser.contexts()) await ctx.close().catch(() => {});
}
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg}: esperado ${b}, veio ${a}`); }
function ok(v, msg) { if (!v) throw new Error(msg); }

console.log('Despensa · testes');

await test('todas as telas abrem sem erro, inclusive com política de segurança rígida', async () => {
  const p = await page({ query: '?csp=1' });
  for (const [h, title] of [['inicio', /^(Bom dia|Boa tarde|Boa noite)!$/], ['congelador', 'Congelador'], ['agenda', 'Agenda'], ['cozinhar', 'Cozinhar'], ['compras', 'Compras'], ['ingredientes', 'Ingredientes em casa'], ['receitas', 'Receitas'], ['relatorios', 'Relatórios']]) {
    await go(p, h);
    const h1 = (await p.textContent('h1')).trim();
    if (title instanceof RegExp) ok(title.test(h1), `título de #${h}: ${h1}`); else eq(h1, title, `título de #${h}`);
  }
  await p.click('.tabs .tabfab');
  ok(await p.isVisible('text=Registrar lote'), 'menu + não abriu (eventos bloqueados?)');
  await p.context().close();
});

await test('produção de 24 marmitas, reserva, consumo único, cancelamento e persistência', async () => {
  const p = await page();
  await p.click('text=Começar do zero'); await p.click('text=Apagar exemplos');
  let s = await state(p); eq(s.lots.length, 0, 'lotes após começar do zero');
  await go(p, 'agenda'); await p.click('button:has-text("Escala")'); await p.click('text=Aplicar escala');
  s = await state(p); ok(Object.values(s.days).filter((d) => d.type === 'work').length > 40, 'escala 5x2 aplicada');
  await go(p, 'cozinhar');
  for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6']) await p.evaluate((r) => { for (let i = 0; i < 4; i++) A.tgt(r, 1); }, r);
  s = await state(p); eq(Object.values(s.prod.targets).reduce((a, b) => a + b, 0), 24, 'porções planejadas');
  await p.click('button:has-text("Gerar lista de compras")');
  s = await state(p); ok(s.shopping.items.length > 20, 'lista de compras gerada');
  await p.evaluate(() => A.ck('plano'));
  const kg = s.shopping.items.find((i) => i.name === 'frango'); eq(kg.q, 1600, 'frango somado (800 g × 2 receitas)');
  await p.click('button:has-text("Finalizar produção")'); await p.click('text=Adicionar ao congelador');
  await p.waitForTimeout(200); await p.keyboard.press('Escape');
  s = await state(p); eq(s.lots.reduce((a, l) => a + l.qty, 0), 24, 'marmitas no congelador');
  await go(p, 'agenda'); await p.click('button:has-text("Planejar automático")'); await p.click('text=Próximos 30 dias');
  s = await state(p); const planned = s.meals.filter((m) => m.status === 'planned'); ok(planned.length >= 15, 'planejamento automático');
  for (let i = 1; i < planned.length; i++) ok(planned[i].rid !== planned[i - 1].rid || planned[i].date !== planned[i - 1].date, 'repetição');
  await p.evaluate((id) => { A.consume(id); A.consume(id); }, planned[0].id);
  s = await state(p); eq(s.lots.reduce((a, l) => a + l.qty, 0), 23, 'consumo duplo dá baixa uma vez');
  await p.evaluate((id) => A.cancel(id), planned[1].id);
  s = await state(p); eq(s.meals.filter((m) => m.status === 'planned').length, planned.length - 2, 'cancelar libera a reserva');
  await p.reload(); await p.waitForTimeout(300);
  s = await state(p); eq(s.lots.reduce((a, l) => a + l.qty, 0), 23, 'dados preservados após recarregar');
  await p.context().close();
});

await test('ingredientes em casa são descontados da lista e baixados ao produzir', async () => {
  const p = await page();
  await go(p, 'cozinhar');
  await p.click('button:has-text("Gerar lista de compras")');
  let s = await state(p);
  ok(s.shopping.items.find((i) => i.name === 'cenoura')?.have, 'cenoura marcada como em casa');
  ok(s.shopping.items.some((i) => i.est > 0), 'estimativa de preço pelas compras anteriores');
  await p.evaluate(() => A.ck('plano')); await p.click('button:has-text("Finalizar produção")'); await p.click('text=Adicionar ao congelador');
  s = await state(p); ok(!s.pantry.find((x) => x.name === 'cenoura'), 'cenoura usada saiu de Em casa');
  await p.context().close();
});

await test('etiquetas em PDF, monte sua marmita e escolha de foto', async () => {
  const p = await page({ viewport: { width: 1280, height: 900 } });
  await go(p, 'congelador'); await p.click('button:has-text("Etiquetas")');
  const dl = p.waitForEvent('download', { timeout: 15000 }).catch(() => null);
  
  await p.click('button:has-text("Gerar PDF")');
  const d = await dl; ok(d && /\.pdf$/.test(d.suggestedFilename()), 'PDF de etiquetas baixado: ' + (await p.textContent('#lbMsg')));
  await p.keyboard.press('Escape');
  await go(p, 'receitas'); await p.click('button:has-text("Monte sua marmita")'); await p.click('button:has-text("Criar receita")');
  let s = await state(p); ok(/ com /.test(s.recipes.at(-1).name), 'receita combinada criada');
  await p.keyboard.press('Escape');
  await p.click('.rcard >> nth=1'); await p.click('.pane button:has-text("Editar")');
  await p.click('.fsteps button:has-text("Foto")');
  await p.click('.ptile[data-k="empanado"]'); await p.click('.fstep.on button:has-text("Salvar receita")');
  s = await state(p); eq(s.recipes[1].photo, 'empanado', 'foto da galeria salva');
  ok(await p.evaluate(() => [...document.images].some((i) => i.src.includes('fotos/') && i.naturalWidth > 0)), 'fotos carregam');
  await p.context().close();
});

await test('sincronização mescla alterações feitas em dois aparelhos', async () => {
  const store = {};
  const fake = `window.claude={use:async n=>{if(n==='user')return{id:async()=>'u1'};if(n!=='db')return null;
    const mk=p=>({get:async()=>{const v=await window.__get(p);return{exists:!!v,data:()=>v}},set:async d=>window.__set(p,d),delete:async()=>window.__set(p,null)});
    return{collection:c=>({doc:id=>mk(c+'/'+id),onSnapshot:(cb)=>{let last='';const f=async()=>{const all=await window.__all(c);const k=JSON.stringify(all);if(k!==last){last=k;cb({metadata:{fromCache:false},docs:Object.entries(all).map(([id,v])=>({id,exists:true,data:()=>v}))})}};f();setInterval(f,250);return()=>{}}})}}};`;
  const expose = {
    __get: (p) => store[p] || null,
    __set: (p, d) => { if (d) store[p] = d; else delete store[p]; },
    __all: (c) => Object.fromEntries(Object.entries(store).filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => [k.slice(c.length + 1), v])),
  };
  const a = await page({ init: fake, expose }); await a.waitForTimeout(800);
  const b = await page({ init: fake, expose }); await b.waitForTimeout(800);
  await go(a, 'ingredientes'); await go(b, 'ingredientes');
  const want = [];
  // Quatro rodadas de inclusões ao mesmo tempo nos dois aparelhos, com intervalos diferentes.
  for (const [i, gap] of [[1, 0], [2, 150], [3, 600], [4, 1200]]) {
    await a.fill('#pnI', `1 kg item a${i}`); await b.fill('#pnI', `1 kg item b${i}`);
    await Promise.all([a.click('form button:has-text("Adicionar")'), b.waitForTimeout(gap).then(() => b.click('form button:has-text("Adicionar")'))]);
    want.push(`item a${i}`, `item b${i}`);
  }
  const names = (s) => s.pantry.map((x) => x.name);
  const has = (s) => want.every((w) => names(s).includes(w));
  for (let i = 0; i < 30; i++) { await a.waitForTimeout(500); if (has(await state(a)) && has(await state(b))) break; }
  const sa = await state(a), sb = await state(b);
  ok(has(sa), 'aparelho A tem todos os itens: ' + names(sa).filter((n) => n.startsWith('item')));
  ok(has(sb), 'aparelho B tem todos os itens: ' + names(sb).filter((n) => n.startsWith('item')));
  eq(JSON.stringify(names(sa).sort()), JSON.stringify(names(sb).sort()), 'os dois aparelhos ficam iguais');
  await a.context().close(); await b.context().close();
});

await test('layout não estoura a largura em celular pequeno e tem 2 e 3 colunas no computador', async () => {
  for (const [w, cols] of [[360, 1], [390, 1], [1280, 2], [1680, 3]]) {
    const p = await page({ viewport: { width: w, height: 900 } });
    eq(await p.locator('.hcol').count(), cols, `colunas em ${w}px`);
    for (const h of ['inicio', 'congelador', 'agenda', 'compras', 'receitas']) {
      await go(p, h);
      ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `#${h} estoura ${w}px`);
    }
    await p.context().close();
  }
});

await test('cardápio sugerido e repetir produção', async () => {
  const p = await page();
  await go(p, 'cozinhar');
  await p.click('button:has-text("Sugerir cardápio")');
  ok(await p.isVisible('text=Cardápio sugerido'), 'janela do cardápio');
  const n = await p.locator('.panel .li').count(); ok(n >= 2, 'ao menos 2 receitas sugeridas');
  await p.click('button:has-text("Sugerir outro")');
  await p.click('button:has-text("Usar este cardápio")');
  let s = await state(p); const tot = Object.values(s.prod.targets).reduce((a, b) => a + b, 0);
  ok(tot > 0, 'cardápio aplicado ao plano');
  const prots = new Set(Object.keys(s.prod.targets).map((id) => s.recipes.find((r) => r.id === id).protein));
  ok(prots.size >= 2, 'variedade de proteínas');
  await p.click('button:has-text("Finalizar produção")'); await p.click('text=Adicionar ao congelador');
  await p.waitForTimeout(200); await p.keyboard.press('Escape');
  s = await state(p); ok(s.prodHist.length >= 1, 'produção registrada no histórico');
  const last = s.prodHist.at(-1);
  await go(p, 'cozinhar');
  ok(await p.isVisible('text=Produções anteriores'), 'card de produções anteriores');
  await p.click('.card:has-text("Produções anteriores") button:has-text("Repetir") >> nth=0');
  s = await state(p);
  for (const i of last.items) eq(s.prod.targets[i.rid], i.q, 'repetir copia as porções de ' + i.rname);
  await p.context().close();
});

await test('importar receita colada e ver nutrição estimada', async () => {
  const p = await page();
  await go(p, 'receitas');
  await p.click('button:has-text("Importar receita")');
  await p.fill('#imT', 'Frango com legumes\nRende 4 porções\n\nIngredientes\n- 800 g de peito de frango\n- 1 xícara (chá) de arroz\n- 500 g de brócolis\n- sal a gosto\n\nModo de preparo\n1. Grelhe o frango.\n2. Cozinhe o arroz e o brócolis.');
  await p.click('button:has-text("Ler receita")');
  eq(await p.inputValue('#rN'), 'Frango com legumes', 'nome preenchido');
  ok((await p.inputValue('#rI')).includes('800 g peito de frango'), 'ingredientes preenchidos');
  await p.click('.fstep.on button:has-text("Salvar receita")');
  const s = await state(p); const r = s.recipes.at(-1);
  eq(r.name, 'Frango com legumes', 'receita salva'); eq(r.protein, 'Frango', 'proteína deduzida'); eq(r.steps.length, 2, 'passos');
  await p.keyboard.press('Escape');
  await p.click(`.rcard:has-text("Frango com legumes")`);
  ok(await p.isVisible('.panel .nutri'), 'nutrição estimada aparece no detalhe');
  ok(/proteína/.test(await p.textContent('.panel .nutri')), 'proteína por porção');
  await p.context().close();
});

await test('receita em etapas com ingrediente por chips', async () => {
  const p = await page();
  await go(p, 'receitas');
  await p.evaluate(() => A.recipeForm());
  await p.click('.fstep.on button:has-text("Próximo")');
  ok(await p.isVisible('#rN'), 'sem nome não avança');
  await p.fill('#rN', 'Peixe assado');
  await p.click('#rPc button:has-text("Peixe")');
  await p.click('.fstep.on button:has-text("Próximo")');
  ok(await p.isVisible('#ibQ'), 'etapa de ingredientes');
  eq(await p.getAttribute('#ibQ', 'inputmode'), 'decimal', 'teclado numérico');
  await p.fill('#ibQ', '1,5'); await p.click('#ibUc button:has-text("kg")'); await p.fill('#ibN', 'tilápia'); await p.press('#ibN', 'Enter');
  await p.click('#ibUc button:has-text("a gosto")'); await p.fill('#ibN', 'sal'); await p.click('.ingrow .btn');
  eq(await p.inputValue('#rI'), '1,5 kg tilápia\nsal a gosto', 'linhas montadas');
  eq(await p.textContent('#rIc'), '2', 'contador');
  await p.click('.fstep.on button:has-text("Próximo")'); await p.fill('#rS', 'Tempere\nAsse');
  await p.click('.fstep.on button:has-text("Próximo")'); await p.click('.fstep.on button:has-text("Salvar receita")');
  const r = (await state(p)).recipes.at(-1);
  eq(r.name, 'Peixe assado', 'salva'); eq(r.protein, 'Peixe', 'proteína pelos chips'); eq(r.ingredients[0].q, 1500, 'kg convertido'); eq(r.ingredients[1].q, null, 'a gosto');
});

await test('busca em tudo, comer em 1 toque e deslizar card', async () => {
  const p = await page({ viewport: { width: 1280, height: 900 } });
  await p.keyboard.press('Control+k');
  ok(await p.isVisible('#gq'), 'Ctrl+K abre a busca');
  await p.fill('#gq', 'merl');
  ok(/Merluza/.test(await p.textContent('#gres .gsi.on')), 'primeiro resultado é a receita');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(120);
  ok(/Merluza/.test(await p.textContent('.panel h2')), 'Enter abre a receita');
  await p.context().close();

  const m = await page({ viewport: { width: 390, height: 844 } });
  const total = async () => { await go(m, 'congelador'); return parseInt(await m.textContent('.head p')); };
  const t0 = await total();
  await m.evaluate(() => A.eatPick());
  await m.click('.pickrow >> nth=0');
  eq(await total(), t0 - 1, 'comer pela lista dá baixa em 1');
  const st = await state(m);
  ok(st.meals.some((x) => x.status === 'done' && x.date === new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)), 'refeição de hoje registrada');
  await go(m, 'congelador');
  // Desliza para a esquerda o primeiro lote com unidades livres: vira "descongelando" para amanhã.
  const thawed = await m.evaluate(() => {
    const cards = [...document.querySelectorAll('.lot[data-swl]')];
    for (const el of cards) {
      const before = document.querySelector('#toastMsg').textContent;
      const r = el.getBoundingClientRect(), y = r.top + r.height / 2, x0 = r.left + r.width / 2;
      const ev = (t, x) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 3, pointerType: 'touch' }));
      ev('pointerdown', x0); for (let i = 1; i <= 10; i++) ev('pointermove', x0 - i * 12); ev('pointerup', x0 - 120);
      const msg = document.querySelector('#toastMsg').textContent;
      if (msg !== before && /amanhã/.test(msg)) return true;
    }
    return false;
  });
  ok(thawed, 'deslizar para a esquerda põe para descongelar');
  ok((await state(m)).meals.some((x) => x.status === 'thawing'), 'reserva de amanhã descongelando');
  await m.context().close();
});

await test('computador: 2 painéis, atalhos e arrastar na agenda', async () => {
  const p = await page({ viewport: { width: 1440, height: 900 } });
  await go(p, 'receitas');
  ok(await p.isVisible('.pane h2'), 'painel de detalhe aberto');
  await p.click('.rcard >> nth=2');
  const name = await p.textContent('.rcard.sel h3');
  eq((await p.textContent('.pane h2')).trim(), name.trim(), 'painel mostra a receita clicada');
  ok(await p.isHidden('#sheet'), 'sem janela por cima');
  await p.keyboard.press('j');
  ok((await p.textContent('.pane h2')) !== name, 'J vai para a próxima');
  await p.keyboard.press('2');
  await p.waitForTimeout(120);
  ok(await p.isVisible('.pane .pfacts'), 'atalho 2 abre o congelador com painel do lote');
  await p.keyboard.press('?');
  ok(/Atalhos/.test(await p.textContent('.panel h2')), '? mostra os atalhos');
  await p.keyboard.press('Escape');
  await p.keyboard.press('n');
  ok(/Registrar lote/.test(await p.textContent('.panel h2')), 'N abre novo lote no congelador');
  await p.keyboard.press('Escape');
  await go(p, 'agenda');
  const src = await p.$('.cell[data-mid]');
  ok(src, 'há marmita arrastável');
  const mid = await src.getAttribute('data-mid');
  const from = await src.getAttribute('data-date');
  const target = await p.$$eval('.cell[data-date]:not([data-mid])', (es) => es.at(-1).getAttribute('data-date'));
  await p.dragAndDrop(`.cell[data-mid="${mid}"]`, `.cell[data-date="${target}"]`);
  const m = (await state(p)).meals.find((x) => x.id === mid);
  eq(m.date, target, `marmita movida de ${from}`);
});

await test('backup exporta e restaura fotos próprias', async () => {
  const p = await page();
  await p.evaluate(() => A.tgt('r1', 1));
  const image = 'data:image/jpeg;base64,/9j/2Q==';
  const backup = await p.evaluate((image) => ({...JSON.parse(localStorage.getItem('despensa-v2')), photos: {r1: image}}), image);
  await go(p, 'relatorios');
  await p.click('button:has-text("Colar backup")');
  await p.fill('#pb', JSON.stringify(backup));
  await p.click('button:has-text("Importar")');
  await p.click('button:has-text("Substituir")');
  eq(await p.evaluate(() => JSON.parse(localStorage.getItem('despensa-photos')).r1), image, 'foto restaurada');
  ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('despensa-photo-queue')).r1), 'foto fica pendente quando offline');
  await p.reload(); await p.waitForTimeout(300); await go(p, 'relatorios');
  ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('despensa-photo-queue')).r1), 'fila persiste após recarregar');
  const download = p.waitForEvent('download');
  await p.click('button:has-text("Exportar backup")');
  const stream = await (await download).createReadStream();
  let body = ''; for await (const chunk of stream) body += chunk;
  eq(JSON.parse(body).photos.r1, image, 'foto no arquivo exportado');
});

await test('falha ao salvar dados no aparelho é mostrada', async () => {
  const p = await page({ init: () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v) { if (window.__failSave && k === 'despensa-v2') throw new Error('quota'); return original.call(this, k, v); };
  }});
  await p.evaluate(() => A.tgt('r1', 1));
  await p.evaluate(() => { window.__failSave = true; A.lotUp(JSON.parse(localStorage.getItem('despensa-v2')).lots[0].id); });
  ok((await p.textContent('#toastMsg')).includes('Não foi possível salvar'), 'aviso de falha local');
  await go(p, 'relatorios');
  ok((await p.textContent('body')).includes('Não foi possível salvar no aparelho'), 'erro persiste na tela de sincronização');
});

await test('histórico de movimentações não é truncado ao registrar novas ações', async () => {
  const p = await page();
  await p.evaluate(() => {
    A.tgt('r1', 1);
    const s = JSON.parse(localStorage.getItem('despensa-v2'));
    s.moves = Array.from({length: 600}, (_, i) => ({id:'m'+i, ts:i, type:'adjust', rid:'r1', rname:'Receita', lot:'l', qty:1, note:''}));
    localStorage.setItem('despensa-v2', JSON.stringify(s));
  });
  await p.reload(); await p.waitForTimeout(300);
  await p.evaluate(() => A.lotUp(JSON.parse(localStorage.getItem('despensa-v2')).lots[0].id));
  eq((await state(p)).moves.length, 601, 'todas as movimentações preservadas');
});

await test('conta diferente não sincroniza dados associados a outra conta', async () => {
  const p = await page({init: () => {
    localStorage.setItem('despensa-owner', 'conta-anterior');
    const auth = { getRedirectResult: async () => {}, onAuthStateChanged: cb => cb({uid:'outra-conta', email:'outra@example.com'}) };
    window.firebase = {apps:[{}], auth:() => auth, firestore:() => { window.__firestoreOpened = true; throw new Error('não deveria abrir'); }};
  }});
  await go(p, 'relatorios');
  ok((await p.textContent('body')).includes('pertencem a outra conta'), 'motivo do bloqueio visível');
  eq(await p.evaluate(() => !!window.__firestoreOpened), false, 'nenhum banco aberto para a conta diferente');
});

await test('recursos da galeria e fontes abrem offline após instalar o cache', async () => {
  const p = await page();
  const manifest = await p.getAttribute('link[rel="manifest"]', 'href');
  eq(manifest, 'manifest.webmanifest', 'manifesto declarado na página');
  eq(await p.getAttribute('link[rel="icon"]', 'href'), 'icon-192.png', 'ícone da aba declarado');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  const keys = await p.evaluate(() => caches.keys());
  ok(keys.some(k => /^despensa-[a-f0-9]{16}$/.test(k)), 'cache com versão gerada pelo build');
  await p.context().setOffline(true);
  await p.reload();
  const assets = await p.evaluate(async () => Promise.all(['fotos/suino-laranja.jpg', 'fonts/outfit-latin-ext.woff2', 'fonts/instrument-serif-italic-latin-ext.woff2'].map(async url => {
    const response = await fetch(url); return {ok: response.ok, type: response.headers.get('content-type'), bytes: (await response.arrayBuffer()).byteLength};
  })));
  ok(assets.every(a => a.ok && a.bytes > 1000), 'fotos e fontes disponíveis sem rede');
  ok(assets[0].type.includes('image/jpeg'), 'foto offline não é página HTML');
});

await browser.close(); server.close();
console.log(`\n${passed} passaram, ${failed} falharam`);
process.exit(failed ? 1 : 0);







