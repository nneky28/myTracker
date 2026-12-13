/**
 * Lightweight zero-dependency IndexedDB persistence with localStorage fallback.
 * Keeps large meal/weight histories off the synchronous localStorage path.
 */

const DB_NAME = "myfit_companion_idb";
const DB_VERSION = 1;
const STATE_STORE = "kv";
const QUEUE_STORE = "sync_queue";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STATE_STORE)) {
          db.createObjectStore(STATE_STORE);
        }
        if (!db.objectStoreNames.contains(QUEUE_STORE)) {
          db.createObjectStore(QUEUE_STORE, { keyPath: "opId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STATE_STORE, "readonly");
    const req = tx.objectStore(STATE_STORE).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors
    }
    return;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STATE_STORE, "readwrite");
    tx.objectStore(STATE_STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export interface QueuedSyncOp {
  opId: string;
  createdAt: string;
  kind:
    | "upsert_profile"
    | "upsert_meal"
    | "delete_meal"
    | "upsert_water"
    | "delete_water"
    | "upsert_weight"
    | "delete_weight"
    | "upsert_measurement"
    | "delete_measurement"
    | "upsert_workout"
    | "delete_workout"
    | "upsert_fast"
    | "delete_fast"
    | "upsert_sleep"
    | "delete_sleep"
    | "upsert_goal"
    | "delete_goal";
  payload: unknown;
}

export async function queuePush(op: QueuedSyncOp): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(QUEUE_STORE, "readwrite");
    tx.objectStore(QUEUE_STORE).put(op);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function queueList(): Promise<QueuedSyncOp[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    const tx = db.transaction(QUEUE_STORE, "readonly");
    const req = tx.objectStore(QUEUE_STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as QueuedSyncOp[]) ?? [];
      items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      resolve(items);
    };
    req.onerror = () => resolve([]);
  });
}

export async function queueRemove(opId: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(QUEUE_STORE, "readwrite");
    tx.objectStore(QUEUE_STORE).delete(opId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
