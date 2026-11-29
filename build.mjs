// Build do Despensa com esbuild.
//   node build.mjs           gera dist/ (minificado)
//   node build.mjs --serve   servidor local com recarga em http://localhost:8000
//   node build.mjs --single  gera também dist/despensa.html com tudo embutido (útil para enviar como arquivo único)
import * as esbuild from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const serve = process.argv.includes('--serve');
const single = process.argv.includes('--single');
const outdir = 'dist';

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await cp('public', outdir, { recursive: true });
await cp('src/index.html', `${outdir}/index.html`);

// Cada build tem um cache próprio, gerado a partir dos recursos offline.
async function writeServiceWorker() {
  const files = ['index.html', 'app.js', 'app.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
  for (const dir of ['fonts', 'fotos']) {
    for (const name of (await readdir(`${outdir}/${dir}`)).sort()) files.push(`${dir}/${name}`);
  }
  const worker = await readFile('public/sw.js', 'utf8');
  const hash = createHash('sha256').update(worker);
  for (const file of files) hash.update(file).update(await readFile(`${outdir}/${file}`));
  await writeFile(`${outdir}/sw.js`, worker.replace('__BUILD_VERSION__', hash.digest('hex').slice(0, 16)));
}

const options = {
  entryPoints: { app: 'src/main.ts' },
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outdir,
  minify: !serve,
  sourcemap: serve ? 'inline' : 'linked',
  legalComments: 'none',
  // Fontes ficam em public/fonts e são copiadas para dist/fonts; o CSS só aponta para elas.
  external: ['fonts/*'],
  logLevel: 'info',
  plugins: [{ name: 'service-worker-version', setup(build) {
    build.onEnd(async result => { if (!result.errors.length) await writeServiceWorker(); });
  }}],
};

if (serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: outdir, port: 8000 });
  console.log(`Despensa em http://localhost:${port}`);
} else {
  await esbuild.build(options);
  if (single) {
    const html = await readFile(`${outdir}/index.html`, 'utf8');
    const js = (await readFile(`${outdir}/app.js`, 'utf8')).replace(/\/\/# sourceMappingURL=.*$/m, '');
    const css = await readFile(`${outdir}/app.css`, 'utf8');
    const out = html
      .replace('<link rel="stylesheet" href="app.css">', () => `<style>${css}</style>`)
      .replace('<script defer src="app.js"></script>', '')
      .replace('</body>', () => `<script>${js.replace(/<\/script/g, '<\\/script')}</script>\n</body>`);
    await writeFile(`${outdir}/despensa.html`, out);
  }
}
