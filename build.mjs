// Build do Despensa com esbuild.
//   node build.mjs           gera dist/ (minificado)
//   node build.mjs --serve   servidor local com recarga em http://localhost:8000
//   node build.mjs --single  gera também dist/despensa.html com tudo embutido (útil para enviar como arquivo único)
import * as esbuild from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const serve = process.argv.includes('--serve');
const single = process.argv.includes('--single');
const outdir = 'dist';

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await cp('public', outdir, { recursive: true });
await cp('src/index.html', `${outdir}/index.html`);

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
