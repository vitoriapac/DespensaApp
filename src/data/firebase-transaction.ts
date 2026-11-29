interface Transaction {
  get(ref: unknown): Promise<{exists: boolean; data(): {updated: number}}> ;
  set(ref: unknown, data: {json: string; updated: number; parent: number}): void;
}

/** Salva somente se a versão remota ainda for a que foi lida pelo sincronizador. */
export async function writeIfParent(db: {runTransaction: (fn: (tx: Transaction) => Promise<void>) => Promise<void>}, ref: unknown, json: string, updated: number, parent: number): Promise<void> {
  await db.runTransaction(async tx => {
    const current = await tx.get(ref);
    if ((current.exists ? current.data().updated : 0) !== parent) throw {code: 'sync-conflict'};
    tx.set(ref, {json, updated, parent});
  });
}

