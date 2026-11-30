import { WhatsappLogo } from '@phosphor-icons/react';
import type { JobView } from '../lib/jobs';
import { dayMessage, jobMessage, normalizeIlPhone, waLink } from '../../shared/whatsapp';
import { cx } from '../ui';

// tinted action tile, icon over label
const base =
  'press flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-0.5 rounded-ctl px-3 py-2 text-[13px] font-semibold transition-[transform,opacity] duration-150 active:opacity-60';

const details = (job: JobView) => ({
  clientName: job.client.name,
  contactPerson: job.client.contactPerson,
  contactPhone: job.client.phone,
  siteName: job.site.name,
  siteAddress: job.site.address,
  forms: job.forms.map((f) => f.label),
  note: job.note,
  link: `${location.origin}/jobs/${job.id}`,
});

/** Opens WhatsApp with all the day's jobs; jobs share one inspector and day. */
export function DayWhatsApp({ jobs, compact }: { jobs: JobView[]; compact?: boolean }) {
  const first = jobs[0];
  if (!first) return null;
  const phone = normalizeIlPhone(first.inspector.phone);
  if (!phone) return <p className="text-sm text-muted">{compact ? 'חסר טלפון' : 'חסר טלפון לבודק. הוסף אותו במשתמשים'}</p>;
  const text = dayMessage({ inspectorName: first.inspector.displayName, plannedDate: first.plannedDate, jobs: jobs.map(details) });
  return (
    <a
      href={waLink(phone, text)}
      target="_blank"
      rel="noopener"
      aria-label={`שליחת כל עבודות היום בוואטסאפ ל${first.inspector.displayName}`}
      className={compact ? 'press flex min-h-9 items-center justify-center rounded-ctl text-success hover:bg-surface-2' : cx(base, 'bg-surface text-success shadow-[var(--shadow-card)]')}
      data-testid="whatsapp-day"
    >
      <WhatsappLogo className={compact ? 'size-5' : 'size-6'} weight="fill" aria-hidden />
      {!compact && `וואטסאפ לכל היום (${jobs.length})`}
    </a>
  );
}

/** Opens WhatsApp with the job message to the inspector. */
export function WhatsAppButton({ job }: { job: JobView }) {
  const phone = normalizeIlPhone(job.inspector.phone);
  if (!phone) {
    return (
      <div>
        <button type="button" disabled aria-label="שליחה בוואטסאפ" className={cx(base, 'bg-surface text-muted')} data-testid="whatsapp">
          <WhatsappLogo className="size-6" aria-hidden />
          וואטסאפ
        </button>
        <p className="mt-1.5 text-sm text-muted">חסר טלפון לבודק. הוסף אותו במשתמשים</p>
      </div>
    );
  }
  const text = jobMessage({
    ...details(job),
    inspectorName: job.inspector.displayName,
    plannedDate: job.plannedDate,
  });
  return (
    <a
      href={waLink(phone, text)}
      target="_blank"
      rel="noopener"
      aria-label={`שליחה בוואטסאפ ל${job.inspector.displayName}`}
      className={cx(base, 'bg-surface text-success shadow-[var(--shadow-card)]')}
      data-testid="whatsapp"
    >
      <WhatsappLogo className="size-6" weight="fill" aria-hidden />
      וואטסאפ לבודק
    </a>
  );
}
