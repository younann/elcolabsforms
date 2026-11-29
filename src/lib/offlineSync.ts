import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { pushDraft } from './autosave';
import { OUTBOX_EVENT, notifyChanged, queuedFiles, syncQueued, transient } from './outbox';
import { listSubmissions } from './submissions';
import { listJobs } from './jobs';

const DRAFT = 'draft:';
const draftKeys = () => {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(DRAFT));
  } catch {
    return [];
  }
};

const saveDraft = (key: string) => (data: unknown, base: string) =>
  api<{ submission: { updatedAt: string } }>(`/api/submissions/${key.slice(DRAFT.length)}`, {
    method: 'PATCH',
    json: { data, updatedAt: base },
  }).then((r) => ({ updatedAt: r.submission.updatedAt }));

let syncing: Promise<void> | null = null;

/** Sends every waiting draft and file, from any screen; one run at a time. */
export function syncAll(): Promise<void> {
  syncing ??= runSync().finally(() => (syncing = null));
  return syncing;
}

async function runSync(): Promise<void> {
  for (const key of draftKeys()) {
    // the form on screen, maybe still loading, saves its own draft
    if (location.pathname.includes(key.slice(DRAFT.length))) continue;
    try {
      await pushDraft(key, saveDraft(key));
      notifyChanged();
    } catch (e) {
      // offline: stop; conflict or locked: the form settles it when opened
      if (transient(e)) break;
    }
  }
  await syncQueued();
}

let warmed = false;

/** Loads the inspector's open forms and jobs so they open underground. */
async function warmUp() {
  if (warmed || navigator.onLine === false) return;
  warmed = true;
  try {
    const [subs, jobs] = await Promise.all([listSubmissions(), listJobs()]);
    // the service worker keeps each reply
    const urls = [
      ...subs.filter((s) => s.status === 'draft' || s.status === 'returned').map((s) => `/api/submissions/${s.id}`),
      ...jobs.filter((j) => j.state === 'open').map((j) => `/api/jobs/${j.id}`),
    ];
    for (const u of urls) {
      const r = await api<{ attachments?: { url: string }[] }>(u);
      for (const a of r.attachments ?? []) await fetch(a.url, { credentials: 'include' }).catch(() => {});
    }
  } catch {
    warmed = false;
  }
}

export type Pending = { drafts: number; files: number };

/** Keeps syncing while logged in; returns what still waits on the device. */
export function useOfflineSync(inspector: boolean, pathname: string): Pending {
  const [pending, setPending] = useState<Pending>({ drafts: 0, files: 0 });
  // a count from an older tick is still right: gate on mount, not on effect
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // pathname: recount and send right after leaving a form
  useEffect(() => {
    const count = async () => {
      const files = (await queuedFiles().catch(() => [])).length;
      if (mounted.current) setPending({ drafts: draftKeys().length, files });
    };
    const tick = async () => {
      await syncAll().catch(() => {});
      if (inspector) await warmUp();
      await count();
    };
    void tick();
    const onOnline = () => void tick();
    const onVisible = () => document.visibilityState === 'visible' && void tick();
    const onOutbox = () => void count();
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(OUTBOX_EVENT, onOutbox);
    const t = setInterval(() => void tick(), 30_000);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(OUTBOX_EVENT, onOutbox);
      clearInterval(t);
    };
  }, [inspector, pathname]);

  return pending;
}
