import { db, myId } from "./db";

/**
 * Recordings are too big for localStorage, so this device keeps them in
 * IndexedDB. Real accounts also upload them to Supabase Storage.
 */
const store = "recordings";

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("bookedin-audio", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (recordings: IDBObjectStore) => IDBRequest<T>,
) {
  const database = await open();
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(store, mode);
    const request = action(transaction.objectStore(store));
    transaction.oncomplete = () => {
      database.close();
      resolve(request.result);
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export const saveAudio = (id: string, audio: Blob) =>
  run("readwrite", (recordings) => recordings.put(audio, id));

export const loadAudio = (id: string) =>
  run<Blob | undefined>("readonly", (recordings) => recordings.get(id));

export const deleteAudio = (id: string) =>
  run("readwrite", (recordings) => recordings.delete(id));

/** A recording from this device, or downloaded from whoever made it. */
export async function getAudio(id: string, writer?: string) {
  const here = await loadAudio(id).catch(() => undefined);
  if (here) return here;
  const owner = writer ?? (await myId());
  const file = owner
    ? await db()?.storage.from("voice-notes").download(`${owner}/${id}`)
    : null;
  return file?.data ?? undefined;
}
