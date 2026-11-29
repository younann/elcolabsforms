import { api, ApiError } from './api';
import type { AttachmentRef } from '../../shared/forms/types';

/** A file kept on the device until the server has it. */
export type QueuedFile = { id: string; submissionId: string; fieldId: string; kind: AttachmentRef['kind']; name: string; blob: Blob; at: number };

const DB = 'outbox';
const STORE = 'files';
/** Fired on window: `changed` when the queue changes, `uploaded` with { localId, id }. */
export const OUTBOX_EVENT = 'outbox';
export type OutboxDetail = { type: 'changed' } | { type: 'uploaded'; localId: string; id: string };

/** Tells listeners that something waiting on the device changed. */
export const notifyChanged = () => emit({ type: 'changed' });

const emit = (detail: OutboxDetail) => window.dispatchEvent(new CustomEvent<OutboxDetail>(OUTBOX_EVENT, { detail }));

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('submissionId', 'submissionId');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(req.result);
      t.onerror = t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

export const isQueued = (id: string) => id.startsWith('local:');

// raw bytes: some Safari versions refuse Blobs in IndexedDB
type Stored = Omit<QueuedFile, 'blob'> & { bytes: ArrayBuffer; type: string };

export async function queueFile(f: Omit<QueuedFile, 'id' | 'at'>): Promise<QueuedFile> {
  const q: QueuedFile = { ...f, id: `local:${crypto.randomUUID()}`, at: Date.now() };
  const { blob, ...rest } = q;
  const row: Stored = { ...rest, bytes: await blob.arrayBuffer(), type: blob.type };
  await tx('readwrite', (s) => s.put(row));
  emit({ type: 'changed' });
  return q;
}

/** Oldest first, so the newest signature stays newest on the server. */
export async function queuedFiles(submissionId?: string): Promise<QueuedFile[]> {
  const rows = await tx('readonly', (s) => (submissionId ? s.index('submissionId').getAll(submissionId) : s.getAll()) as IDBRequest<Stored[]>);
  return rows
    .map(({ bytes, type, ...q }) => ({ ...q, blob: new Blob([bytes], { type }) }))
    .sort((a, b) => a.at - b.at);
}

// deleted by the user while maybe uploading
const discarded = new Set<string>();

/** User deleted a file that never reached the server. */
export async function discardFile(id: string) {
  discarded.add(id);
  await tx('readwrite', (s) => s.delete(id));
  emit({ type: 'changed' });
}

export function sendFile(submissionId: string, fieldId: string, kind: AttachmentRef['kind'], blob: Blob, name: string) {
  const fd = new FormData();
  fd.set('submissionId', submissionId);
  fd.set('fieldId', fieldId);
  fd.set('kind', kind);
  fd.set('file', blob, name);
  return api<{ id: string; url: string }>('/api/files', { method: 'POST', body: fd });
}

// no network, server down or logged out: try again later
export const transient = (e: unknown) =>
  !(e instanceof ApiError) || e.status === 0 || e.status === 401 || e.status === 408 || e.status === 429 || e.status >= 500;

async function pass(): Promise<void> {
  for (const q of await queuedFiles()) {
    let r: { id: string };
    try {
      r = await sendFile(q.submissionId, q.fieldId, q.kind, q.blob, q.name);
    } catch (e) {
      if (transient(e)) return;
      // refused for good (e.g. form locked): keep it on the device, go on
      continue;
    }
    await tx('readwrite', (s) => s.delete(q.id));
    if (discarded.has(q.id)) void api(`/api/files/${r.id}`, { method: 'DELETE' }).catch(() => {});
    else emit({ type: 'uploaded', localId: q.id, id: r.id });
    emit({ type: 'changed' });
  }
}

let chain: Promise<void> = Promise.resolve();

/** Uploads every queued file, one pass at a time; returns what is still waiting. */
export function syncQueued(): Promise<QueuedFile[]> {
  chain = chain.then(pass).catch(() => {});
  return chain.then(() => queuedFiles()).catch(() => []);
}
