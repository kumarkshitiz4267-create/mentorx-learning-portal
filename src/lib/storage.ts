import { SEED_STATE } from '../data/seedData';
import type { PortalState } from '../types/portal';

const DB_NAME = 'mentorx-portal-db';
const DB_VERSION = 1;
const STATE_STORE = 'state';
const PDF_STORE = 'pdfs';
const STATE_KEY = 'portal-state-v1';
const LS_FALLBACK_KEY = 'mentorx-portal-state-v1';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
      if (!db.objectStoreNames.contains(PDF_STORE)) {
        db.createObjectStore(PDF_STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });

  return dbPromise;
}

export async function loadPortalState(): Promise<PortalState> {
  try {
    const db = await openDb();
    const state = await new Promise<PortalState | undefined>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const store = tx.objectStore(STATE_STORE);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PortalState | undefined);
      req.onerror = () => reject(req.error);
    });

    if (state && Array.isArray(state.documents) && Array.isArray(state.chapters)) {
      return state;
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortalState;
      if (parsed && Array.isArray(parsed.documents) && Array.isArray(parsed.chapters)) {
        return parsed;
      }
    }
  } catch {
    // Return seed state
  }

  return structuredClone(SEED_STATE);
}

export async function savePortalState(state: PortalState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readwrite');
      const store = tx.objectStore(STATE_STORE);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Save lightweight JSON fallback
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota failures silently for demo
    }
  }
}

export async function savePdfBlob(docId: string, blob: Blob): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PDF_STORE, 'readwrite');
    const store = tx.objectStore(PDF_STORE);
    const req = store.put(blob, docId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to store PDF file locally'));
  });
}

export async function getPdfBlob(docId: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const result = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readonly');
      const store = tx.objectStore(PDF_STORE);
      const req = store.get(docId);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    return result ?? null;
  } catch {
    return null;
  }
}

export async function deletePdfBlob(docId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readwrite');
      const store = tx.objectStore(PDF_STORE);
      const req = store.delete(docId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore delete error if IndexedDB unavailable
  }
}

export async function resetAllDemoData(): Promise<PortalState> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STATE_STORE, PDF_STORE], 'readwrite');
      tx.objectStore(STATE_STORE).clear();
      tx.objectStore(PDF_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }

  try {
    localStorage.removeItem(LS_FALLBACK_KEY);
  } catch {
    // Ignore
  }

  const fresh = structuredClone(SEED_STATE);
  await savePortalState(fresh);
  return fresh;
}
