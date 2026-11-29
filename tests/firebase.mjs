// Testes isolados dos emuladores: não conectam ao projeto Firebase de produção.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

const temp = await mkdtemp(join(tmpdir(), 'despensa-firebase-'));
const bundle = join(temp, 'transaction.mjs');
await build({entryPoints:['src/data/firebase-transaction.ts'], bundle:true, platform:'node', format:'esm', outfile:bundle, logLevel:'silent'});
const { writeIfParent } = await import(pathToFileURL(bundle));
const env = await initializeTestEnvironment({
  projectId:'demo-despensa',
  firestore:{rules:await readFile('firestore.rules','utf8')},
  storage:{rules:await readFile('storage.rules','utf8')},
});
after(async () => {await env.cleanup(); await rm(temp,{recursive:true,force:true});});

test('regras isolam documentos e fotos entre contas', async () => {
  const alice=env.authenticatedContext('alice');
  const bob=env.authenticatedContext('bob');
  const aliceDb=alice.firestore(), bobDb=bob.firestore();
  const aliceStorage=alice.storage(), bobStorage=bob.storage();
  const ref=aliceDb.doc('users/alice/app/state');
  await assertSucceeds(ref.set({json:'{}',updated:1,parent:0}));
  await assertSucceeds(ref.get());
  await assertFails(bobDb.doc('users/alice/app/state').get());
  await assertFails(bobDb.doc('users/alice/app/state').set({json:'{}'}));
  await assertFails(env.unauthenticatedContext().firestore().doc('users/alice/app/state').get());
  const photo=aliceStorage.ref('users/alice/photos/a.jpg');
  await assertSucceeds(photo.put(new Uint8Array([1,2,3]),{contentType:'image/jpeg'}));
  await assertFails(bobStorage.ref('users/alice/photos/a.jpg').getMetadata());
  await assertFails(aliceStorage.ref('users/alice/photos/b.txt').put(new Uint8Array([1]),{contentType:'text/plain'}));
});

test('gravações concorrentes sobre a mesma versão não se sobrescrevem', async () => {
  const a=env.authenticatedContext('alice').firestore();
  const b=env.authenticatedContext('alice').firestore();
  const ra=a.doc('users/alice/app/concurrent'), rb=b.doc('users/alice/app/concurrent');
  await ra.set({json:'base',updated:1,parent:0});
  const results=await Promise.allSettled([writeIfParent(a,ra,'A',2,1),writeIfParent(b,rb,'B',3,1)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  const failure=results.find(x=>x.status==='rejected');
  assert.equal(failure.reason.code,'sync-conflict');
  const saved=(await ra.get()).data();
  assert.ok(saved.json==='A'||saved.json==='B');
  await writeIfParent(a,ra,'A+B',4,saved.updated);
  assert.equal((await ra.get()).data().json,'A+B');
});

test('gravação offline é enviada após reconexão', async () => {
  const db=env.authenticatedContext('alice').firestore();
  const ref=db.doc('users/alice/app/offline');
  await ref.set({json:'antes',updated:1,parent:0});
  await db.disableNetwork();
  const pending=ref.set({json:'depois',updated:2,parent:1});
  assert.equal((await ref.get({source:'cache'})).data().json,'depois');
  await db.enableNetwork(); await pending;
  assert.equal((await ref.get({source:'server'})).data().json,'depois');
});

