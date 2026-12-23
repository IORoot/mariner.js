/** IndexedDB's requests and transactions as promises, for the two databases the playground keeps. */

export const answer = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Resolves once the transaction is committed. */
export const finished = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });

/** `work`, given up on if it takes longer than `patience` ms. */
export const inTime = <T>(work: Promise<T>, patience: number) =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Storage is stuck")), patience)),
  ]);
