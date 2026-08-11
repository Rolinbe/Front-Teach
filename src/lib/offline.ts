// Persistance hors-ligne des supports (IndexedDB).
// Un support téléchargé est stocké en Blob afin d'être consultable sans connexion.

const DB_NAME = "teach-offline";
const DB_VERSION = 1;
const STORE = "supports";

export interface OfflineSupportRecord {
  supportId: string;
  titre: string;
  type: string;
  mimeType: string | null;
  tailleMo: number | null;
  tailleOctets: number;
  coursId: string | null;
  coursTitre: string | null;
  moduleTitre: string | null;
  formationTitre: string | null;
  urlFichier: string;
  savedAt: string;
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "supportId" });
        store.createIndex("savedAt", "savedAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineSupport(
  record: Omit<OfflineSupportRecord, "savedAt" | "tailleOctets">,
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({
      ...record,
      tailleOctets: record.blob.size,
      savedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function listOfflineSupports(): Promise<OfflineSupportRecord[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () =>
      resolve(
        request.result.sort((a: OfflineSupportRecord, b: OfflineSupportRecord) =>
          b.savedAt.localeCompare(a.savedAt),
        ),
      );
    request.onerror = () => reject(request.error);
  });
}

export async function getOfflineSupport(supportId: string): Promise<OfflineSupportRecord | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(supportId);
    request.onsuccess = () => resolve((request.result as OfflineSupportRecord) ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function removeOfflineSupport(supportId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(supportId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function isOfflineDownloadable(type: string | undefined): boolean {
  const t = (type ?? "").toUpperCase();
  return t === "TEXTE" || t === "PDF";
}

export function blobToObjectUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}
